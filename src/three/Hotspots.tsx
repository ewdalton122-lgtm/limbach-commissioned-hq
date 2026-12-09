import { Html } from '@react-three/drei'
import { useNavigate } from 'react-router-dom'
import { ANCHORS } from './Westmere'
import { ZONES, leaks, systems, type FloorId } from '../content'
import { useStore, zoneCount, zoneDone } from '../store'
import { Badge } from '../ui/Badge'

const LEAK_POS: Record<string, [number, number, number]> = {
  marketing: [-14, 9, 15],
  sales: [10, 41, -9],
  service: [-4, -1.5, 17.5],
  integration: [-44, 9, 5],
}

/** Leak cards per zone: leaks.json, plus integration gaps from the systems map. */
export function leaksFor(id: FloorId) {
  const items = (leaks as any).items.filter((x: any) => x.floor === id).map((x: any) => ({ title: x.title, figure: x.figure }))
  if (items.length) return items
  const nodes = new Map((systems as any).nodes.map((n: any) => [n.id, n]))
  return (systems as any).edges
    .filter((e: any) => e.gap && ((nodes.get(e.from) as any)?.floor === id || (nodes.get(e.to) as any)?.floor === id))
    .slice(0, 4)
    .map((e: any) => ({ title: e.gap.description, figure: e.gap.figure ? { value: e.gap.figure, type: e.gap.figureType } : null }))
}

export function Hotspots() {
  const nav = useNavigate()
  const mode = useStore((s) => s.mode)
  const focus = useStore((s) => s.focus)
  const checks = useStore((s) => s.checks)
  const intro = useStore((s) => s.intro)
  const setHovered = useStore((s) => s.setHovered)
  if (intro !== 'done' || /capture/.test(window.location.href) || window.innerWidth < 900) return null
  const home = focus === 'home'
  return (
    <group>
      {ZONES.map((z) => {
        const pass = zoneDone(checks, z.id)
        const n = zoneCount(checks, z.id)
        const a = ANCHORS[z.id]
        const show = home || focus === z.id
        return (
          <Html key={z.id} position={a} center zIndexRange={[20, 10]} style={{ pointerEvents: show ? 'auto' : 'none', opacity: show ? 1 : 0, transition: 'opacity .4s' }}>
            <button
              className={`hs ${pass ? 'pass' : ''} ${focus === z.id ? 'active' : ''}`}
              style={{ ['--acc' as any]: z.accent }}
              onClick={() => nav(`/${z.id}`)}
              onMouseEnter={() => setHovered(z.id)}
              onMouseLeave={() => setHovered(null)}
              aria-label={`${z.place}: ${z.team}`}
            >
              <span className="hs-ring" />
              <span className="hs-key">{z.key}</span>
              <span className="hs-text">
                <b>{z.place}</b>
                <i>{z.team}</i>
              </span>
              {pass ? <span className="hs-pass">PASS</span> : n > 0 ? <span className="hs-count">{n}/{z.checks.length}</span> : null}
            </button>
          </Html>
        )
      })}

      {home && (
        <>
          <Html position={ANCHORS.plant.clone().setY(17)} center zIndexRange={[19, 10]}>
            <button className="hs-tag" onClick={() => nav('/thread')}>
              <span className="mono">New central plant</span>
              <i>Under construction · builds as checks pass</i>
            </button>
          </Html>
          <Html position={[24, 22, -6.6]} center zIndexRange={[19, 10]}>
            <div className="hs-tag lime"><span className="mono">The riser</span><i>Salesforce platform + MuleSoft + Data 360</i></div>
          </Html>
          <Html position={[-20, -12, 18.4]} zIndexRange={[19, 10]}>
            <div className="hs-tag teal flat"><span className="mono">Viewpoint Vista · system of record</span><i>Viewpoint stays. Every system stands on it.</i></div>
          </Html>
        </>
      )}

      {focus === 'integration' && mode === 'commissioned' && (
        <Html position={ANCHORS.cto} center zIndexRange={[21, 10]}>
          <button className="cto-door" onClick={() => nav('/cto')} title="This room isn’t on the drawings.">
            <span className="cto-glow" /> <span className="mono">A door that isn’t on the drawings</span>
          </button>
        </Html>
      )}

      {mode === 'leaks' && home &&
        ZONES.map((z) => {
          const items = leaksFor(z.id)
          if (!items.length) return null
          const top = items[0]
          return (
            <Html key={'leak-' + z.id} position={LEAK_POS[z.id]} center zIndexRange={[25, 20]}>
              <div className="leak" tabIndex={0}>
                <span className="leak-dot" />
                <div className="leak-card">
                  <div className="mono" style={{ color: 'var(--hot-2)' }}>{z.place} · where work leaks</div>
                  <b>{top.title}</b>
                  {top.figure?.value && (
                    <div className="leak-fig">
                      {top.figure.value} {top.figure.label && <span className="muted">{top.figure.label}</span>} <Badge type={top.figure.type} />
                    </div>
                  )}
                  {items.length > 1 && (
                    <ul>{items.slice(1, 5).map((it: any, i: number) => <li key={i}>{it.title}</li>)}</ul>
                  )}
                </div>
              </div>
            </Html>
          )
        })}
    </group>
  )
}
