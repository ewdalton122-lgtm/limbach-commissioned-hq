import { useEffect, useMemo, useRef, useState } from 'react'
import { SCENES, TRACKS } from './scenes'
import { CHANNEL } from './Present'
import LivePanel from '../ui/LivePanel'

/** Second-screen console: notes, timer, next scene, jump list. Synced with the stage over BroadcastChannel. */
export default function PresenterConsole() {
  const [state, setState] = useState<{ i: number; trackId: string } | null>(null)
  const [start] = useState(Date.now())
  const [now, setNow] = useState(Date.now())
  const chan = useRef<BroadcastChannel | null>(null)
  useEffect(() => {
    const c = new BroadcastChannel(CHANNEL)
    chan.current = c
    c.onmessage = (e) => { if (e.data.type === 'state') setState({ i: e.data.i, trackId: e.data.trackId }) }
    c.postMessage({ type: 'hello' })
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => { c.close(); clearInterval(t) }
  }, [])
  const track = TRACKS.find((t) => t.id === state?.trackId) || TRACKS[0]
  const list = useMemo(() => track.scenes.map((id) => SCENES.find((s) => s.id === id)!), [track])
  const i = state?.i ?? 0
  const cur = list[i]
  const nxt = list[i + 1]
  const send = (m: any) => chan.current?.postMessage(m)
  const el = Math.floor((now - start) / 1000)
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') send({ type: 'goto', i: i + 1 })
      if (e.key === 'ArrowLeft') send({ type: 'goto', i: i - 1 })
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [i])
  return (
    <div className="console">
      <header className="console-h">
        <span className="eyebrow">Presenter console · Limbach, Commissioned</span>
        <span className="console-timer mono">{String(Math.floor(el / 60)).padStart(2, '0')}:{String(el % 60).padStart(2, '0')}</span>
        <select value={track.id} onChange={(e) => send({ type: 'track', trackId: e.target.value })}>
          {TRACKS.map((t) => <option key={t.id} value={t.id}>Track · {t.name}</option>)}
        </select>
      </header>
      {!state && <p className="muted" style={{ padding: 24 }}>Waiting for the stage. Open Present in the other window.</p>}
      {cur && (
        <div className="console-main">
          <section className="console-cur">
            <div className="mono muted">Now · {i + 1} of {list.length}</div>
            <h1>{cur.title}</h1>
            <ul>{cur.notes.map((n) => <li key={n}>{n}</li>)}</ul>
            {cur.handoff && (
              <div className="console-hand">
                {cur.handoff.map((h) => <div key={h.to}><span className="mono">Hand to</span><b>{h.to}</b><p>{h.talk}</p></div>)}
              </div>
            )}
            <div className="console-a">
              <button className="btn" onClick={() => send({ type: 'goto', i: i - 1 })}>← Back</button>
              <button className="btn solid" onClick={() => send({ type: 'goto', i: i + 1 })}>Next →</button>
            </div>
            {cur.zone && <LivePanel zone={cur.zone} inline />}
          </section>
          <section className="console-next">
            <div className="mono muted">Up next</div>
            <h2>{nxt ? nxt.title : 'End of track'}</h2>
            {nxt && <p className="muted">{nxt.notes[0]}</p>}
            {nxt?.handoff && <p className="muted small">Co-presenter next: {nxt.handoff.map((h) => h.to).join(' · ')}</p>}
            <div className="console-list">
              {list.map((s, k) => (
                <button key={s.id} className={k === i ? 'on' : ''} onClick={() => send({ type: 'goto', i: k })}>
                  <span className="mono">{String(k + 1).padStart(2, '0')}</span> {s.title}
                </button>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
