import { useEffect, useState } from 'react'
import { hasWebGL } from '../three/Fallback'
import { Link, useNavigate } from 'react-router-dom'
import { leaksFor } from '../three/Hotspots'
import { company, site, ZONES } from '../content'
import { useProgress, useStore, zoneCount, zoneDone, type Mode } from '../store'
import { Badge } from '../ui/Badge'
import { sfx } from '../ui/sound'

const STEPS: Mode[] = ['today', 'leaks', 'commissioned']

export function fmtHour(h: number) {
  const hh = Math.floor(h), mm = Math.round((h - hh) * 60)
  const ap = hh >= 12 ? 'PM' : 'AM'
  const h12 = hh > 12 ? hh - 12 : hh
  return `${h12}:${String(mm).padStart(2, '0')} ${ap}`
}

export function ProgressMeter({ compact }: { compact?: boolean }) {
  const { done, total } = useProgress()
  const reset = useStore((s) => s.resetChecks)
  const nav = useNavigate()
  return (
    <div className={`progress glass ${compact ? 'compact' : ''}`} aria-label={`Commissioning progress ${done} of ${total}`}>
      <div className="progress-top">
        <span className="mono">Commissioning progress</span>
        <b>{done}<span>/{total}</span></b>
      </div>
      <div className="progress-bar"><i style={{ width: `${(done / total) * 100}%` }} /></div>
      {!compact && (
        <div className="progress-note">
          {done === 0 ? 'Every check you pass in a demo adds a piece to the new central plant.' : done >= total ? 'All systems commissioned. Westmere is online.' : `${total - done} checks to start-up.`}
          <span className="progress-links">
            <button onClick={() => nav('/present')}>Run the demos</button>
            {done > 0 && <button onClick={() => reset()}>Reset</button>}
          </span>
        </div>
      )}
    </div>
  )
}

export function ModeStepper() {
  const mode = useStore((s) => s.mode)
  const setMode = useStore((s) => s.setMode)
  const story = (site as any).ui.home.story
  const i = STEPS.indexOf(mode)
  return (
    <div className="stepper glass" role="group" aria-label={story.aria}>
      <div className="stepper-row">
        {STEPS.map((m, k) => (
          <button key={m} className={`step ${m} ${mode === m ? 'on' : ''}`} aria-pressed={mode === m} onClick={() => { setMode(m); sfx.click() }}>
            <span className="n">{k + 1}</span>
            <span><b>{story.steps[m].label}</b>{m !== 'leaks' && <i>{(site as any).toggles.mode.notes[m]}</i>}</span>
          </button>
        ))}
        <button className="btn small" onClick={() => setMode(STEPS[(i + 1) % 3])}>{i === 2 ? story.again : story.next} →</button>
      </div>
      <p className="stepper-line"><span className={`dot ${mode}`} />{story.steps[mode].line}</p>
    </div>
  )
}

export function Tools() {
  const lensOn = useStore((s) => s.lensOn)
  const setLensOn = useStore((s) => s.setLensOn)
  const xray = useStore((s) => s.xray)
  const setXray = useStore((s) => s.setXray)
  const hour = useStore((s) => s.hour)
  const setHour = useStore((s) => s.setHour)
  return (
    <div className="tools glass">
      <button className="tool" aria-pressed={lensOn} onClick={() => setLensOn(!lensOn)} title="Thermal lens (T)">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
        <span>Thermal lens</span><span className="kbd">T</span>
      </button>
      <button className="tool" aria-pressed={xray} onClick={() => setXray(!xray)} title="X-ray: building systems and business systems (X)">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 21V9" /></svg>
        <span>X-ray</span><span className="kbd">X</span>
      </button>
      <LiteToggle />
      <label className="tool time">
        <span className="mono">One day at Westmere</span>
        <input type="range" min={6.5} max={12} step={0.05} value={hour} onChange={(e) => setHour(parseFloat(e.target.value))} aria-label="Time of day" />
        <b>{fmtHour(hour)}</b>
      </label>
    </div>
  )
}

const GL_OK = typeof window !== 'undefined' && hasWebGL()

