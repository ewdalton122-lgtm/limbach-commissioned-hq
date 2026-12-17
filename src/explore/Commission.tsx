import { useEffect, useMemo, useRef, useState } from 'react'
import { systems, ZONES, type FloorId } from '../content'

/**
 * "Commission it": the room's real systems map, live.
 * Today: the floor's tools and hand-offs as a flow, work packets crawling along hand-offs done by hand and
 * stalling red at every documented gap. Flip the switch: replaced and retired tools flip to show what they
 * become and fly into their Salesforce product, kept systems slide in and connect, gaps close, new hand-offs
 * draw in and the packets run clean. All from systems.json (customer-safe discovery extract).
 */

const REDUCED = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

type Fate = 'stays' | 'replaced' | 'retired' | 'integrated' | 'new'
type N = { id: string; label: string; kind: string; floor: string; today?: { does?: string; scale?: string | null }; tomorrow?: { fate: Fate; becomes?: string; changed?: string } }
type E = { id: string; from: string; to: string; label: string; mode: string; state: string; gap: null | { description?: string; leakId?: string | null } }
type Role = 'card' | 'ghost' | 'prod' | 'pill'
type Box = { x: number; y: number; w: number; h: number; role: Role }

const NODES: N[] = (systems as any).nodes
const EDGES: E[] = (systems as any).edges
const BY_ID: Record<string, N> = Object.fromEntries(NODES.map((n) => [n.id, n]))
const PRODUCTS: [string, string][] = [
  ['Sales Cloud', 'sales-cloud'], ['Revenue Cloud', 'revenue-cloud'], ['Marketing Cloud', 'marketing-cloud-advanced'], ['Service Cloud', 'service-cloud'],
  ['Field Service', 'field-service'], ['Data 360', 'data-360'], ['MuleSoft', 'mulesoft'], ['Viewpoint connector', 'viewpoint-connector'],
]
const BY_HAND = new Set(['manual', 'email', 'rekey', 'spreadsheet', 'export'])
const MODE_LABEL: Record<string, string> = { manual: 'by hand', email: 'by email', rekey: 're-keyed', spreadsheet: 'in a spreadsheet', export: 'exported', sync: 'synced', api: 'API' }
const KIND_LABEL: Record<string, string> = { spreadsheet: 'Spreadsheet', 'manual-step': 'By hand', system: 'System', channel: 'Channel', person: 'People', external: 'Customer' }
const SIZE: Record<Role, [number, number]> = { card: [160, 58], ghost: [146, 40], prod: [214, 100], pill: [104, 28] }
const MAX_COLS = 5
const W = 1000
const ROW = 74

function productOf(text?: string) {
  if (!text) return null
  let best: string | null = null, bi = 1e9
  for (const [name, id] of PRODUCTS) { const i = text.indexOf(name); if (i >= 0 && i < bi) { bi = i; best = id } }
  return best && BY_ID[best] ? best : null
}
const short = (id: string) => PRODUCTS.find((p) => p[1] === id)?.[0] || BY_ID[id].label
const floorName = (f: string) => ZONES.find((z) => z.id === f)?.team.split(' ')[0] || (f === 'shared' ? 'Shared' : f)
const accentOf = (f: string) => ZONES.find((z) => z.id === f)?.accent || '#7fd0d4'

