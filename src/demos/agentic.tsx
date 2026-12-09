import { Children, useEffect, useRef, useState, type ReactNode } from 'react'
import { Util } from './slds'

/**
 * Motion + Agentforce kit for the clickable demos.
 * Nothing appears instantly: work shows a spinner or progress, agents show their reasoning, then type.
 */

export const REDUCED = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Advances 0 → durations.length through timed phases. Restarts when `key` changes. */
export function usePhase(durations: number[], run = true, key: unknown = 0) {
  const [p, setP] = useState(0)
  useEffect(() => {
    setP(0)
    if (!run) return
    if (REDUCED) { setP(durations.length); return }
    const ts: any[] = []
    let acc = 0
    durations.forEach((d, i) => { acc += d; ts.push(setTimeout(() => setP(i + 1), acc)) })
    return () => ts.forEach(clearTimeout)
  }, [run, key]) // eslint-disable-line react-hooks/exhaustive-deps
  return p
}

/** True once `ms` has passed since mount (or since `key` changed). */
export function useAfter(ms: number, key: unknown = 0) {
  const [on, setOn] = useState(REDUCED)
  useEffect(() => { setOn(REDUCED); if (REDUCED) return; const t = setTimeout(() => setOn(true), ms); return () => clearTimeout(t) }, [ms, key])
  return on
}

/** Calls fn once, after the component has been mounted for ms. */
export function useOnceAfter(ms: number, fn?: () => void) {
  const f = useRef(fn); f.current = fn
  useEffect(() => { const t = setTimeout(() => f.current?.(), REDUCED ? 0 : ms); return () => clearTimeout(t) }, [ms])
}

export function Spinner({ size = 18, light }: { size?: number; light?: boolean }) {
  return <span className={`a-spin ${light ? 'light' : ''}`} style={{ width: size, height: size }} aria-label="Working" />
}

/** The blue Lightning page-load bar. */
export function LoadBar() { return <div className="a-loadbar" aria-hidden="true"><i /></div> }

export function Skeleton({ rows = 3, h = 12 }: { rows?: number; h?: number }) {
  return <div className="a-skel">{Array.from({ length: rows }, (_, i) => <i key={i} style={{ height: h, width: `${92 - ((i * 23) % 40)}%` }} />)}</div>
}

export function Progress({ value, label, tone = 'brand' }: { value: number; label?: ReactNode; tone?: 'brand' | 'green' | 'agent' }) {
  return (
    <div className={`a-prog ${tone}`}>
      {label && <div className="a-prog-l"><span>{label}</span><b>{Math.round(value)}%</b></div>}
      <div className="a-prog-t"><i style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>
    </div>
  )
}

