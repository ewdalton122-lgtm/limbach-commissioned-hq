import { Component, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { asset, ZONES } from '../content'
import { useStore, zoneDone } from '../store'

export function hasWebGL() {
  try {
    if (new URLSearchParams(window.location.search).has('no3d') || window.location.hash.includes('no3d')) return false
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch { return false }
}

/** Where each zone sits on the pre-rendered still (percent of the image). */
const SPOTS: Record<string, [number, number]> = { marketing: [41.1, 49.7], sales: [52.2, 31.1], service: [43.9, 58.7], integration: [32.8, 40.8] }

/** No WebGL (locked-down laptops, some VMs): a still of the job site with clickable zones. Everything else works. */
export function StaticSite() {
  const nav = useNavigate()
  const mode = useStore((s) => s.mode)
  const lensOn = useStore((s) => s.lensOn)
  const lens = useStore((s) => s.lens)
  const checks = useStore((s) => s.checks)
  const focus = useStore((s) => s.focus)
  const presenting = useLocation().pathname.startsWith('/present')
  const img = mode === 'leaks' ? 'site/still-thermal.jpg' : mode === 'today' ? 'site/still-today.jpg' : 'site/still.jpg'
  return (
    <div className={`stage3d static-site ${presenting ? 'presenting' : ''}`} aria-hidden={focus !== 'home' || presenting}>
      <div className="static-frame">
        <img src={asset(img)} alt="The Westmere job site, drawn as a blueprint" />
      </div>
      {lensOn && <div className="static-lens" style={{ clipPath: `circle(${lens.r}px at ${lens.x}px ${lens.y}px)` }}><div className="static-frame"><img src={asset('site/still-thermal.jpg')} alt="" /></div></div>}
      <div className="static-frame spots">
      {focus === 'home' && !presenting && ZONES.map((z) => (
        <button key={z.id} className={`hs ${zoneDone(checks, z.id) ? 'pass' : ''}`} style={{ ['--acc' as any]: z.accent, position: 'absolute', left: `${SPOTS[z.id][0]}%`, top: `${SPOTS[z.id][1]}%`, transform: 'translate(-50%,-50%)' }} onClick={() => nav(`/${z.id}`)}>
          <span className="hs-ring" /><span className="hs-key">{z.key}</span><span className="hs-text"><b>{z.place}</b><i>{z.team}</i></span>
        </button>
      ))}
      </div>
    </div>
  )
}

export class GLBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(e: unknown) { console.warn('3D view unavailable, showing the still drawing instead.', e); useStore.getState().setIntro('done') }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}