function LiteToggle() {
  const gl = GL_OK
  const lite = useStore((s) => s.lite)
  const setLite = useStore((s) => s.setLite)
  if (!gl) return null
  return (
    <button className="tool" aria-pressed={lite} onClick={() => setLite(!lite, 'user')} title="Drawing view: a still drawing instead of live 3D, for slower computers">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 17l6-6 4 4 8-8" /></svg>
      <span>{lite ? '3D off (drawing view)' : 'Live 3D'}</span>
    </button>
  )
}

export function useSiteHotkeys() {
  const nav = useNavigate()
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable]')) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (document.querySelector('.demo-modal, .modal-back')) return
      const s = useStore.getState()
      const k = e.key.toLowerCase()
      if (k === 't') s.setLensOn(!s.lensOn)
      else if (k === 'x') s.setXray(!s.xray)
      else if (k === 'p') nav('/present')
      else if (k === 'l') nav('/marketing')
      else if (k === '2') nav('/sales')
      else if (k === 'b') nav('/service')
      else if (k === 'c') nav('/integration')
      else if (k === 'h' || k === 'escape') nav('/')
      else if (k === '1') s.setMode('today')
      else if (k === '3') s.setMode('commissioned')
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [nav])
}

const TIP_W = 270, TIP_H = 150
/** Where the rail's left edge ends up once hover has widened it (independent of the animation's progress). */
function railLeftExpanded(el: HTMLElement, rail: DOMRect) {
  let inner = 0
  el.querySelectorAll<HTMLElement>('.elev-k').forEach((k) => {
    const key = k.firstElementChild as HTMLElement | null, label = k.querySelector<HTMLElement>('.elev-l')
    inner = Math.max(inner, (key?.offsetWidth || 28) + 10 + (label?.scrollWidth || 0) + 16)
  })
  el.querySelectorAll<HTMLElement>('.elev-x').forEach((x) => { inner = Math.max(inner, x.scrollWidth) })
  const cs = getComputedStyle(el)
  const chrome = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth)
  return Math.min(rail.left, rail.right - inner - chrome)
}

function tipPos(p: { x: number; y: number }) {
  const W = window.innerWidth, H = window.innerHeight
  let left = p.x > W / 2 ? p.x - 18 - TIP_W : p.x + 18
  // over the floor rail: sit just left of the (expanded) rail so it never covers the floor names
  const el = document.querySelector('.elev') as HTMLElement | null
  const rail = el?.getBoundingClientRect()
  if (el && rail && p.x >= rail.left - 220 && p.x <= rail.right && p.y >= rail.top && p.y <= rail.bottom) left = railLeftExpanded(el, rail) - 12 - TIP_W
  return { left: Math.max(8, Math.min(W - TIP_W - 8, left)), top: Math.max(8, Math.min(H - TIP_H - 8, p.y + 14)) }
}

function Tooltip() {
  const hovered = useStore((s) => s.hovered)
  const mode = useStore((s) => s.mode)
  const checks = useStore((s) => s.checks)
  const [pos, setPos] = useState({ x: -999, y: -999 })
  useEffect(() => {
    const m = (e: PointerEvent) => setPos({ x: e.clientX, y: e.clientY })
    window.addEventListener('pointermove', m)
    return () => window.removeEventListener('pointermove', m)
  }, [])
  if (!hovered) return null
  const z = ZONES.find((x) => x.id === hovered)
  if (!z && hovered !== 'plant') return null
  const leaks = z && mode === 'leaks' ? leaksFor(z.id) : []
  return (
    // open toward the middle of the screen: left of the cursor on the right half (the floor rail), right of it on the left half
    <div className="tip glass" style={{ ...tipPos(pos), ['--acc' as any]: z?.accent || 'var(--lime)' }}>
      {z ? (
        <>
          <div className="tip-h"><span className="zk sm">{z.key}</span><b>{z.place}</b><em>{zoneCount(checks, z.id)}/{z.checks.length}</em></div>
          <div className="tip-t">{z.team} · {z.where}</div>
          {leaks.length > 0 ? <div className="tip-leak"><span className="leak-dot small" /> {leaks[0].title}{leaks[0].figure?.value ? ` · ${leaks[0].figure.value}` : ''}</div> : <div className="tip-b">{z.blurb}</div>}
          <div className="tip-go">Click to go inside →</div>
        </>
      ) : (
        <>
          <div className="tip-h"><b>New central plant</b></div>
          <div className="tip-b">Every check you pass in a demo adds a piece. At 27 of 27 it starts up.</div>
          <div className="tip-go">Click to follow the thread →</div>
        </>
      )}
    </div>
  )
}

