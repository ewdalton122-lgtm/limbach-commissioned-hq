import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import { useNavigate } from 'react-router-dom'
import { useProgress, useStore } from '../store'
import { site, team } from '../content'
import { sfx } from '../ui/sound'

/** At 27/27: the plant starts up, the hospital lights, and the series PASS board lands. */
export default function StartupOverlay({ force }: { force?: boolean }) {
  const { done, total } = useProgress()
  const setStartup = useStore((s) => s.setStartup)
  const setMode = useStore((s) => s.setMode)
  const setFocus = useStore((s) => s.setFocus)
  const [show, setShow] = useState(false)
  const played = useRef(false)
  const nav = useNavigate()
  useEffect(() => {
    if ((done >= total || force) && !played.current) {
      played.current = true
      setMode('commissioned')
      setFocus('plant')
      sfx.startup()
      const o = { v: 0 }
      gsap.to(o, { v: 1, duration: 4, ease: 'power2.inOut', onUpdate: () => setStartup(o.v), onComplete: () => { setFocus('home'); setShow(true); sfx.pass() } })
    }
    if (done < total && !force) { played.current = false; setShow(false) }
  }, [done, total, force, setStartup, setMode, setFocus])
  if (!show) return null
  const ask = (site as any).leadership.ask
  const t: any = team
  return createPortal(
    <div className="passboard-back" onClick={() => setShow(false)}>
      <div className="passboard" onClick={(e) => e.stopPropagation()}>
        <div className="pb-stamp">PASS</div>
        <div className="eyebrow">Commissioned · Systems 01–04 · PASS</div>
        <h2>Westmere is online.</h2>
        <div className="pb-grid">
          {['Marketing', 'Sales & Quoting', 'Field Service', 'Integration & Trust'].map((s, i) => (
            <div key={s}><span className="mono">System 0{i + 1}</span><b>{s}</b><em>PASS</em></div>
          ))}
        </div>
        <p className="pb-goal">The goal: no silos by 2030. <span className="muted">Separate brands. One platform.</span></p>
        <p>{ask.text}</p>
        <div className="pb-a">
          <a className="btn solid" href={`mailto:${t.contact.to.join(',')}?cc=${t.contact.cc.join(',')}&subject=${encodeURIComponent(ask.subject)}`}>{ask.cta}</a>
          <button className="btn" onClick={() => { setShow(false); nav('/leadership') }}>Read the leadership brief</button>
          <button className="btn" onClick={() => setShow(false)}>Keep exploring</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
