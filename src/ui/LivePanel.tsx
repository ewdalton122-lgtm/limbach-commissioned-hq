import { LIVE, LIVE_RESET } from '../content/live'
import { zoneById, type FloorId } from '../content'

/** Presenter-only: the live demo org links and run-of-show steps for one system. */
export default function LivePanel({ zone, onClose, inline }: { zone: FloorId; onClose?: () => void; inline?: boolean }) {
  const z = zoneById(zone)
  const d = LIVE[zone]
  const body = (
    <div className={`live ${inline ? 'inline' : 'glass'}`} style={{ ['--acc' as any]: z.accent }}>
      <div className="live-h">
        <span className="eyebrow" style={{ color: z.accent }}>Live in Salesforce · {z.system}</span>
        {onClose && <button className="btn icon small" onClick={onClose} aria-label="Close">✕</button>}
      </div>
      <p className="live-intro">{d.intro}</p>
      <ol className="live-list">
        {d.links.map((l) => (
          <li key={l.label}>
            <a href={l.href} target="_blank" rel="noreferrer">{l.label} ↗</a>
            <span>{l.note}</span>
          </li>
        ))}
      </ol>
      <p className="muted small">{LIVE_RESET} Presenter-only: visitors don’t see this panel.</p>
    </div>
  )
  if (inline) return body
  return <div className="live-back" onClick={onClose}><div onClick={(e) => e.stopPropagation()}>{body}</div></div>
}