function Elevator() {
  const checks = useStore((s) => s.checks)
  const hovered = useStore((s) => s.hovered)
  const setHovered = useStore((s) => s.setHovered)
  const order = ['integration', 'sales', 'marketing', 'service']
  return (
    <nav className="elev glass" aria-label="Job site">
      {order.map((id) => {
        const z = ZONES.find((x) => x.id === id)!
        const pass = zoneDone(checks, z.id)
        return (
          <Link key={z.id} to={`/${z.id}`} className={`elev-k ${hovered === z.id ? 'on' : ''} ${pass ? 'pass' : ''}`} style={{ ['--acc' as any]: z.accent }} onMouseEnter={() => setHovered(z.id)} onMouseLeave={() => setHovered(null)}>
            <span className="zk sm">{z.key}</span>
            <span className="elev-l"><b>{z.place}</b><i>{z.team}</i></span>
          </Link>
        )
      })}
      <span className="elev-div" />
      <Link to="/thread" className="elev-x">The Thread</Link>
      <Link to="/leadership" className="elev-x">Leadership brief</Link>
    </nav>
  )
}

function Dock() {
  const mode = useStore((s) => s.mode)
  const setMode = useStore((s) => s.setMode)
  const lensOn = useStore((s) => s.lensOn)
  const setLensOn = useStore((s) => s.setLensOn)
  const xray = useStore((s) => s.xray)
  const setXray = useStore((s) => s.setXray)
  const hour = useStore((s) => s.hour)
  const setHour = useStore((s) => s.setHour)
  const { done, total } = useProgress()
  const story = (site as any).ui.home.story
  return (
    <div className="dock glass" role="toolbar" aria-label="View controls">
      <div className="seg" role="group" aria-label={story.aria}>
        {STEPS.map((m) => (
          <button key={m} className={`seg-b ${m} ${mode === m ? 'on' : ''}`} aria-pressed={mode === m} onClick={() => { setMode(m); sfx.click() }} title={story.steps[m].line}>
            <span className="dot" />{story.steps[m].label}
          </button>
        ))}
      </div>
      <span className="dock-div" />
      <button className="dock-b" aria-pressed={lensOn} onClick={() => setLensOn(!lensOn)} title="Thermal lens (T)">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg> Lens
      </button>
      <button className="dock-b" aria-pressed={xray} onClick={() => setXray(!xray)} title="X-ray: see the systems under the site (X)">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 21V9" /></svg> X-ray
      </button>
      <label className="dock-time" title="One day at Westmere">
        <input type="range" min={6.5} max={12} step={0.05} value={hour} onChange={(e) => setHour(parseFloat(e.target.value))} aria-label="Time of day" />
        <b>{fmtHour(hour)}</b>
      </label>
      <span className="dock-div" />
      <span className="dock-prog" title="Commissioning progress"><b>{done}</b>/{total}<i style={{ ['--p' as any]: `${(done / total) * 100}%` }} /></span>
    </div>
  )
}

export default function Home() {
  const intro = useStore((s) => s.intro)
  const mode = useStore((s) => s.mode)
  useSiteHotkeys()
  if (intro !== 'done') return null
  const story = (site as any).ui.home.story
  return (
    <div className="home">
      <section className="hero2 fade-up">
        <div className="eyebrow">Limbach, Commissioned · Westmere</div>
        <h1>All of Limbach,<br />on one job site.</h1>
        <div className="tri" aria-hidden="true"><i /><i /><i /></div>
        <p className="hero2-line"><span className={`dot ${mode}`} />{story.steps[mode].line}</p>
      </section>
      <Elevator />
      <Dock />
      <Tooltip />
    </div>
  )
}
