import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { TOUR, useTour } from './tour'
import { useStore, type Focus } from '../store'
import { sfx } from '../ui/sound'

export default function TourOverlay() {
  const { on, i, set } = useTour()
  const nav = useNavigate()
  const stop = TOUR[i]
  useEffect(() => {
    if (!on) return
    const s = useStore.getState()
    if (stop.mode) s.setMode(stop.mode)
    if (stop.xray !== undefined) s.setXray(stop.xray)
    if (stop.route !== '/') nav(stop.route)
    else { nav('/'); setTimeout(() => s.setFocus(stop.focus as Focus), 30) }
    sfx.whoosh()
  }, [on, i]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!on) return null
  const end = () => { set({ on: false }); useStore.getState().setXray(false); nav('/') }
  return (
    <div className="tour glass" role="dialog" aria-label="Tour">
      <div className="tour-h"><span className="mono">Tour · {i + 1} of {TOUR.length}</span><button onClick={end} aria-label="End tour">✕</button></div>
      <h3>{stop.title}</h3>
      <p>{stop.body}</p>
      <div className="tour-bar"><i style={{ width: `${((i + 1) / TOUR.length) * 100}%` }} /></div>
      <div className="tour-a">
        <button className="btn small" disabled={i === 0} onClick={() => set({ i: i - 1 })}>← Back</button>
        {i < TOUR.length - 1 ? <button className="btn small solid" onClick={() => set({ i: i + 1 })}>Next →</button> : <button className="btn small solid" onClick={end}>Explore on your own</button>}
      </div>
    </div>
  )
}
