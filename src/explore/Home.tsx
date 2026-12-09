import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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

function LiteToggle() {
  const gl = typeof window !== 'undefined' && !!document.createElement('canvas').getContext('webgl')
  const lite = useStore((s) => s.lite)
  const setLite = useStore((s) => s.setLite)
  if (!gl) return null
  return (
    <button className="tool" aria-pressed={lite} onClick={() => setLite(!lite)} title="Drawing view: a still drawing instead of live 3D, for slower computers">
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

export default function Home() {
  const intro = useStore((s) => s.intro)
  const checks = useStore((s) => s.checks)
  const hovered = useStore((s) => s.hovered)
  const setHovered = useStore((s) => s.setHovered)
  const [showStart, setShowStart] = useState(true)
  const nav = useNavigate()
  useSiteHotkeys()
  if (intro !== 'done') return null
  const facts = (company as any).facts as any[]
  return (
    <div className="home">
      <section className="hero fade-up">
        <div className="eyebrow">Limbach, Commissioned · Westmere</div>
        <h1>All of Limbach,<br />on one job site.</h1>
        <p>Every team touches one hospital job. One platform runs under the whole site, and everything stands on Viewpoint Vista.</p>
        <div className="titleblock">
          <div className="tb-row">
            <div><span className="mono">Project</span><b>Limbach, Commissioned</b></div>
            <div className="tb-sheet"><span className="mono">Sheet</span><b>01</b></div>
          </div>
          <div className="tb-row"><div><span className="mono">Job site</span><b>Westmere Regional Medical Center</b><i>Central plant chiller replacement · fictional</i></div></div>
          <div className="tb-row"><div><span className="mono">Client</span><b>{(company as any).legal}</b><i>{(company as any).tagline.text}</i></div></div>
          <div className="tb-facts">
            <Badge type="public" source={facts.map((f) => f.source).join(' · ')} />
            {facts.map((f) => (
              <div key={f.id} title={f.source}><b>{f.value}</b><span>{f.label}</span></div>
            ))}
          </div>
          <div className="tb-row last"><div><span className="mono">Drawn by</span><b>Salesforce account team</b></div></div>
        </div>
      </section>

      <nav className="zone-list fade-up" aria-label="Job site">
        {ZONES.map((z) => {
          const pass = zoneDone(checks, z.id)
          const n = zoneCount(checks, z.id)
          return (
            <Link key={z.id} to={`/${z.id}`} className={`zone-card ${hovered === z.id ? 'hover' : ''}`} style={{ ['--acc' as any]: z.accent }} onMouseEnter={() => setHovered(z.id)} onMouseLeave={() => setHovered(null)}>
              <span className="zk">{z.key}</span>
              <span className="zt"><b>{z.place}</b><i>{z.team}</i></span>
              <span className="zs">{pass ? <em className="pass">PASS</em> : <em>{n}/{z.checks.length}</em>}</span>
            </Link>
          )
        })}
        <div className="zone-more">
          <Link to="/thread" className="btn small">The Thread</Link>
          <Link to="/leadership" className="btn small">Leadership brief</Link>
          <Link to="/roadmap" className="btn small">Roadmap</Link>
        </div>
      </nav>

      {showStart && (
        <div className="start glass fade-up">
          <span>New here?</span>
          <button className="btn small solid" onClick={() => { import('./tour').then((m) => m.startTour()); setShowStart(false) }}>▶ Take the 3-minute tour</button>
          <button className="btn small" onClick={() => nav('/marketing')}><span className="kbd">L</span> Start at the Lobby</button>
          <button className="btn small" onClick={() => nav('/present')}>Present</button>
          <button className="btn icon small" aria-label="Dismiss" onClick={() => setShowStart(false)}>✕</button>
        </div>
      )}

      <div className="home-bottom">
        <Tools />
        <ModeStepper />
        <ProgressMeter />
      </div>
    </div>
  )
}