/** Longest-path layering with cycles broken by DFS, then barycentre ordering. */
function layered(ids: string[], edges: E[]) {
  const out: Record<string, string[]> = {}; ids.forEach((i) => (out[i] = []))
  edges.forEach((e) => out[e.from]?.push(e.to))
  const state: Record<string, number> = {}, order: string[] = [], dag: [string, string][] = []
  const visit = (u: string) => {
    state[u] = 1
    for (const v of out[u]) { if (state[v] === 1) continue; dag.push([u, v]); if (!state[v]) visit(v) }
    state[u] = 2; order.push(u)
  }
  const indeg: Record<string, number> = {}; ids.forEach((i) => (indeg[i] = 0)); edges.forEach((e) => indeg[e.to]++)
  ;[...ids].sort((a, b) => indeg[a] - indeg[b]).forEach((i) => { if (!state[i]) visit(i) })
  const rank: Record<string, number> = {}; ids.forEach((i) => (rank[i] = 0))
  for (const u of order.reverse()) for (const [a, b] of dag) if (a === u) rank[b] = Math.max(rank[b], rank[a] + 1)
  const cols: string[][] = []
  ids.forEach((i) => { (cols[rank[i]] ||= []).push(i) })
  const pos: Record<string, number> = {}
  for (let pass = 0; pass < 3; pass++) {
    cols.forEach((c, ci) => {
      c.forEach((id, j) => (pos[id] = j))
      if (ci === 0) return
      const bary = (id: string) => { const p = dag.filter(([, b]) => b === id).map(([a]) => pos[a] ?? 0); return p.length ? p.reduce((s, x) => s + x, 0) / p.length : pos[id] }
      c.sort((a, b) => bary(a) - bary(b)); c.forEach((id, j) => (pos[id] = j))
    })
  }
  const dense = cols.filter(Boolean)
  if (dense.length <= MAX_COLS) return dense
  // too many steps to fit across: fold neighbouring steps into the same column (they stack)
  const folded: string[][] = Array.from({ length: MAX_COLS }, () => [])
  dense.forEach((c, i) => folded[Math.round((i * (MAX_COLS - 1)) / (dense.length - 1))].push(...c))
  return folded.filter((c) => c.length)
}

function placeColumn(ids: string[], x: number, slotW: number, H: number, role: (id: string) => Role, boxes: Record<string, Box>, rowH = ROW) {
  const hs = ids.map((id) => (role(id) === 'prod' ? SIZE.prod[1] + 18 : rowH))
  const total = hs.reduce((s, h) => s + h, 0)
  let y = (H - total) / 2
  ids.forEach((id, j) => {
    const r = role(id), [w, h] = SIZE[r]
    boxes[id] = { x: x + (slotW - w) / 2, y: y + (hs[j] - h) / 2, w, h, role: r }
    y += hs[j]
  })
}

function link(a: Box, b: Box) {
  const acx = a.x + a.w / 2, bcx = b.x + b.w / 2, acy = a.y + a.h / 2, bcy = b.y + b.h / 2
  let p0: number[], p1: number[], p2: number[], p3: number[]
  if (Math.abs(acx - bcx) > (a.w + b.w) * 0.3) {
    const dir = bcx > acx ? 1 : -1
    const x1 = dir > 0 ? a.x + a.w : a.x, x2 = dir > 0 ? b.x : b.x + b.w
    const dx = Math.max(36, Math.abs(x2 - x1) / 2)
    p0 = [x1, acy]; p1 = [x1 + dir * dx, acy]; p2 = [x2 - dir * dx, bcy]; p3 = [x2, bcy]
  } else {
    const dir = bcy > acy ? 1 : -1
    const y1 = dir > 0 ? a.y + a.h : a.y, y2 = dir > 0 ? b.y : b.y + b.h
    const dy = Math.max(18, Math.abs(y2 - y1) / 2)
    p0 = [acx, y1]; p1 = [acx, y1 + dir * dy]; p2 = [bcx, y2 - dir * dy]; p3 = [bcx, y2]
  }
  const mid = [0, 1].map((k) => (p0[k] + 3 * p1[k] + 3 * p2[k] + p3[k]) / 8)
  return { d: `M${p0[0]},${p0[1]} C${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]}`, mid }
}

