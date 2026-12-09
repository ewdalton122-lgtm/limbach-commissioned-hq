import { Link, useLocation, useNavigate } from 'react-router-dom'
import { asset, ZONES } from '../content'
import { useStore } from '../store'
import { useState } from 'react'
import RolePicker from './RolePicker'
import { startTour } from '../explore/tour'
import { sfx } from './sound'

export default function Header() {
  const loc = useLocation()
  const nav = useNavigate()
  const sound = useStore((s) => s.sound)
  const setSound = useStore((s) => s.setSound)
  const [roles, setRoles] = useState(false)
  const seg = loc.pathname.split('/')[1]
  const zone = ZONES.find((z) => z.id === seg)
  const crumbs: Record<string, string> = { thread: 'The Thread', leadership: 'Leadership brief', roadmap: 'Roadmap', team: 'Your team', cto: 'For the CTO' }
  return (
    <header className="header">
      <Link to="/" className="logos" aria-label="Limbach, Commissioned: home">
        <img className="l" src={asset('brand/limbach/limbach-logo-white.svg')} alt="Limbach" />
        <span className="div" />
        <img className="s" src={asset('brand/salesforce/salesforce-logo-full-color.png')} alt="Salesforce" />
      </Link>
      <nav className="crumb" aria-label="Breadcrumb">
        <Link to="/" style={{ textDecoration: 'none' }}>Westmere job site</Link>
        {zone && <><span>›</span><b>{zone.place}</b></>}
        {crumbs[seg] && <><span>›</span><b>{crumbs[seg]}</b></>}
      </nav>
      <div className="spacer" />
      <div className="actions">
        <button className="btn hide-sm" onClick={() => setRoles(true)}>Where do you sit?</button>
        <button className="btn hide-sm" onClick={() => { nav('/'); setTimeout(startTour, 50) }}>Take the 3-minute tour</button>
        <button className="btn icon hide-sm" aria-pressed={sound} aria-label={sound ? 'Sound on' : 'Sound off'} title="Sound" onClick={() => { setSound(!sound); if (!sound) sfx.unlock() }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 5 6 9H2v6h4l5 4V5z" />{sound ? <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" /> : <path d="m23 9-6 6M17 9l6 6" />}</svg>
        </button>
        <button className="present-btn" onClick={() => nav('/present')} title="Present (P)">
          <span className="dot" /> Present
        </button>
      </div>
      {roles && <RolePicker onClose={() => setRoles(false)} />}
    </header>
  )
}