/** A progress bar that fills over `ms`, walking through labels, then calls onDone. */
export function TimedProgress({ ms = 2400, labels, onDone, tone }: { ms?: number; labels: string[]; onDone?: () => void; tone?: 'brand' | 'green' | 'agent' }) {
  const [v, setV] = useState(REDUCED ? 100 : 0)
  const done = useRef(false)
  useEffect(() => {
    if (REDUCED) { onDone?.(); return }
    const t0 = performance.now()
    let raf = 0
    const tick = () => {
      const k = Math.min(1, (performance.now() - t0) / ms)
      setV(100 * (1 - Math.pow(1 - k, 2)))
      if (k < 1) raf = requestAnimationFrame(tick)
      else if (!done.current) { done.current = true; onDone?.() }
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const li = Math.min(labels.length - 1, Math.floor((v / 100) * labels.length))
  return <Progress value={v} label={v >= 100 ? labels[labels.length - 1] : labels[li]} tone={tone} />
}

/** Counts from `from` to `to` over ms. */
export function CountUp({ to, from = 0, ms = 1200, format = (n: number) => Math.round(n).toLocaleString(), delay = 0 }: { to: number; from?: number; ms?: number; format?: (n: number) => string; delay?: number }) {
  const [v, setV] = useState(REDUCED ? to : from)
  useEffect(() => {
    if (REDUCED) { setV(to); return }
    let raf = 0
    const t = setTimeout(() => {
      const t0 = performance.now()
      const tick = () => {
        const k = Math.min(1, (performance.now() - t0) / ms)
        setV(from + (to - from) * (1 - Math.pow(1 - k, 3)))
        if (k < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }, delay)
    return () => { clearTimeout(t); cancelAnimationFrame(raf) }
  }, [to, from, ms, delay])
  return <>{format(v)}</>
}

/** Text streamed in as if spoken: word by word with a caret. Click to finish. */
export function Stream({ text, cps = 42, delay = 0, onDone, className }: { text: string; cps?: number; delay?: number; onDone?: () => void; className?: string }) {
  const [n, setN] = useState(REDUCED ? text.length : 0)
  const done = useRef(false)
  const finish = () => { setN(text.length) }
  useEffect(() => {
    if (REDUCED) { onDone?.(); return }
    let iv: any
    const t = setTimeout(() => {
      iv = setInterval(() => setN((k) => {
        if (k >= text.length) { clearInterval(iv); return k }
        // advance to the end of the next word, at roughly `cps` characters per second
        let j = k + 1
        while (j < text.length && text[j] !== ' ') j++
        return Math.min(text.length, j + 1)
      }), Math.max(16, 1000 / (cps / 5.5)))
    }, delay)
    return () => { clearTimeout(t); clearInterval(iv) }
  }, [text]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (n >= text.length && !done.current) { done.current = true; onDone?.() } }, [n, text.length, onDone])
  return <span className={`a-stream ${className || ''}`} onClick={finish}>{text.slice(0, n)}{n < text.length && <span className="a-caret" />}</span>
}

/** A form value typed in character by character. */
export function TypeIn({ value, cps = 26, delay = 0, onDone }: { value: string; cps?: number; delay?: number; onDone?: () => void }) {
  const [n, setN] = useState(REDUCED ? value.length : 0)
  const fired = useRef(false)
  useEffect(() => {
    if (REDUCED) return
    let iv: any
    const t = setTimeout(() => { iv = setInterval(() => setN((k) => Math.min(value.length, k + 1)), 1000 / cps) }, delay)
    return () => { clearTimeout(t); clearInterval(iv) }
  }, [value]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (n >= value.length && !fired.current) { fired.current = true; onDone?.() } }, [n, value.length, onDone])
  return <>{value.slice(0, n)}{n < value.length && <span className="a-caret dark" />}</>
}

export type ThinkStep = { label: string; detail?: string }

/** Agentforce reasoning: each step spins, then checks, one after another. Then the sources it used. */
export function Thinking({ steps, stepMs = 780, used, onDone, start = true }: { steps: ThinkStep[]; stepMs?: number; used?: string; onDone?: () => void; start?: boolean }) {
  const p = usePhase(steps.map(() => stepMs), start)
  const fired = useRef(false)
  useEffect(() => { if (p >= steps.length && !fired.current) { fired.current = true; onDone?.() } }, [p, steps.length, onDone])
  return (
    <div className="a-think">
      {steps.map((s, k) => (
        <div key={s.label} className={`a-think-i ${k < p ? 'done' : k === p ? 'cur' : 'wait'}`}>
          <span className="a-think-s">{k < p ? <Util name="check" size={10} color="#fff" /> : k === p ? <Spinner size={12} /> : null}</span>
          <div><b>{s.label}</b>{s.detail && k < p && <em>{s.detail}</em>}</div>
        </div>
      ))}
      {used && p >= steps.length && <div className="a-used"><Util name="einstein" size={11} color="#5c5c5c" /> Used: {used}</div>}
    </div>
  )
}

/** The Agentforce card that wraps every agent output in the demos. */
export function AgentCard({ title, children, working, footer = true, className, action }: { title: ReactNode; children: ReactNode; working?: boolean; footer?: boolean; className?: string; action?: ReactNode }) {
  return (
    <div className={`a-card ${working ? 'working' : ''} ${className || ''}`}>
      <div className="a-card-h">
        <span className="a-mark"><Util name="sparkles" size={13} color="#fff" /></span>
        <b>{title}</b>
        {working && <span className="a-card-w"><Spinner size={12} /> Agentforce is working…</span>}
        {action && <span className="a-card-act">{action}</span>}
      </div>
      <div className="a-card-b">{children}</div>
      {footer && <div className="a-card-f">Generated by Agentforce · review before use</div>}
    </div>
  )
}

/** Children slide in one after another. */
export function Stagger({ children, gap = 140, className }: { children: ReactNode; gap?: number; className?: string }) {
  return <div className={`a-stagger ${className || ''}`}>{Children.toArray(children).map((c, i) => <div key={i} style={{ animationDelay: `${REDUCED ? 0 : i * gap}ms` }}>{c}</div>)}</div>
}

/** A factor bar that grows to its value. */
export function Factor({ label, value, weight, delay = 0, note }: { label: string; value: number; weight?: string; delay?: number; note?: string }) {
  return (
    <div className="a-factor">
      <div className="a-factor-l"><span>{label}</span>{weight && <em>{weight}</em>}</div>
      <div className="a-factor-t"><i style={{ ['--w' as any]: `${value}%`, animationDelay: `${REDUCED ? 0 : delay}ms` }} /></div>
      {note && <div className="a-factor-n">{note}</div>}
    </div>
  )
}

/** A centred working veil over the window, the way Lightning shows a save in progress. */
export function WorkVeil({ label }: { label: string }) {
  return <div className="a-veil"><div><Spinner size={26} /><span>{label}</span></div></div>
}