function useModel(floor: FloorId) {
  return useMemo(() => {
    const fate = (n?: N) => n?.tomorrow?.fate
    const own = NODES.filter((n) => n.floor === floor && fate(n) !== 'new')
    const ownIds = new Set(own.map((n) => n.id))
    const ownProducts = NODES.filter((n) => n.floor === floor && fate(n) === 'new').map((n) => n.id)

    /* ---- today ---- */
    const tEdges = EDGES.filter((e) => (e.state === 'today' || e.state === 'both') && BY_ID[e.from] && BY_ID[e.to] && (ownIds.has(e.from) || ownIds.has(e.to)))
    const tIds = [...new Set([...ownIds, ...tEdges.flatMap((e) => [e.from, e.to])])]
    const cols = layered(tIds, tEdges)
    const tRole = (id: string): Role => (ownIds.has(id) ? 'card' : 'ghost')
    const Ht = Math.max(...cols.map((c) => c.length)) * ROW + 30

    /* ---- commissioned ---- */
    const absorbed: Record<string, string> = {}
    own.forEach((n) => { const f = fate(n); if (f === 'replaced' || f === 'retired') { const p = productOf(n.tomorrow?.becomes); if (p) absorbed[n.id] = p } })
    const keep = own.filter((n) => !absorbed[n.id]).map((n) => n.id)
    const anchor = new Set([...keep, ...ownProducts])
    let cEdges = EDGES.filter((e) => (e.state === 'tomorrow' || e.state === 'both') && BY_ID[e.from] && BY_ID[e.to] && (anchor.has(e.from) || anchor.has(e.to)))
    const products: string[] = []
    const addP = (id: string) => { if (!products.includes(id)) products.push(id) }
    ownProducts.forEach(addP); Object.values(absorbed).forEach(addP)
    cEdges.forEach((e) => [e.from, e.to].forEach((id) => { if (fate(BY_ID[id]) === 'new') addP(id) }))
    const keepSet = new Set(keep), prodSet = new Set(products)
    const side = (id: string) => { const o = cEdges.filter((e) => e.from === id).length, i = cEdges.filter((e) => e.to === id).length; return o >= i ? 'L' : 'R' }
    const ghostsAll = [...new Set(cEdges.flatMap((e) => [e.from, e.to]))].filter((id) => !keepSet.has(id) && !prodSet.has(id))
    const gL = ghostsAll.filter((id) => side(id) === 'L').slice(0, 6), gR = ghostsAll.filter((id) => side(id) === 'R').slice(0, 6)
    const visibleC = new Set([...keep, ...products, ...gL, ...gR])
    cEdges = cEdges.filter((e) => visibleC.has(e.from) && visibleC.has(e.to))
    const kL = keep.filter((id) => side(id) === 'L'), kR = keep.filter((id) => side(id) === 'R')
    const main = (id: string) => ownProducts.includes(id) || Object.values(absorbed).includes(id)
    const cRole = (id: string): Role => (prodSet.has(id) ? (main(id) ? 'prod' : 'pill') : keepSet.has(id) ? 'card' : 'ghost')
    const core = products.filter(main), pills = products.filter((p) => !main(p))
    // keep the drawing readable: no lines to the shared-platform pills, and product-to-product only between neighbours
    cEdges = cEdges.filter((e) => cRole(e.from) !== 'pill' && cRole(e.to) !== 'pill')
    cEdges = cEdges.filter((e) => !(core.includes(e.from) && core.includes(e.to)) || Math.abs(core.indexOf(e.from) - core.indexOf(e.to)) === 1)
    const pillRows = Math.ceil(pills.length / 2)
    const prodH = core.length * (SIZE.prod[1] + 18) + (pillRows ? 26 + pillRows * 36 : 0)
    const Hc = Math.max(prodH, kL.length * ROW, kR.length * ROW, gL.length * 52, gR.length * 52) + 30

    const H = Math.max(Ht, Hc, 380)
    let coreLabelY = -1
    const today: Record<string, Box> = {}, comm: Record<string, Box> = {}
    const step = cols.length > 1 ? (W - SIZE.card[0]) / (cols.length - 1) : 0
    cols.forEach((c, i) => placeColumn(c, cols.length > 1 ? i * step : (W - SIZE.card[0]) / 2, SIZE.card[0], H, tRole, today))
    placeColumn(gL, 0, SIZE.ghost[0], H, cRole, comm, 52)
    placeColumn(kL, 172, SIZE.card[0], H, cRole, comm)
    {
      // core: the products that take over this room's work, then the rest of the platform as pills
      let y = (H - prodH) / 2
      core.forEach((id) => { comm[id] = { x: 393, y: y + 9, w: SIZE.prod[0], h: SIZE.prod[1], role: 'prod' }; y += SIZE.prod[1] + 18 })
      if (pills.length) {
        y += 26
        pills.forEach((id, k) => { comm[id] = { x: 393 + (k % 2) * (SIZE.pill[0] + 6), y: y + Math.floor(k / 2) * 36, w: SIZE.pill[0], h: SIZE.pill[1], role: 'pill' } })
      }
      coreLabelY = pills.length ? y - 20 : -1
    }
    placeColumn(kR, 668, SIZE.card[0], H, cRole, comm)
    placeColumn(gR, W - SIZE.ghost[0], SIZE.ghost[0], H, cRole, comm, 52)

    const ids = [...new Set([...tIds, ...visibleC])]
    // left-to-right order for the choreography
    const xOrder = [...ids].sort((a, b) => (today[a]?.x ?? 2000) - (today[b]?.x ?? 2000) || (today[a]?.y ?? 0) - (today[b]?.y ?? 0))
    const absorbedBy: Record<string, string[]> = {}
    xOrder.forEach((id) => { const p = absorbed[id]; if (p) (absorbedBy[p] ||= []).push(id) })

    const stats = {
      places: [own.length, keep.length + products.filter((p) => ownProducts.includes(p) || Object.values(absorbed).includes(p)).length],
      byHand: [tEdges.filter((e) => BY_HAND.has(e.mode)).length, cEdges.filter((e) => BY_HAND.has(e.mode)).length],
      gaps: [tEdges.filter((e) => e.gap?.description).length, cEdges.filter((e) => e.gap?.description).length],
    }
    return { H, coreLabelY, today, comm, tEdges, cEdges, ids, xOrder, absorbed, absorbedBy, products, keepSet, prodSet, ownIds, stats, ownProducts }
  }, [floor])
}

