import { useState } from 'react'
import { Link } from 'react-router-dom'
import { asset, floors, roadmap, site, team, value, ZONES, zoneById } from '../content'
import { Badge } from '../ui/Badge'

const v: any = value

/** ~$10.3M with lever bars and the adoption slider (Salesforce estimate, pending Limbach review). */
export function ValueBoard({ dark = true }: { dark?: boolean }) {
  const [ad, setAd] = useState<number>(v.adoption.value)
  const max = Math.max(...v.levers.map((l: any) => l.amount))
  const total = v.levers.reduce((a: number, l: any) => a + l.amount, 0) * ad
  const ui: any = (site as any).ui.value
  return (
    <div className={`valueboard ${dark ? 'dark' : ''}`}>
      <div className="vb-left">
        <span className="mono">{ui.title}</span>
        <div className="vb-big">{ad === 1 ? v.headline.value : `~$${total.toFixed(1)}M`}</div>
        <div className="vb-l">{ad === 1 ? v.headline.label : `a year at ${Math.round(ad * 100)}% adoption`}</div>
        <div className="vb-r">{v.reviewLine}</div>
        <Badge type={v.headline.type} source={v.headline.source} />
      </div>
      <div className="vb-right">
        {v.phases.map((p: any) => (
          <div key={p.id} className="vb-phase">
            <div className="vb-ph"><span className="mono">{p.name}</span><b>${(v.levers.filter((l: any) => l.phase === p.id).reduce((a: number, l: any) => a + l.amount, 0) * ad).toFixed(1)}M</b></div>
            {v.levers.filter((l: any) => l.phase === p.id).map((l: any) => (
              <div key={l.id} className="vb-lever" title={`${l.friction} → ${l.action}`}>
                <span>{l.name}</span>
                <span className="vb-bar"><i style={{ width: `${((l.amount * ad) / max) * 100}%` }} /></span>
                <b>${(l.amount * ad).toFixed(1)}M</b>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="vb-adopt">
        <div className="vb-ad-h"><span>{ui.adoption}</span><b>{Math.round(ad * 100)}%</b></div>
        <input type="range" min={v.adoption.range.min} max={v.adoption.range.max} step={v.adoption.range.step} value={ad} onChange={(e) => setAd(parseFloat(e.target.value))} aria-label="Adoption" />
        <div className="vb-marks">
          <span className="mono">{ui.marksLabel}</span>
          {v.adoption.marks.map((m: any) => (
            <button key={m.value} className={`btn small ${ad === m.value ? 'lime' : ''}`} onClick={() => setAd(m.value)}>{m.label} · {Math.round(m.value * 100)}%</button>
          ))}
        </div>
        <p className="muted small">{ui.adoptionNote}</p>
      </div>
    </div>
  )
}

export function RoadmapBoard() {
  const r: any = roadmap
  return (
    <div className="roadmap">
      <div className="rm-phases">
        {r.phases.map((p: any, k: number) => (
          <div key={p.id} className="rm-phase" style={{ ['--acc' as any]: ['#00B0BC', '#00A854', '#D0DC14'][k] }}>
            <span className="mono">Phase {k + 1}</span>
            <b>{p.name}</b>
            <p>{p.purpose}</p>
            <Badge type={p.type} source={r.phaseNamesSource} />
          </div>
        ))}
      </div>
      <div className="rm-principles">
        <span className="mono">Cutover principles</span>
        {r.principles.map((p: any) => <div key={p.text} className="rm-pr"><span>✓</span>{p.text} <Badge type={p.type} source={r.principlesSource} /></div>)}
      </div>
      <p className="muted small">{r.phaseNamesSource}.</p>
    </div>
  )
}

export function ThreadList({ active, onPick }: { active?: number; onPick?: (k: number) => void }) {
  const t: any[] = (site as any).thread
  return (
    <ol className="threadlist">
      {t.map((s, k) => {
        const z = zoneById(s.floor)
        return (
          <li key={s.id} className={active === k ? 'on' : active !== undefined && k < active ? 'past' : ''} style={{ ['--acc' as any]: z.accent }} onClick={() => onPick?.(k)}>
            <span className="tl-k">{z.key}</span>
            <div><span className="mono">{z.place}</span><b>{s.title}</b><p>{s.line}</p></div>
          </li>
        )
      })}
    </ol>
  )
}

export function TeamGrid() {
  const t: any = team
  return (
    <div className="team">
      <div className="team-grid">
        {t.members.map((m: any) => (
          <div key={m.id} className="member">
            <img src={asset(m.photo)} alt={m.name} />
            <div><b>{m.name}</b><span>{m.title}</span><i>{m.role}</i><a href={`mailto:${m.email}`}>{m.email}</a></div>
          </div>
        ))}
      </div>
      <a className="btn solid" href={`mailto:${t.contact.to.join(',')}?cc=${t.contact.cc.join(',')}&subject=${encodeURIComponent('Limbach, Commissioned')}`}>{t.contact.buttonLabel}</a>
    </div>
  )
}

export function ToldUsDigest() {
  return (
    <div className="digest">
      {ZONES.map((z) => (
        <div key={z.id} className="digest-col" style={{ ['--acc' as any]: z.accent }}>
          <Link to={`/${z.id}`} className="mono" style={{ color: z.accent }}>{z.key} · {z.place} · {z.team}</Link>
          {floors[z.id].whatYouToldUs.slice(0, 3).map((w: any) => (
            <div key={w.id} className="digest-i"><b>{w.headline}</b>{w.figure?.value && <span> {w.figure.value} <Badge type={w.figure.type} source={w.figure.source} /></span>}</div>
          ))}
        </div>
      ))}
    </div>
  )
}
