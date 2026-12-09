import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useStore } from '../store'
import { zoneById, type FloorId } from '../content'
import { sfx } from '../ui/sound'

export type Step = { id: string; title: string; body: string; do: string; check?: number; clock?: string; chip?: string; chipOnEnter?: boolean; hold?: number; kind?: 'click' | 'drag' | 'point' | 'tap' }

export type DemoApi = { i: number; act: (id: string) => void; step: Step | undefined; done: boolean }

type Props = {
  zone: FloorId
  title: string
  steps: Step[]
  startChip?: string
  autopilot?: boolean
  onFinish?: () => void
  onNext?: () => void
  pass: { goal: string; jab: string; ask: string }
  children: (api: DemoApi) => ReactNode
}

/** The shared demo shell: guide, window, checklist tab beside the window, ghost-cursor autopilot, PASS card. */
export function DemoShell({ zone, title, steps, startChip, autopilot: autoInit = false, onFinish, onNext, pass, children }: Props) {
  const z = zoneById(zone)
  const addCheck = useStore((s) => s.addCheck)
  const checks = useStore((s) => s.checks)
  const [i, setI] = useState(0)
  const [showPass, setShowPass] = useState(false)
  const [auto, setAuto] = useState(autoInit)
  const [ring, setRing] = useState<DOMRect | null>(null)
  const [cursor, setCursor] = useState<{ x: number; y: number; click: number }>({ x: 40, y: 40, click: 0 })
  const win = useRef<HTMLDivElement>(null)
  const step = steps[i]
  const done = i >= steps.length
  useEffect(() => { if (!done) { setShowPass(false); return } const t = setTimeout(() => setShowPass(true), 2600); return () => clearTimeout(t) }, [done])
  const iRef = useRef(i)
  iRef.current = i

  const act = useCallback((id: string) => {
    const s = steps[iRef.current]
    if (!s || s.id !== id) return
    sfx.click()
    if (s.check !== undefined) { addCheck(`${zone}:${s.check}`); setTimeout(() => sfx.tick(), 180) }
    const next = iRef.current + 1
    setI(next)
    if (next >= steps.length) { setTimeout(() => sfx.pass(), 400); onFinish?.() }
  }, [steps, zone, addCheck, onFinish])

  // Track the current target for the hint ring.
  useLayoutEffect(() => {
    if (done) { setRing(null); return }
    const measure = () => {
      const root = win.current
      const el = root?.querySelector(`[data-t="${step.id}"]`) as HTMLElement | null
      if (!root || !el) { setRing(null); return }
      const a = root.getBoundingClientRect(), b = el.getBoundingClientRect()
      setRing(new DOMRect(b.left - a.left, b.top - a.top, b.width, b.height))
    }
    measure()
    const id = setInterval(measure, 200)
    return () => clearInterval(id)
  }, [i, done, step])

  // Autopilot: glide the ghost cursor to the target and click it.
  useEffect(() => {
    if (!auto || done) return
    let t2: any
    const t1 = setTimeout(() => {
      const root = win.current
      const el = root?.querySelector(`[data-t="${step.id}"]`) as HTMLElement | null
      if (!root || !el) return
      const a = root.getBoundingClientRect(), b = el.getBoundingClientRect()
      setCursor((c) => ({ ...c, x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2 }))
      t2 = setTimeout(() => { setCursor((c) => ({ ...c, click: c.click + 1 })); const live = win.current?.querySelector(`[data-t="${step.id}"]`) as HTMLElement | null; if (live) live.click(); else act(step.id) }, 950)
    }, 2400 + (step.hold || 0))
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [auto, i, done, step, act])

  // Hotkeys inside a demo: A autopilot, R reset, →/← step.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input,textarea')) return
      const k = e.key.toLowerCase()
      if (k === 'a') setAuto((v) => !v)
      if (k === 'r') setI(0)
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])

  const lastClock = [...steps.slice(0, i + 1)].reverse().find((s) => s.clock)?.clock || steps[0]?.clock
  const chipStep = [...steps.slice(0, i + 1)].map((s, k) => ({ s, k })).reverse().find(({ s, k }) => s.chip && (k < i || s.chipOnEnter))
  const chip = chipStep?.s.chip || startChip
  const count = z.checks.filter((_, k) => checks[`${zone}:${k}`]).length

  return (
    <div className="demo" style={{ ['--acc' as any]: z.accent }}>
      <div className="demo-guide">
        <div className="eyebrow" style={{ color: z.accent }}>{z.system}</div>
        <h3>{title}</h3>
        {!done ? (
          <>
            <div className="mono muted">Step {i + 1} of {steps.length}</div>
            <h4>{step.title}</h4>
            <p>{step.body}</p>
            <div className="demo-do"><span className="mono">{auto ? 'Watch' : 'Your move'}</span>{step.do}</div>
          </>
        ) : (
          <>
            <h4>All checks passed.</h4>
            <p>{pass.goal}</p>
          </>
        )}
        <div className="demo-ctl">
          <button className="btn small" aria-pressed={auto} onClick={() => setAuto(!auto)}>{auto ? '❚❚ Pause' : '▶ Play'} <span className="kbd">A</span></button>
          <button className="btn small" disabled={i === 0} onClick={() => setI(Math.max(0, i - 1))}>Back</button>
          {!done && <button className="btn small" onClick={() => act(step.id)}>Skip</button>}
          <button className="btn small" onClick={() => setI(0)}>Start over <span className="kbd">R</span></button>
        </div>
        <div className="demo-bar"><i style={{ width: `${(Math.min(i, steps.length) / steps.length) * 100}%` }} /></div>
      </div>

      <div className="demo-stage">
        <div className="demo-window">
          <div className="demo-chrome"><span /><span /><span /><em>Salesforce · illustrative records</em></div>
          <div className="demo-screen" ref={win}>
            {children({ i, act, step, done })}
            {ring && !done && (
              <div className={`demo-ring ${step.kind || 'click'}`} style={{ left: ring.x - 6, top: ring.y - 6, width: ring.width + 12, height: ring.height + 12 }} />
            )}
            {auto && !done && (
              <div className="ghost" style={{ left: cursor.x, top: cursor.y }}>
                <svg width="22" height="22" viewBox="0 0 24 24"><path d="M4 2l16 10-7 1.5L9.5 21z" fill="#fff" stroke="#111" strokeWidth="1.4" /></svg>
                <span key={cursor.click} className="ghost-ripple" />
              </div>
            )}
            {done && showPass && (
              <div className="demo-pass">
                <div className="pb-stamp">PASS</div>
                <div className="mono">{z.checks.length} / {z.checks.length} checks · one platform</div>
                <h3>{pass.goal}</h3>
                <p className="jab">{pass.jab}</p>
                <p>{pass.ask}</p>
                <div className="pb-a">
                  <button className="btn" onClick={() => setI(0)}>Replay</button>
                  {onNext && <button className="btn solid" onClick={onNext}>Next system →</button>}
                </div>
              </div>
            )}
          </div>
        </div>
        <aside className="demo-check">
          <div className="mono">{z.system.split(' · ')[0]} · test</div>
          <div className="demo-count"><b>{count}</b>/{z.checks.length}</div>
          {(lastClock || chip) && (
            <div className="demo-chip">
              <span className="chip-dot" />
              <div><b>{lastClock}</b>{chip && <i>{chip}</i>}</div>
            </div>
          )}
          <ul>
            {z.checks.map((c, k) => <li key={c} className={checks[`${zone}:${k}`] ? 'on' : ''}><span>{checks[`${zone}:${k}`] ? '✓' : ''}</span>{c}</li>)}
          </ul>
        </aside>
      </div>
    </div>
  )
}
