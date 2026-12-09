import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { floors, systems, team, value, ZONES, zoneById, FICTION_LINE, type FloorId } from '../content'
import { useStore, zoneCount, zoneDone } from '../store'
import { Badge } from '../ui/Badge'
import ReelPlayer from './ReelPlayer'
import Calculator from './Calculator'
import { leaksFor } from '../three/Hotspots'
import { useSiteHotkeys } from './Home'
import LivePanel from '../ui/LivePanel'
import { isPresenter } from '../content/live'

const DemoModal = lazy(() => import('../demos/DemoModal'))
const ArchMap = lazy(() => import('./ArchMap'))

const SECTIONS = [
  ['reel', 'The reel'], ['glance', 'At a glance'], ['told', 'What you told us'], ['drivers', 'Value drivers'], ['worth', "What it's worth"],
  ['split', 'Today ↔ Commissioned'], ['arch', 'Architecture'], ['stays', 'What stays'], ['try', 'Try it'], ['why', 'Why one platform'], ['rooms', 'Rooms'], ['ask', 'Our ask'],
] as const

function Split({ id }: { id: FloorId }) {
  const nodes = (systems as any).nodes.filter((n: any) => n.floor === id)
  const [x, setX] = useState(50)
  const mode = useStore((s) => s.mode)
  useEffect(() => { setX(mode === 'commissioned' ? 15 : mode === 'today' ? 85 : 50) }, [mode])
  return (
    <div className="split">
      <div className="split-head">
        <span className="mono" style={{ color: 'var(--hot-2)' }}>Today</span>
        <input type="range" min={0} max={100} value={x} onChange={(e) => setX(+e.target.value)} aria-label="Slide between today and commissioned" />
        <span className="mono" style={{ color: 'var(--green)' }}>Commissioned</span>
      </div>
      <div className="split-body">
        {nodes.map((n: any) => (
          <div key={n.id} className="split-row">
            <div className="split-cell today" style={{ flexBasis: `${x}%`, opacity: x < 12 ? 0.25 : 1 }}>
              <b>{n.label}</b>
              <p>{n.today?.does}</p>
              {n.today?.scale && <span className="split-scale">{n.today.scale}</span>}
            </div>
            <div className="split-cell comm" style={{ flexBasis: `${100 - x}%`, opacity: x > 88 ? 0.25 : 1 }}>
              <span className={`fate ${n.tomorrow?.fate}`}>{n.tomorrow?.fate}</span>
              <p>{n.tomorrow?.becomes}</p>
              {n.tomorrow?.outcome && <p className="muted">{n.tomorrow.outcome}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Worth({ id }: { id: FloorId }) {
  const v: any = value
  const levers = v.levers.filter((l: any) => l.floors.includes(id))
  const drivers = v.drivers.filter((d: any) => d.floors.includes(id))
  const max = Math.max(...v.levers.map((l: any) => l.amount))
  return (
    <div className="worth">
      <div className="worth-head">
        <div><div className="worth-big">{v.headline.value}</div><div className="muted">{v.headline.label} · {v.reviewLine}</div></div>
        <Badge type={v.headline.type} source={v.headline.source} />
      </div>
      <div className="levers">
        {levers.map((l: any) => (
          <div key={l.id} className="lever">
            <div className="lever-t"><b>{l.name}</b><span>{l.figure.value}</span></div>
            <div className="lever-bar"><i style={{ width: `${(l.amount / max) * 100}%` }} /></div>
            <div className="lever-d"><span className="muted">Today:</span> {l.friction} <span className="muted">Commissioned:</span> {l.action} {l.kpi && <em>· {l.kpi}</em>}</div>
          </div>
        ))}
      </div>
      <div className="drivers">
        {drivers.map((d: any) => (
          <details key={d.id} className="driver" open={!!d.calculator && d.id === drivers.find((x: any) => x.calculator)?.id}>
            <summary><span className="mono">What if</span> {d.whatIf}</summary>
            {d.calculator ? <Calculator driver={d} /> : <p className="muted">To be worked out with Limbach.</p>}
            {d.proof && (() => { const p = v.proofs.find((x: any) => x.id === d.proof); return p ? <p className="proof"><Badge type="customerStory" /> <b>{p.customer}.</b> {p.paraphrase}</p> : null })()}
          </details>
        ))}
      </div>
      <ul className="assumptions">{v.assumptions.map((a: string) => <li key={a}>{a}</li>)}</ul>
      <p className="muted small">Source: {v.source}.</p>
    </div>
  )
}

export default function ZonePanel() {
  const { zone } = useParams()
  const nav = useNavigate()
  const checks = useStore((s) => s.checks)
  const intro = useStore((s) => s.intro)
  const [demo, setDemo] = useState(false)
  const body = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState('reel')
  const reduced = useStore((s) => s.reducedMotion)
  // dive: the camera flies into the reel wall; open: the room unfolds as a full page; closing: it folds away
  const [phase, setPhase] = useState<'dive' | 'open' | 'closing'>('dive')
  useEffect(() => {
    setPhase('dive')
    const t = setTimeout(() => setPhase('open'), reduced || intro !== 'done' ? 0 : 1350)
    return () => clearTimeout(t)
  }, [zone, intro, reduced])
  const back = () => { setPhase('closing'); setTimeout(() => nav('/'), reduced ? 0 : 420) }
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if ((k === 'escape' || k === 'h') && !document.querySelector('.demo-modal, .modal-back') && !(e.target as HTMLElement)?.closest('input,textarea,select')) { e.stopImmediatePropagation(); back() }
    }
    window.addEventListener('keydown', on, { capture: true })
    return () => window.removeEventListener('keydown', on, { capture: true })
  }) // eslint-disable-line react-hooks/exhaustive-deps
  useSiteHotkeys()
  useEffect(() => { body.current?.scrollTo({ top: 0 }) ; setActive('reel') }, [zone])
  useEffect(() => {
    const el = body.current
    if (!el) return
    const on = () => {
      const secs = [...el.querySelectorAll('section[data-s]')] as HTMLElement[]
      const cur = secs.filter((s) => s.offsetTop - el.scrollTop < 140).pop()
      if (cur) setActive(cur.dataset.s!)
    }
    el.addEventListener('scroll', on, { passive: true })
    return () => el.removeEventListener('scroll', on)
  }, [zone])
  if (!ZONES.find((z) => z.id === zone)) return <Navigate to="/" replace />
  const id = zone as FloorId
  const z = zoneById(id)
  const f = floors[id]
  const idx = ZONES.findIndex((x) => x.id === id)
  const pass = zoneDone(checks, id)
  const n = zoneCount(checks, id)
  const t: any = team
  const go = (s: string) => body.current?.querySelector(`[data-s="${s}"]`)?.scrollIntoView({ behavior: 'smooth' })
  if (intro !== 'done') return null
  return (
    <>
      <div className={`zroom zroom-${phase}`} style={{ ['--acc' as any]: z.accent }} aria-label={`${z.place}: ${z.team}`} aria-hidden={phase === 'dive'}>
        <div className="room-chrome">
          <button className="btn small" onClick={back}>← Back to the job site</button>
          <div className="room-title"><span className="mono">Zone {z.key}</span>{z.place}</div>
          <nav className="room-toc" role="tablist">
            {SECTIONS.map(([k, l]) => <button key={k} className={active === k ? 'on' : ''} onClick={() => go(k)}>{l}</button>)}
          </nav>
          <div className="panel-zones">
            {ZONES.map((x) => <Link key={x.id} to={`/${x.id}`} className={x.id === id ? 'on' : ''} style={{ ['--acc' as any]: x.accent }} title={x.place}>{x.key}</Link>)}
          </div>
        </div>
        <div className="room-scroll scroll" ref={body}>
         <div className="room-wrap">
          <header className="room-hero">
            <div className="room-hero-text">
              <div className="eyebrow" style={{ color: z.accent }}>Zone {z.key} · {z.where}</div>
              <h1>{z.place}</h1>
              <div className="tri" aria-hidden="true"><i /><i /><i /></div>
              <p className="zone-tag">{f.tagline} <span className="muted">{(f.openingLines || [])[0]}</span></p>
              <div className="zone-status">
                <span className="pill" style={{ background: 'color-mix(in srgb, var(--acc) 18%, transparent)', color: z.accent }}>{z.team}</span>
                <span className="pill" style={{ border: '1px solid var(--glass-line-strong)' }}>Clock · {z.clock}</span>
                {pass ? <span className="pill pass-pill">PASS · {z.checks.length}/{z.checks.length}</span> : <span className="pill" style={{ border: '1px solid var(--glass-line-strong)' }}>Functional test · {n}/{z.checks.length}</span>}
              </div>
              <p className="zone-blurb">{z.blurb}</p>
              <div className="room-jump">
                <button className="btn solid" onClick={() => go('try')}>▶ Try the demo</button>
                <button className="btn" onClick={() => go('worth')}>What it's worth</button>
              </div>
            </div>
            <section data-s="reel" className="room-reel">
              <ReelPlayer key={id} reelId={f.reel} autoPlay={phase === 'open'} />
            </section>
          </header>

          <section data-s="glance">
            <h2>At a glance</h2>
            <div className="glance">
              <div>
                <div className="mono" style={{ color: 'var(--hot-2)' }}>Today</div>
                {f.readings.map((r: any) => (
                  <div key={r.label} className="reading"><span>{r.label}</span><b>{r.value}</b><Badge type={r.type} source={r.source} /></div>
                ))}
              </div>
              <div>
                <div className="mono" style={{ color: 'var(--green)' }}>Commissioned</div>
                {f.commissionedReadings.map((r: any) => (
                  <div key={r.label} className="reading"><span>{r.label}</span><b>{r.value}</b><Badge type={r.type} source={r.source} /></div>
                ))}
              </div>
            </div>
            {leaksFor(id).length > 0 && (
              <div className="leaklist">
                <div className="mono" style={{ color: 'var(--hot-2)' }}>Where work leaks here</div>
                {leaksFor(id).map((l: any, i: number) => (
                  <div key={i} className="leakrow"><span className="leak-dot small" /> <span>{l.title}</span>{l.figure?.value && <b>{l.figure.value}</b>}{l.figure?.type && <Badge type={l.figure.pending ? 'pending' : l.figure.type} source={l.figure.source} />}</div>
                ))}
              </div>
            )}
          </section>

          <section data-s="told">
            <h2>What you told us</h2>
            <p className="muted">What {z.team.split(' ')[0]} told us in discovery, in your words.</p>
            <div className="cards">
              {f.whatYouToldUs.map((w: any) => (
                <div key={w.id} className="card">
                  <b>{w.headline}</b>
                  <p>{w.detail}</p>
                  {w.figure && <div className="card-fig"><b>{w.figure.value}</b> <span className="muted">{w.figure.label}</span> <Badge type={w.figure.type} source={w.figure.source} /></div>}
                  {w.paraphrase && <span className="muted small">Paraphrased</span>}
                </div>
              ))}
            </div>
          </section>

          <section data-s="drivers">
            <h2>Value drivers</h2>
            <div className="goals">{f.goals.map((g: string) => <span key={g} className="goal">{g}</span>)}</div>
            <div className="vd">
              {f.valueDrivers.map((d: any) => (
                <div key={d.id} className="vd-row">
                  <div><span className="mono muted">Goal</span><b>{d.goal}</b> <Badge type={d.goalType} source={d.goalSource} /></div>
                  <div><span className="mono muted">Built with</span><b>{d.product}</b></div>
                </div>
              ))}
            </div>
            <div className="products"><span className="mono muted">Built with</span> {f.products.map((p: string) => <span key={p} className="prod">{p}</span>)}</div>
          </section>

          <section data-s="worth">
            <h2>What it's worth</h2>
            <Worth id={id} />
          </section>

          <section data-s="split">
            <h2>Today ↔ Commissioned</h2>
            <p className="muted">Your {z.team.toLowerCase()} systems today, and the same work on one platform. Drag to compare.</p>
            <Split id={id} />
          </section>

          <section data-s="arch">
            <h2>Architecture</h2>
            <Suspense fallback={<div className="muted">Loading the drawing…</div>}><ArchMap floor={id} /></Suspense>
            {f.security && (
              <div className="security">
                <h3>Security and integrations</h3>
                <p className="muted">{f.security.intro}</p>
                <div className="cards">{f.security.points.map((p: any) => <div key={p.title} className="card"><span className="mono" style={{ color: 'var(--sf)' }}>{p.tag}</span><b>{p.title}</b><p>{p.detail}</p></div>)}</div>
              </div>
            )}
          </section>

          <section data-s="stays">
            <h2>What stays</h2>
            <p className="muted">Not everything gets replaced. These stay as they are.</p>
            <ul className="stays">{f.whatStays.map((s: string) => <li key={s}>{s}</li>)}</ul>
            <p className="vp-stays">{f.viewpointStays}</p>
            {f.cutover && (
              <div className="cutover"><b>{f.cutover.title}</b> <Badge type={f.cutover.type} source={f.cutover.source} /><ol>{f.cutover.steps.map((s: string) => <li key={s}>{s}</li>)}</ol></div>
            )}
          </section>

          <section data-s="try">
            <h2>Try it · {f.tryIt.title}</h2>
            <p className="muted">A clickable mock-up of the real screen, with made-up records. Press Play to watch, or click through it yourself. Every check adds a piece to the new central plant.</p>
            <ol className="try-steps">{f.tryIt.steps.map((s: string) => <li key={s}>{s}</li>)}</ol>
            <div className="try-checks">
              {z.checks.map((c, i) => <span key={c} className={checks[`${id}:${i}`] ? 'on' : ''}>{checks[`${id}:${i}`] ? '✓' : '○'} {c}</span>)}
            </div>
            <button className="btn solid" onClick={() => setDemo(true)}>▶ Open the demo</button>
            {isPresenter() && <div style={{ marginTop: 16 }}><LivePanel zone={id} inline /></div>}
          </section>

          <section data-s="why">
            <h2>Why one platform</h2>
            {f.whyOnePlatform.map((w: string) => <p key={w} className="jab">{w}</p>)}
            {f.trust && <div className="goals">{f.trust.map((t: string) => <span key={t} className="goal">{t}</span>)}</div>}
          </section>

          <section data-s="rooms">
            <h2>Rooms</h2>
            <div className="rooms">
              {f.rooms.map((r: any) => (
                <details key={r.id} className="room">
                  <summary><b>{r.title}</b><span>{r.summary}</span></summary>
                  {r.steps && <ol>{r.steps.map((s: string) => <li key={s}>{s}</li>)}</ol>}
                  {r.funnel && (
                    <div className="funnel">
                      {r.funnel.stages.map((st: string, k: number) => <span key={st} style={{ width: `${100 - k * 18}%` }}>{st}</span>)}
                      {r.funnel.closeRate && <p><b>{r.funnel.closeRate.value}</b> {r.funnel.closeRate.label} <Badge type={r.funnel.closeRate.type} source={r.funnel.closeRate.source} /></p>}
                    </div>
                  )}
                  {r.type && <Badge type={r.type} />}
                </details>
              ))}
            </div>
          </section>

          <section data-s="ask" className="ask">
            {f.handoff && (
              <div className="handoff">
                <p>{f.handoff.line}</p>
                {f.handoff.to && ZONES.find((x) => x.id === f.handoff.to) ? (
                  <button className="btn" onClick={() => nav(`/${f.handoff.to}`)}>Next: {zoneById(f.handoff.to).place} →</button>
                ) : (
                  <button className="btn" onClick={() => nav(idx < ZONES.length - 1 ? `/${ZONES[idx + 1].id}` : '/thread')}>{idx < ZONES.length - 1 ? `Next: ${ZONES[idx + 1].place} →` : 'Follow the thread →'}</button>
                )}
              </div>
            )}
            <div className="ask-box">
              <div className="eyebrow">Our ask</div>
              <h2>{f.ask.text}</h2>
              <a className="btn solid" href={`mailto:${t.contact.to.join(',')}?cc=${t.contact.cc.join(',')}&subject=${encodeURIComponent(f.ask.subject)}`}>{f.ask.cta}</a>
            </div>
            <p className="muted small">{FICTION_LINE} Figures are labeled by source. Future-state designs are proposals for discussion.</p>
          </section>
         </div>
        </div>
      </div>
      {demo && <Suspense fallback={null}><DemoModal zone={id} onClose={() => setDemo(false)} /></Suspense>}
    </>
  )
}