function Count({ to }: { to: number }) {
  const [v, setV] = useState(to)
  const from = useRef(to)
  useEffect(() => {
    if (REDUCED) { setV(to); from.current = to; return }
    const a = from.current, t0 = performance.now(); let raf = 0
    const tick = () => { const k = Math.min(1, (performance.now() - t0) / 1100); setV(Math.round(a + (to - a) * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(tick); else from.current = to }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to])
  return <>{v}</>
}

type Sel = { t: 'node'; id: string } | { t: 'edge'; id: string } | null

export default function Commission({ floor }: { floor: FloorId }) {
  const m = useModel(floor)
  const [on, setOn] = useState(false)
  const [touched, setTouched] = useState(false)
  const [drawn, setDrawn] = useState(false) // commissioned hand-offs drawn in
  const [todayLines, setTodayLines] = useState(true)
  const [sel, setSel] = useState<Sel>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const [s, setS] = useState(1)

  useEffect(() => {
    const el = wrap.current; if (!el) return
    // tolerance so a scrollbar appearing/disappearing can't make the scale oscillate
    const upd = () => setS((prev) => { const v = el.clientWidth / W; return Math.abs(prev - v) > 0.025 ? v : prev })
    const ro = new ResizeObserver(upd)
    ro.observe(el); setS(el.clientWidth / W)
    return () => ro.disconnect()
  }, [])
  useEffect(() => { setOn(false); setDrawn(false); setTodayLines(true); setSel(null); setTouched(false) }, [floor])

  const nAbs = Object.keys(m.absorbed).length
  const settle = REDUCED ? 0 : 900 + nAbs * 90
  useEffect(() => {
    if (on) { setTodayLines(false); const t = setTimeout(() => setDrawn(true), settle); return () => clearTimeout(t) }
    setDrawn(false); const t = setTimeout(() => setTodayLines(true), REDUCED ? 0 : 950); return () => clearTimeout(t)
  }, [on, settle])

  const flip = () => { setOn((v) => !v); setTouched(true) }
  const compact = s < 0.74
  const absIdx: Record<string, number> = {}
  m.xOrder.filter((id) => m.absorbed[id]).forEach((id, i) => (absIdx[id] = i))

  const caption = on
    ? `${m.products.filter((p) => m.prodSet.has(p) && (m.ownProducts.includes(p) || Object.values(m.absorbed).includes(p))).map(short).join(' + ')} take over the work; ${m.keepSet.size} system${m.keepSet.size === 1 ? '' : 's'} stay and connect.`
    : `Today the work moves through ${m.stats.places[0]} places, ${m.stats.byHand[0]} hand-offs by hand and ${m.stats.gaps[0]} known gaps.`

  return (
    <div className={`cm ${on ? 'is-on' : ''} ${compact ? 'compact' : ''}`}>
      <div className="cm-bar">
        <button className={`cm-switch ${on ? 'on' : ''} ${touched ? '' : 'hint'}`} role="switch" aria-checked={on} onClick={flip}>
          <span className="cm-sw-l">Today</span>
          <span className="cm-sw-track"><span className="cm-sw-knob" /></span>
          <span className="cm-sw-r">Commissioned</span>
        </button>
        <p className="cm-cap" key={on ? 'c' : 't'}>{caption}</p>
      </div>

      <div className="cm-stats">
        <Stat label="Places the work lives" v={m.stats.places} on={on} />
        <Stat label="Hand-offs by hand, email or re-keying" v={m.stats.byHand} on={on} />
        <Stat label="Documented gaps where work leaks" v={m.stats.gaps} on={on} />
      </div>

      {compact ? <CompactList m={m} on={on} sel={sel} setSel={setSel} /> : (
        <div className="cm-board-wrap" ref={wrap} style={{ height: m.H * s }}>
          <div className="cm-board" style={{ height: m.H, transform: `scale(${s})` }}>
            <svg className="cm-lines" width={W} height={m.H} viewBox={`0 0 ${W} ${m.H}`}>
              <g className={`cm-today-lines ${todayLines ? '' : 'out'}`}>
                {m.tEdges.map((e, i) => {
                  const a = m.today[e.from], b = m.today[e.to]; if (!a || !b) return null
                  const { d, mid } = link(a, b)
                  const gap = !!e.gap?.description
                  const slow = BY_HAND.has(e.mode)
                  const dur = gap ? 6.5 : slow ? 5 : 3
                  return (
                    <g key={e.id} className={`cm-e m-${e.mode} ${gap ? 'gap' : ''} ${sel?.t === 'edge' && sel.id === e.id ? 'sel' : ''}`}>
                      <path d={d} className="cm-e-path" />
                      <path d={d} className="cm-e-hit" onClick={() => setSel({ t: 'edge', id: e.id })} />
                      {!REDUCED && todayLines && (
                        <circle r={3.4} className="cm-pk">
                          <animateMotion dur={`${dur}s`} begin={`${(i * 0.53) % dur}s`} repeatCount="indefinite" path={d} {...(gap ? { keyPoints: '0;0.5;0.5;1', keyTimes: '0;0.38;0.86;1', calcMode: 'linear' } : {})} />
                          {gap && <animate attributeName="fill" dur={`${dur}s`} begin={`${(i * 0.53) % dur}s`} repeatCount="indefinite" values="#ffd84a;#ffd84a;#ff4d2e;#ff4d2e;#ffd84a" keyTimes="0;0.36;0.4;0.86;1" />}
                        </circle>
                      )}
                      {gap && (
                        <g className="cm-leak" transform={`translate(${mid[0]},${mid[1]})`} onClick={() => setSel({ t: 'edge', id: e.id })}>
                          <circle r={10} className="cm-leak-ring" /><circle r={8} className="cm-leak-dot" /><text y={3.6}>!</text>
                        </g>
                      )}
                    </g>
                  )
                })}
              </g>
              {on && m.tEdges.filter((e) => e.gap?.description).map((e, i) => {
                const a = m.today[e.from], b = m.today[e.to]; if (!a || !b) return null
                const { mid } = link(a, b)
                return <g key={'fix' + e.id} className="cm-fixed" style={{ animationDelay: `${120 + i * 70}ms` }} transform={`translate(${mid[0]},${mid[1]})`}><circle r={9} /><path d="M-4,0 L-1,3 L4,-3" /></g>
              })}
              {drawn && (
                <g className="cm-comm-lines">
                  {m.cEdges.map((e, i) => {
                    const a = m.comm[e.from], b = m.comm[e.to]; if (!a || !b) return null
                    const { d } = link(a, b)
                    return (
                      <g key={e.id} className={`cm-e2 ${BY_HAND.has(e.mode) ? 'hand' : ''} ${sel?.t === 'edge' && sel.id === e.id ? 'sel' : ''}`} style={{ ['--d' as any]: `${i * 45}ms` }}>
                        <path d={d} pathLength={1} className="cm-e2-path" />
                        <path d={d} className="cm-e-hit" onClick={() => setSel({ t: 'edge', id: e.id })} />
                        {!REDUCED && [0, 0.9].map((o) => (
                          <circle key={o} r={3} className="cm-pk2"><animateMotion dur="1.8s" begin={`${0.6 + o + (i % 5) * 0.12}s`} repeatCount="indefinite" path={d} /></circle>
                        ))}
                      </g>
                    )
                  })}
                </g>
              )}
            </svg>

            {m.coreLabelY >= 0 && <div className="cm-core-l mono" style={{ top: m.coreLabelY, opacity: on ? 1 : 0, transitionDelay: on ? `${settle}ms` : '0ms' }}>Also on the same platform</div>}
            {m.ids.map((id) => {
              const n = BY_ID[id]
              const tb = m.today[id], cb = m.comm[id]
              const prodId = m.absorbed[id]
              const isProd = m.prodSet.has(id) && !tb
              let box: Box, scale = 1, opacity = 1, delay = 0, flipped = false, flipDelay = 0
              if (!on) {
                if (tb) { box = tb; delay = prodId ? (nAbs - (absIdx[id] ?? 0)) * 40 : 120 }
                else { box = cb!; scale = 0.7; opacity = 0 }
                flipDelay = prodId ? delay + 620 : 0
              } else if (prodId) {
                const p = m.comm[prodId]
                const d = 160 + (absIdx[id] ?? 0) * 90
                box = { ...tb!, x: p.x + p.w / 2 - tb!.w / 2, y: p.y + p.h / 2 - tb!.h / 2 }
                scale = 0.34; opacity = 0; flipped = true; flipDelay = d; delay = d + 420
              } else if (cb) {
                box = cb
                delay = isProd ? 200 + m.products.indexOf(id) * 130 : tb ? 320 : settle - 200
              } else { box = tb!; opacity = 0 }
              const role = (on ? cb?.role : tb?.role) || cb?.role || tb!.role
              const fate = n.tomorrow?.fate
              const tag = on && !prodId
                ? (fate === 'integrated' ? 'Connected' : fate === 'stays' ? 'Stays' : fate === 'replaced' ? 'Being designed' : fate === 'new' ? 'New' : '')
                : (KIND_LABEL[n.kind] || '')
              const selected = sel?.t === 'node' && sel.id === id
              const absorbedHere = m.absorbedBy[id] || []
              return (
                <button
                  key={id}
                  className={`cm-n r-${role} ${m.ownIds.has(id) ? 'own' : ''} f-${fate} ${selected ? 'sel' : ''} ${on && isProd ? 'lit' : ''}`}
                  style={{ width: box.w, height: box.h, transform: `translate(${box.x}px, ${box.y}px) scale(${scale})`, opacity, transitionDelay: `${delay}ms, ${delay}ms`, pointerEvents: opacity ? 'auto' : 'none', ['--acc' as any]: accentOf(n.floor) }}
                  onClick={() => setSel({ t: 'node', id })}
                  tabIndex={opacity ? 0 : -1}
                  aria-label={`${n.label}${tag ? ', ' + tag : ''}`}
                  title={n.label}
                >
                  <span className="cm-flip" style={{ transform: flipped ? 'rotateY(180deg)' : 'none', transitionDelay: `${flipDelay}ms` }}>
                    <span className="cm-face front">
                      {role === 'prod' || role === 'pill' ? (
                        <>
                          {role === 'prod' && <span className="cm-eyebrow">Salesforce</span>}
                          <b>{short(id)}</b>
                          {role === 'prod' && absorbedHere.length > 0 && (
                            <>
                              <span className="cm-abs-k">Replaces {absorbedHere.length} {absorbedHere.length === 1 ? 'tool or step' : 'tools and steps'}</span>
                              <span className="cm-chips">
                                {absorbedHere.map((a, k) => <span key={a} className="cm-chip" style={{ transitionDelay: on ? `${560 + (absIdx[a] ?? k) * 90}ms` : '0ms' }}>{BY_ID[a].label}</span>)}
                              </span>
                            </>
                          )}
                        </>
                      ) : role === 'ghost' ? (
                        <><span className="cm-dot" /><span className="cm-g-t"><b>{n.label}</b><i>{n.kind === 'external' ? 'Outside Limbach' : floorName(n.floor)}</i></span></>
                      ) : (
                        <>{tag && <span className={`cm-tag t-${on && !prodId ? fate : n.kind}`}>{tag}</span>}<b>{n.label}</b></>
                      )}
                    </span>
                    {prodId && (
                      <span className="cm-face back">
                        <span className={`cm-tag t-${fate}`}>{fate}</span>
                        <b>→ {short(prodId)}</b>
                      </span>
                    )}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      <Detail sel={sel} on={on} m={m} />
      {(on || !compact) && <p className="cm-foot mono">{on ? 'Commissioned is the working design from discovery, for discussion.' : 'Red markers are gaps Limbach described in discovery.'}</p>}
    </div>
  )
}

function Stat({ label, v, on }: { label: string; v: number[]; on: boolean }) {
  const [a, b] = v
  return (
    <div className={`cm-stat ${on && b < a ? 'down' : ''}`}>
      <span className="cm-stat-v"><Count to={on ? b : a} /></span>
      <span className="cm-stat-l">{label}</span>
      <span className="cm-stat-d mono">{on ? (b < a ? `was ${a}` : `${a} today`) : `→ ${b} commissioned`}</span>
    </div>
  )
}

function Detail({ sel, on, m }: { sel: Sel; on: boolean; m: ReturnType<typeof useModel> }) {
  if (!sel) return <div className="cm-detail empty"><span className="mono">{on ? 'Click any system or connection to see what changed.' : 'Click any system or red gap to see what changes.'}</span></div>
  if (sel.t === 'node') {
    const n = BY_ID[sel.id]; const t = n.tomorrow
    const into = m.absorbed[n.id]
    return (
      <div className="cm-detail">
        <div className="cm-d-h"><b>{n.label}</b><span className="mono muted">{floorName(n.floor)}</span></div>
        <div className="cm-d-cols">
          <div className="cm-d-today"><span className="mono">Today</span><p>{n.today?.does || (t?.fate === 'new' ? 'Not in use today.' : '—')}</p>{n.today?.scale && <em>{n.today.scale}</em>}</div>
          <div className="cm-d-comm"><span className="mono">Commissioned {t?.fate && <span className={`fate ${t.fate}`}>{t.fate}</span>}</span><p>{t?.becomes}{into ? ` (absorbed into ${short(into)})` : ''}</p>{t?.changed && <em>{t.changed}</em>}</div>
        </div>
      </div>
    )
  }
  const e = EDGES.find((x) => x.id === sel.id)!
  const a = BY_ID[e.from], b = BY_ID[e.to]
  return (
    <div className="cm-detail">
      <div className="cm-d-h"><b>{a.label} → {b.label}</b><span className="mono muted">{e.label} · {MODE_LABEL[e.mode] || e.mode}</span></div>
      <div className="cm-d-cols">
        <div className="cm-d-today"><span className="mono">{e.state === 'tomorrow' ? 'Today' : 'The gap today'}</span><p>{e.state === 'tomorrow' ? 'This connection does not exist today.' : e.gap?.description || `Handled ${MODE_LABEL[e.mode] || e.mode}; no gap documented.`}</p></div>
        <div className="cm-d-comm"><span className="mono">Commissioned</span><p>{e.state === 'tomorrow' ? `${e.label}, ${MODE_LABEL[e.mode] || e.mode}.` : [a, b].map((n) => `${n.label}: ${n.tomorrow?.becomes || 'stays'}`).join(' · ')}</p></div>
      </div>
    </div>
  )
}

function CompactList({ m, on, sel, setSel }: { m: ReturnType<typeof useModel>; on: boolean; sel: Sel; setSel: (s: Sel) => void }) {
  const own = m.xOrder.filter((id) => m.ownIds.has(id))
  return (
    <div className="cm-list">
      {own.map((id, i) => {
        const n = BY_ID[id], into = m.absorbed[id]
        return (
          <button key={id} className={`cm-li ${sel?.t === 'node' && sel.id === id ? 'sel' : ''}`} onClick={() => setSel({ t: 'node', id })}>
            <span className="cm-flip" style={{ transform: on ? 'rotateX(180deg)' : 'none', transitionDelay: `${i * 70}ms` }}>
              <span className="cm-face front"><span className="cm-tag">{KIND_LABEL[n.kind] || ''}</span><b>{n.label}</b></span>
              <span className="cm-face back"><span className="cm-li-top"><span className={`cm-tag t-${n.tomorrow?.fate}`}>{n.tomorrow?.fate}</span><i>{n.label}</i></span><b>{into ? `→ ${short(into)}` : n.tomorrow?.becomes}</b></span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
