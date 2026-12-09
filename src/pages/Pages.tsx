import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { company, floors, leaks, roadmap, site, team, ZONES } from '../content'
import { Badge } from '../ui/Badge'
import { RoadmapBoard, TeamGrid, ThreadList, ToldUsDigest, ValueBoard } from './blocks'
import { leaksFor } from '../three/Hotspots'
import { useStore } from '../store'
import ReelPlayer from '../explore/ReelPlayer'

const ArchMap = lazy(() => import('../explore/ArchMap'))
const mail = (subject: string) => { const t: any = team; return `mailto:${t.contact.to.join(',')}?cc=${t.contact.cc.join(',')}&subject=${encodeURIComponent(subject)}` }

function Thread() {
  const steps: any[] = (site as any).thread
  const [k, setK] = useState(0)
  const [play, setPlay] = useState(true)
  useEffect(() => {
    useStore.getState().setFocus(steps[k].floor)
  }, [k]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!play) return
    const id = setInterval(() => setK((x) => (x + 1) % steps.length), 5200)
    return () => clearInterval(id)
  }, [play, steps.length])
  useEffect(() => () => useStore.getState().setFocus('home'), [])
  return (
    <aside className="panel glass thread-panel">
      <div className="panel-body scroll">
        <div className="eyebrow">The Thread · end to end</div>
        <h1>One inquiry, every team, back to revenue.</h1>
        <p className="muted">Follow Westmere’s chiller-assessment request from the website to revenue. The camera follows it across the job site.</p>
        <div className="thread-ctl">
          <button className="btn small" aria-pressed={play} onClick={() => setPlay(!play)}>{play ? '❚❚ Pause' : '▶ Play'}</button>
          <button className="btn small" onClick={() => { setPlay(false); setK(Math.max(0, k - 1)) }}>←</button>
          <button className="btn small" onClick={() => { setPlay(false); setK((k + 1) % steps.length) }}>→</button>
          <span className="mono muted">{k + 1} / {steps.length}</span>
        </div>
        <ThreadList active={k} onPick={(x) => { setPlay(false); setK(x) }} />
        <div className="thread-reel"><ReelPlayer reelId="r0" compact /></div>
        <p className="muted">That’s the tour. <Link to="/">Pick any part of the site to explore from here.</Link></p>
      </div>
    </aside>
  )
}

function Leadership() {
  const L: any = (site as any).leadership
  return (
    <div className="page paper">
      <div className="page-in">
        <div className="page-h">
          <div><div className="eyebrow">Commissioning report · Westmere</div><h1>Leadership brief</h1></div>
          <button className="btn print-hide" onClick={() => window.print()}>Create PDF</button>
        </div>
        <ValueBoard />
        <section>
          <span className="mono">01</span><h2>The whole picture</h2>
          <p className="lead">{L.intro}</p>
          <div className="key">{ZONES.map((z) => <Link key={z.id} to={`/${z.id}`} style={{ ['--acc' as any]: z.accent }}><span>{z.key}</span><b>{z.place}</b><i>{z.team}</i></Link>)}</div>
        </section>
        <section>
          <span className="mono">02</span><h2>What your teams told us</h2>
          <ToldUsDigest />
        </section>
        <section>
          <span className="mono">03</span><h2>Where it leaks</h2>
          <div className="leakgrid">
            {(leaks as any).items.map((l: any) => (
              <div key={l.id} className="leakcell"><span className="mono">{ZONES.find((z) => z.id === l.floor)?.place}</span><b>{l.title}</b>{l.figure?.value && <span>{l.figure.value} {l.figure.label}</span>}<Badge type={l.figure?.pending ? 'pending' : l.figure?.type} source={l.figure?.source} /></div>
            ))}
          </div>
        </section>
        <section>
          <span className="mono">04</span><h2>Your roadmap</h2>
          <RoadmapBoard />
        </section>
        <section className="ask-box">
          <div className="eyebrow">Our ask</div>
          <h2>{L.ask.text}</h2>
          <a className="btn solid print-hide" href={mail(L.ask.subject)}>{L.ask.cta}</a>
        </section>
        <section><h2>Your commissioning team</h2><TeamGrid /></section>
        <p className="muted small">{(site as any).disclaimer}</p>
      </div>
    </div>
  )
}

function Roadmap() {
  const r: any = roadmap
  return (
    <div className="page">
      <div className="page-in">
        <div className="eyebrow">Roadmap</div>
        <h1>{r.title}</h1>
        <p className="lead">{r.intro}</p>
        <RoadmapBoard />
        {floors.service.cutover && <p className="muted">{floors.service.cutover.title}: {floors.service.cutover.steps.join(' · ')}.</p>}
        <div className="ask-box"><p>{r.cta.text}</p><a className="btn solid" href={mail(r.cta.subject)}>{r.cta.cta}</a></div>
      </div>
    </div>
  )
}

function Team() {
  const t: any = team
  return (
    <div className="page"><div className="page-in"><div className="eyebrow">{t.subheading}</div><h1>{t.heading}</h1><TeamGrid /></div></div>
  )
}

/** The hidden room behind the job trailer: for the CTO. */
function Cto() {
  const f = floors.integration
  const secs: string[] = (site as any).ui.cto.sections
  return (
    <aside className="panel glass cto-panel">
      <div className="panel-body scroll">
        <div className="eyebrow" style={{ color: 'var(--lime)' }}>Hidden room · behind the job trailer</div>
        <h1>This room isn’t on the drawings.</h1>
        <p className="muted">For the CTO: what we found, the architecture, the phased plan with cutover, and AI and trust, in one place.</p>
        <section><h2>{secs[0]}</h2>
          {f.whatYouToldUs.map((w: any) => <div key={w.id} className="card"><b>{w.headline}</b><p>{w.detail}</p></div>)}
          {leaksFor('integration').slice(0, 4).map((l: any, i: number) => <div key={i} className="leakrow"><span className="leak-dot small" />{l.title}</div>)}
        </section>
        <section><h2>{secs[1]}</h2><Suspense fallback={null}><ArchMap floor="integration" /></Suspense></section>
        <section><h2>{secs[2]}</h2><RoadmapBoard />{floors.service.cutover && <ol>{floors.service.cutover.steps.map((s: string) => <li key={s}>{s}</li>)}</ol>}</section>
        <section><h2>{secs[3]}</h2>
          {f.security && <><p className="muted">{f.security.intro}</p><div className="cards">{f.security.points.map((p: any) => <div key={p.title} className="card"><span className="mono" style={{ color: 'var(--sf)' }}>{p.tag}</span><b>{p.title}</b><p>{p.detail}</p></div>)}</div></>}
        </section>
        <p className="muted small">{(company as any).nextEra.text} <Badge type="public" source={(company as any).nextEra.source} /></p>
        <Link to="/integration" className="btn">← Back to the Controls Room</Link>
      </div>
    </aside>
  )
}

export default function Pages() {
  const p = useLocation().pathname.split('/')[1]
  if (p === 'thread') return <Thread />
  if (p === 'leadership') return <Leadership />
  if (p === 'roadmap') return <Roadmap />
  if (p === 'team') return <Team />
  if (p === 'cto') return <Cto />
  return null
}
