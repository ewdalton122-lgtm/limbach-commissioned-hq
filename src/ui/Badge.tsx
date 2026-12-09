import { BADGE_LABEL } from '../content'

export function Badge({ type, source }: { type?: string | null; source?: string }) {
  // illustration status lives in the footer once, not on every figure
  if (!type || type === 'illustrative') return null
  const label = BADGE_LABEL[type] || type
  return (
    <span className="badge" data-type={type} title={source ? `${label}: ${source}` : label}>
      {label}
    </span>
  )
}

/** A figure with its source tag. */
export function Figure({ value, label, type, source, big }: { value?: string | null; label?: string; type?: string; source?: string; big?: boolean }) {
  return (
    <div className={`figure ${big ? 'big' : ''}`}>
      {value && <div className="figure-v">{value}</div>}
      {label && <div className="figure-l">{label}</div>}
      <div className="figure-s">
        <Badge type={type} source={source} />
        {source && <span className="figure-src">{source}</span>}
      </div>
    </div>
  )
}
