import { useNavigate } from 'react-router-dom'
import { site } from '../content'
import { TRACKS } from '../present/scenes'

export default function RolePicker({ onClose }: { onClose: () => void }) {
  const nav = useNavigate()
  const roles = (site as any).roles as any[]
  const trackFor = (id: string) => TRACKS.find((t) => t.roles.includes(id))
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal glass" role="dialog" aria-label="Where do you sit?" onClick={(e) => e.stopPropagation()}>
        <div className="modal-h">
          <div>
            <div className="eyebrow">Where do you sit?</div>
            <h2>Start where your work starts.</h2>
          </div>
          <button className="btn icon" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="role-grid">
          {roles.map((r) => {
            const t = trackFor(r.id)
            return (
              <div key={r.id} className="role">
                <b>{r.label}</b>
                <p>{r.suggestion}</p>
                <div className="role-a">
                  <button className="btn small" onClick={() => { onClose(); nav(r.route[0]) }}>Explore</button>
                  {t && <button className="btn small solid" onClick={() => { onClose(); nav(`/present?track=${t.id}`) }}>Present: {t.name}</button>}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
