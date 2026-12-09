import { useEffect, useMemo, useState } from 'react'
import { site, systems, ZONES } from '../content'

const W = 760, BAND = 92, TOP = 18
const BAND_LABEL: Record<string, string> = { outside: 'Outside the site', integration: 'C · Controls Room', service: 'B · Mechanical Room', sales: '2 · The Roof', marketing: 'L · The Lobby', foundation: 'Viewpoint Vista · foundation' }
const BAND_COLOR: Record<string, string> = { integration: '#3B9BFF', service: '#00B0BC', sales: '#00A854', marketing: '#D0DC14', foundation: '#00B0BC', outside: '#9aa6ad' }

/** The commissioned architecture: every team's systems, the two risers, Viewpoint underneath. Tap to trace. */
export default function ArchMap({ floor }: { floor?: string }) {
  const s: any = systems
  const ui: any = (site as any).ui.arch
  const [sel, setSel] = useState<string | null>(null)
  const [route, setRoute] = useState<string | null>(null)
  const [step, setStep] = useState(0)
  const nodes = useMemo(() => new Map<string, any>(s.nodes.map((n: any) => [n.id, n])), [s])
  const layout = useMemo(() => {
    const pos = new Map<string, { x: number; y: number; band: string; w?: number }>()
    s.architecture.bands.forEach((b: any, bi: number) => {
      const y = TOP + bi * BAND + BAND / 2
      const n = b.nodes.length
      b.nodes.forEach((id: string, i: number) => pos.set(id, { x: 130 + ((W - 260) * (i + 0.5)) / n, y, band: b.id, w: Math.min(124, (W - 260) / n - 10) }))
    })
    const H = TOP + s.architecture.bands.length * BAND
    pos.set(s.architecture.risers.left, { x: 50, y: H / 2, band: 'riser' })
    pos.set(s.architecture.risers.right, { x: W - 50, y: H / 2, band: 'riser' })
    return { pos, H }
  }, [s])
  const edges = useMemo(() => s.edges.filter((e: any) => e.state !== 'today' && layout.pos.has(e.from) && layout.pos.has(e.to)), [s, layout])
  const r = route ? s.architecture.routes.find((x: any) => x.id === route) : null
  useEffect(() => {
    if (!r) return
    setStep(0)
    const id = setInterval(() => setStep((k) => (k + 1) % (r.steps.length + 1)), 1300)
    return () => clearInterval(id)
  }, [route]) // eslint-disable-line react-hooks/exhaustive-deps
  const routeEdges = r ? r.steps.slice(0, step).map((x: any) => x.edge) : []
  const lit = (e: any) => (r ? routeEdges.includes(e.id) : sel ? e.from === sel || e.to === sel : false)
  const anyLit = !!(r || sel)
  const point = (id: string, other: string) => {
    const p = layout.pos.get(id)!
    if (p.band === 'riser') return { x: p.x, y: layout.pos.get(other)!.y }
    return p
  }
  const selNode = sel ? nodes.get(sel) : null
  const curEdge = r && step > 0 ? s.edges.find((e: any) => e.id === r.steps[step - 1].edge) : null
  return (
    <div className="arch">
      <p className="muted">{ui.intro.replace("Every floor's", "Every team's")}</p>
      <div className="arch-bar">
        <span className="mono muted">{ui.trace}</span>
        {s.architecture.routes.map((x: any) => (
          <button key={x.id} className={`btn small ${route === x.id ? 'solid' : ''}`} onClick={() => { setSel(null); setRoute(route === x.id ? null : x.id) }}>{x.name}</button>
        ))}
        {anyLit && <button className="btn small" onClick={() => { setSel(null); setRoute(null) }}>{ui.clear}</button>}
      </div>
      <svg viewBox={`0 0 ${W} ${layout.H + 10}`} className="arch-svg" role="img" aria-label="Commissioned architecture">
        {s.architecture.bands.map((b: any, bi: number) => {
          const y = TOP + bi * BAND
          const mine = floor && (b.id === floor)
          return (
            <g key={b.id}>
              <rect x={96} y={y + 4} width={W - 192} height={BAND - 8} rx={10} fill={mine ? 'rgba(127,208,212,.09)' : 'rgba(255,255,255,.02)'} stroke={mine ? BAND_COLOR[b.id] : 'rgba(127,208,212,.16)'} strokeDasharray={b.id === 'outside' ? '4 4' : undefined} />
              <text x={106} y={y + 18} className="arch-band" fill={BAND_COLOR[b.id]}>{BAND_LABEL[b.id] || b.id}</text>
            </g>
          )
        })}
        {/* risers */}
        {[s.architecture.risers.left, s.architecture.risers.right].map((id: string) => {
          const p = layout.pos.get(id)!
          return (
            <g key={id} onClick={() => { setRoute(null); setSel(sel === id ? null : id) }} style={{ cursor: 'pointer' }}>
              <rect x={p.x - 16} y={TOP + 4} width={32} height={layout.H - TOP - 8} rx={8} fill="rgba(208,220,20,.08)" stroke="#D0DC14" strokeOpacity={sel === id ? 1 : 0.5} />
              <text x={p.x} y={layout.H / 2} transform={`rotate(-90 ${p.x} ${layout.H / 2})`} textAnchor="middle" className="arch-riser">{nodes.get(id)?.label}</text>
            </g>
          )
        })}
        {edges.map((e: any) => {
          const a = point(e.from, e.to), b = point(e.to, e.from)
          const L = lit(e)
          const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - Math.min(30, Math.abs(a.x - b.x) * 0.08)
          return (
            <path key={e.id} d={`M${a.x},${a.y} Q${mx},${my} ${b.x},${b.y}`} fill="none"
              stroke={L ? '#D0DC14' : '#7fd0d4'} strokeOpacity={anyLit ? (L ? 1 : 0.08) : 0.32} strokeWidth={L ? 2.4 : 1.2}
              strokeDasharray={e.mode === 'manual' || e.mode === 'email' || e.mode === 'export' ? '4 4' : undefined} className={L ? 'arch-flow' : ''} />
          )
        })}
        {[...layout.pos.entries()].filter(([, p]) => p.band !== 'riser').map(([id, p]) => {
          const n = nodes.get(id)
          if (!n) return null
          const on = sel === id || (r && edges.some((e: any) => routeEdges.includes(e.id) && (e.from === id || e.to === id)))
          const w = p.w || 124
          const max = Math.floor(w / 5.6)
          const label = n.label.length > max ? n.label.slice(0, max - 1) + '…' : n.label
          return (
            <g key={id} transform={`translate(${p.x},${p.y})`} onClick={() => { setRoute(null); setSel(sel === id ? null : id) }} style={{ cursor: 'pointer' }}>
              <rect x={-w / 2} y={-15} width={w} height={30} rx={7} fill={on ? 'rgba(208,220,20,.18)' : '#16191c'} stroke={on ? '#D0DC14' : n.tomorrow?.fate === 'stays' ? '#7fd0d4' : BAND_COLOR[p.band] || '#7fd0d4'} strokeOpacity={on ? 1 : 0.7} />
              <text y={4} textAnchor="middle" className="arch-node">{label}</text>
              <title>{n.label}</title>
            </g>
          )
        })}
      </svg>
      <div className="arch-detail">
        {selNode && (
          <div>
            <b>{selNode.label}</b> <span className={`fate ${selNode.tomorrow?.fate}`}>{selNode.tomorrow?.fate}</span>
            <p><span className="muted">Today:</span> {selNode.today?.does}</p>
            <p><span className="muted">Commissioned:</span> {selNode.tomorrow?.becomes} {selNode.tomorrow?.changed}</p>
          </div>
        )}
        {curEdge && (
          <div>
            <span className="mono muted">{ui.step.replace('{n}', String(step)).replace('{total}', String(r.steps.length))}</span>
            <p><b>{nodes.get(curEdge.from)?.label}</b> → <b>{nodes.get(curEdge.to)?.label}</b>: {curEdge.label}</p>
          </div>
        )}
        {!selNode && !curEdge && <p className="muted">{ZONES.length} teams, two risers, one foundation. Dashed lines are files, email or people; solid lines are automated.</p>}
      </div>
      <p className="muted small">{s.meta.source}</p>
    </div>
  )
}
