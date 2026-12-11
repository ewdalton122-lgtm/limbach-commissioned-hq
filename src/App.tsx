import { Suspense, lazy, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { useStore, type Focus } from './store'
import Header from './ui/Header'
import Home from './explore/Home'
import IntroOverlay from './explore/IntroOverlay'
import ThermalLens from './explore/ThermalLens'
import ZonePanel from './explore/ZonePanel'
import TourOverlay from './explore/TourOverlay'
import StartupOverlay from './explore/StartupOverlay'
import { FICTION_LINE } from './content'
import { GLBoundary, StaticSite, hasWebGL } from './three/Fallback'

const GL = typeof window !== 'undefined' && hasWebGL()

const SiteCanvas = lazy(() => import('./three/SiteCanvas'))
const Present = lazy(() => import('./present/Present'))
const Presenter = lazy(() => import('./present/PresenterConsole'))
const Pages = lazy(() => import('./pages/Pages'))

const ZONE_ROUTES = ['marketing', 'sales', 'service', 'integration']

function useRouteFocus() {
  const loc = useLocation()
  const setFocus = useStore((s) => s.setFocus)
  const setRoom = useStore((s) => s.setRoom)
  const setIntro = useStore((s) => s.setIntro)
  useEffect(() => {
    const seg = loc.pathname.split('/')[1] || ''
    let f: Focus = 'home'
    if (ZONE_ROUTES.includes(seg)) f = seg as Focus
    if (seg === 'cto') f = 'cto'
    if (seg === 'thread') f = 'home'
    setRoom(ZONE_ROUTES.includes(seg))
    setFocus(f)
  }, [loc.pathname, setFocus, setRoom])
  // Skip the opening on deep links and repeat visits in the same session.
  useEffect(() => {
    const seen = sessionStorage.getItem('westmere-intro')
    const deep = (loc.pathname !== '/' && loc.pathname !== '') || new URLSearchParams(loc.search).has('nointro') || new URLSearchParams(window.location.search).has('nointro')
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (seen || deep || !GL || reduced) setIntro('done')
    sessionStorage.setItem('westmere-intro', '1')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

export default function App() {
  useRouteFocus()
  const lite = useStore((s) => s.lite)
  const setLite = useStore((s) => s.setLite)
  const liteAuto = useStore((s) => s.liteAuto)
  const loc = useLocation()
  const presenter = loc.pathname.startsWith('/presenter')
  if (presenter) return <Suspense fallback={null}><Presenter /></Suspense>
  const presenting = loc.pathname.startsWith('/present')
  const page = /^\/(leadership|roadmap|team|thread)/.test(loc.pathname)
  const capture = /capture/.test(window.location.href)
  return (
    <div className={`app ${capture ? 'capture' : ''}`}>
      {GL && !lite ? (
        <GLBoundary fallback={<StaticSite />}>
          <Suspense fallback={<div className="boot"><span className="mono">Commissioning…</span></div>}>
            <SiteCanvas />
          </Suspense>
        </GLBoundary>
      ) : <StaticSite />}
      {!presenting && <Header />}
      <div className="overlay">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/:zone" element={<ZonePanel />} />
          <Route path="/cto" element={<Suspense fallback={null}><Pages /></Suspense>} />
          <Route path="/thread" element={<Suspense fallback={null}><Pages /></Suspense>} />
          <Route path="/leadership" element={<Suspense fallback={null}><Pages /></Suspense>} />
          <Route path="/roadmap" element={<Suspense fallback={null}><Pages /></Suspense>} />
          <Route path="/team" element={<Suspense fallback={null}><Pages /></Suspense>} />
          <Route path="/present/*" element={<Suspense fallback={null}><Present /></Suspense>} />
        </Routes>
      </div>
      {!presenting && <IntroOverlay />}
      {!presenting && <TourOverlay />}
      {!presenting && <StartupOverlay />}
      <ThermalLens />
      {lite && GL && <button className="lite-note btn small" onClick={() => setLite(false)}>{liteAuto ? 'Switched to the drawing because 3D was running slowly' : 'Drawing view'} · Turn live 3D back on</button>}
      {!presenting && !page && !ZONE_ROUTES.includes(loc.pathname.split('/')[1] || '') && <div className="fineprint">{FICTION_LINE}</div>}
    </div>
  )
}
