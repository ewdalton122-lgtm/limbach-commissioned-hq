import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { SCENES, TRACKS, type Scene } from './scenes'
import { useStore } from '../store'
import { asset, reelById, floors, zoneById } from '../content'
import { DEMOS } from '../demos'
import ReelPlayer from '../explore/ReelPlayer'
import { ProgressMeter } from '../explore/Home'
import { sfx } from '../ui/sound'
import SceneBody from './SceneBody'
import LivePanel from '../ui/LivePanel'
import { isPresenter } from '../content/live'

export const CHANNEL = 'westmere-present'

export default function Present() {
  const loc = useLocation()
  const nav = useNavigate()
  const q = new URLSearchParams(loc.search)
  const [trackId, setTrackId] = useState(q.get('track') || 'full')
  const track = TRACKS.find((t) => t.id === trackId) || TRACKS[0]
  const list = useMemo(() => track.scenes.map((id) => SCENES.find((s) => s.id === id)!).filter(Boolean), [track])
  const fromPath = parseInt(loc.pathname.split('/')[2] || '1', 10)
  const [i, setI] = useState(Math.min(Math.max(1, isNaN(fromPath) ? 1 : fromPath), list.length) - 1)
  const [table, setTable] = useState(false)
  const [reel, setReel] = useState(false)
  const [black, setBlack] = useState(false)
  const [spot, setSpot] = useState(false)
  const [help, setHelp] = useState(false)
  const [auto, setAuto] = useState(false)
  const [live, setLive] = useState(false)
  const presenter = useMemo(() => isPresenter(), [])
  const [mouse, setMouse] = useState({ x: 0, y: 0 })
  const chan = useRef<BroadcastChannel | null>(null)
  const scene: Scene = list[i]

  const go = useCallback((n: number) => {
    const k = Math.max(0, Math.min(list.length - 1, n))
    setI(k); setTable(false); setReel(false); setLive(false); sfx.whoosh()
  }, [list.length])

  // Enter a scene: drive the 3D world.
  useEffect(() => {
    const s = useStore.getState()
    s.setFocus(scene.focus)
    if (scene.mode) s.setMode(scene.mode)
    s.setXray(!!scene.xray)
    s.setForceBuilt(scene.kind === 'finale')
    if (scene.kind !== 'finale') s.setStartup(0)
    if (scene.id === 'open') s.setIntro('map')
    else if (s.intro !== 'done') s.setIntro('done')
    window.history.replaceState(null, '', `#/present/${i + 1}${trackId !== 'full' ? `?track=${trackId}` : ''}`)
    chan.current?.postMessage({ type: 'state', i, trackId })
  }, [scene, i, trackId])

  // Presenter console sync.
  useEffect(() => {
    const c = new BroadcastChannel(CHANNEL)
    chan.current = c
    c.onmessage = (e) => {
      const m = e.data
      if (m.type === 'goto') go(m.i)
      if (m.type === 'track') { setTrackId(m.trackId); setI(0) }
      if (m.type === 'hello') c.postMessage({ type: 'state', i: iRef.current, trackId: trackRef.current })
    }
    return () => { c.close(); chan.current = null }
  }, [go])
  const iRef = useRef(i); iRef.current = i
  const trackRef = useRef(trackId); trackRef.current = trackId

  // Leave present: restore the explore state.
  useEffect(() => () => { const s = useStore.getState(); s.setForceBuilt(false); s.setXray(false); s.setStartup(0); s.setFocus('home') }, [])

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input,textarea,select')) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key
      const inDemo = scene.kind === 'demo'
      if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !inDemo)) { e.preventDefault(); go(i + 1) }
      else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); go(i - 1) }
      else if (/^[1-9]$/.test(k)) go(parseInt(k, 10) - 1)
      else if (k === '0') go(9)
      else if (k.toLowerCase() === 'o') setTable((v) => !v)
      else if (k.toLowerCase() === 'v') setReel((v) => !v)
      else if (k.toLowerCase() === 'b') setBlack((v) => !v)
      else if (k.toLowerCase() === 'l') setSpot((v) => !v)
      else if (k.toLowerCase() === 's') openConsole()
      else if (k.toLowerCase() === 't') { const s = useStore.getState(); s.setLensOn(!s.lensOn) }
      else if (k.toLowerCase() === 'x') { const s = useStore.getState(); s.setXray(!s.xray) }
      else if (k.toLowerCase() === 'f') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.() }
      else if (k.toLowerCase() === 'g' && presenter && scene.zone) setLive((v) => !v)
      else if (k === '?') setHelp((v) => !v)
      else if (k === 'Escape') { if (table || reel || help || live) { setTable(false); setReel(false); setHelp(false); setLive(false) } else nav('/') }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [i, go, nav, table, reel, help, live, presenter, scene.kind, scene.zone])

  useEffect(() => {
    if (!spot) return
    const m = (e: PointerEvent) => setMouse({ x: e.clientX, y: e.clientY })
    window.addEventListener('pointermove', m)
    return () => window.removeEventListener('pointermove', m)
  }, [spot])

  const openConsole = () => window.open(`${window.location.pathname}#/presenter`, 'westmere-presenter', 'width=1100,height=760')
  const reelId = scene.zone ? floors[scene.zone].reel : scene.kind === 'thread' || scene.id === 'open' || scene.kind === 'finale' ? 'r0' : null
  const Demo = scene.kind === 'demo' && scene.zone ? DEMOS[scene.zone] : null
  const next = list[i + 1]

  return (
    <div className={`present kind-${scene.kind}`}>
      <div className="p-top">
        <img src={asset('brand/limbach/limbach-logo-white.svg')} alt="Limbach" className="p-logo" />
        <span className="p-div" />
        <img src={asset('brand/salesforce/salesforce-logo-full-color.png')} alt="Salesforce" className="p-logo s" />
        <span className="p-title"><span className="mono">{String(i + 1).padStart(2, '0')} / {String(list.length).padStart(2, '0')}</span> {scene.title}</span>
        <span className="spacer" />
        <select value={trackId} onChange={(e) => { setTrackId(e.target.value); setI(0) }} aria-label="Track" className="p-track">
          {TRACKS.map((t) => <option key={t.id} value={t.id}>Track · {t.name}</option>)}
        </select>
        <button className="btn small" onClick={() => setTable(true)}>Overview <span className="kbd">O</span></button>
        <button className="btn small" onClick={openConsole}>Presenter console <span className="kbd">S</span></button>
        {reelId && <button className="btn small" onClick={() => setReel(true)}>Play the reel <span className="kbd">V</span></button>}
        {presenter && scene.zone && <button className="btn small lime" onClick={() => setLive(true)}>Live in Salesforce <span className="kbd">G</span></button>}
        <button className="btn small" onClick={() => setHelp(true)}>?</button>
        <button className="btn small" onClick={() => nav('/')}>Exit</button>
      </div>

      <div className="p-stage" key={scene.id + trackId}>
        {Demo ? (
          <div className="p-demo">
            <Suspense fallback={<div className="boot"><span className="mono">Loading demo…</span></div>}>
              <Demo autopilot={auto} onNext={next ? () => go(i + 1) : undefined} />
            </Suspense>
          </div>
        ) : (
          <SceneBody scene={scene} onNext={() => go(i + 1)} onDemo={() => { const k = list.findIndex((s) => s.kind === 'demo' && s.zone === scene.zone); if (k >= 0) go(k) }} onReel={() => setReel(true)} />
        )}
      </div>

      <div className="p-rail">
        <button className="btn small icon" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous">←</button>
        <div className="p-dots">
          {list.map((s, k) => (
            <button key={s.id} className={`p-dot ${k === i ? 'on' : ''} ${s.kind === 'demo' ? 'demo' : ''}`} onClick={() => go(k)} title={`${k + 1}. ${s.title}`}>
              <span>{s.short}</span>
            </button>
          ))}
        </div>
        <button className="btn small icon" onClick={() => go(i + 1)} disabled={i === list.length - 1} aria-label="Next">→</button>
        {scene.kind === 'demo' && <button className="btn small" aria-pressed={auto} onClick={() => setAuto(!auto)}>Autopilot</button>}
        <div className="p-prog"><ProgressMeter compact /></div>
      </div>

      {table && (
        <div className="p-table" onClick={() => setTable(false)}>
          <div className="p-table-in" onClick={(e) => e.stopPropagation()}>
            <div className="p-table-h"><span className="eyebrow">Overview · {track.name}</span><button className="btn small" onClick={() => setTable(false)}>Close</button></div>
            <div className="p-grid">
              {list.map((s, k) => {
                const z = s.zone ? zoneById(s.zone) : null
                return (
                  <button key={s.id} className={`p-card ${k === i ? 'on' : ''}`} style={{ ['--acc' as any]: z?.accent || 'var(--bp-line)' }} onClick={() => go(k)}>
                    <span className="mono">{String(k + 1).padStart(2, '0')} · {s.kind === 'demo' ? 'Live demo' : s.kind === 'zone' ? 'Zone' : 'Scene'}</span>
                    <b>{s.title}</b>
                    <span className="muted small">{s.notes[0]}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {reel && reelId && (
        <div className="p-reel" onClick={() => setReel(false)}>
          <div className="p-reel-in" onClick={(e) => e.stopPropagation()}>
            <div className="p-table-h"><span className="eyebrow">{reelById(reelId)?.system} · {reelById(reelId)?.title}</span><button className="btn small" onClick={() => setReel(false)}>Close</button></div>
            <ReelPlayer reelId={reelId} autoPlay />
          </div>
        </div>
      )}

      {help && (
        <div className="p-table" onClick={() => setHelp(false)}>
          <div className="p-help glass" onClick={(e) => e.stopPropagation()}>
            <h3>Presenter keys</h3>
            {[['→ / Space', 'Next scene'], ['G', 'Live in Salesforce (presenter mode)'], ['←', 'Previous scene'], ['1–9, 0', 'Jump to scene'], ['O', 'Overview of every scene'], ['A', 'Demo autopilot on/off'], ['R', 'Reset the demo'], ['T', 'Thermal lens'], ['X', 'X-ray the job site'], ['V', 'Play this system’s reel'], ['S', 'Open the presenter console'], ['L', 'Spotlight'], ['B', 'Blackout'], ['F', 'Full screen'], ['Esc', 'Close or exit']].map(([k, d]) => (
              <div key={k} className="help-row"><span className="kbd">{k}</span><span>{d}</span></div>
            ))}
          </div>
        </div>
      )}
      {live && scene.zone && <LivePanel zone={scene.zone} onClose={() => setLive(false)} />}
      {spot && <div className="p-spot" style={{ background: `radial-gradient(circle 190px at ${mouse.x}px ${mouse.y}px, transparent 0, transparent 180px, rgba(0,0,0,.78) 200px)` }} />}
      {black && <div className="p-black" onClick={() => setBlack(false)} />}
    </div>
  )
}
