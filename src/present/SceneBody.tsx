import { lazy, Suspense, useEffect, useState } from 'react'
import type { Scene } from './scenes'
import { company, floors, site, zoneById, ZONES } from '../content'
import { Badge } from '../ui/Badge'
import { RoadmapBoard, ThreadList, ValueBoard } from '../pages/blocks'
import { leaksFor } from '../three/Hotspots'
import { useStore } from '../store'
import StartupOverlay from '../explore/StartupOverlay'

const ArchMap = lazy(() => import('../explore/ArchMap'))

export default function SceneBody({ scene, onNext, onDemo, onReel }: { scene: Scene; onNext: () => void; onDemo: () => void; onReel: () => void }) {
  const c: any = company
  if (scene.kind === 'cinematic') return (
    <div className="ps-cine">
      <div className="eyebrow">Commissioned · the whole business</div>
      <h1>Your whole business,<br />commissioned.</h1>
      <p className="ps-sub">One customer. Four systems. One platform.</p>
      <p className="ps-body">Limbach commissions critical systems before anyone depends on them. Here, we commission yours. Follow one hospital from its first question to one shared record.</p>
      <div className="ps-a"><button className="btn solid" onClick={onNext}>Begin →</button><button className="btn" onClick={onReel}>Play the overview reel</button></div>
    </div>
  )
  if (scene.kind === 'welcome') return (
    <div className="ps-left">
      <div className="eyebrow">Welcome to Limbach, Commissioned</div>
      <h1>{c.built.text}</h1>
      <p className="ps-body">Limbach commissions the systems that keep buildings running. This site does the same for the systems that keep Limbach running.</p>
      <div className="ps-facts">
        {c.facts.map((f: any) => <div key={f.id}><b>{f.value}</b><span>{f.label}</span><Badge type={f.type} source={f.source} /></div>)}
      </div>
      <p className="ps-quote">“{c.mission.text}” <Badge type="public" source={c.mission.source} /></p>
      <p className="muted">Every number carries a tag that says where it came from. “Limbach, in discovery” means your team told us.</p>
    </div>
  )
  if (scene.kind === 'today') return (
    <div className="ps-left wide">
      <div className="eyebrow" style={{ color: 'var(--hot-2)' }}>Where work leaks · thermal</div>
      <h1>Today, every team runs its own way.</h1>
      <div className="ps-leaks">
        {ZONES.map((z) => (
          <div key={z.id} className="ps-leak" style={{ ['--acc' as any]: z.accent }}>
            <span className="mono">{z.key} · {z.place}</span>
            {leaksFor(z.id).slice(0, 3).map((l: any, i: number) => <div key={i} className="leakrow"><span className="leak-dot small" /><span>{l.title}</span>{l.figure?.value && <b>{l.figure.value}</b>}</div>)}
          </div>
        ))}
      </div>
      <p className="muted">Press <span className="kbd">T</span> for the thermal lens and point it anywhere on the site.</p>
    </div>
  )
  if (scene.kind === 'zone' && scene.zone) return <ZoneScene id={scene.zone} onDemo={onDemo} onReel={onReel} />
  if (scene.kind === 'arch') return (
    <div className="ps-panel glass"><div className="eyebrow">Architecture</div><h2>Every system, two risers, one foundation.</h2><Suspense fallback={null}><ArchMap /></Suspense></div>
  )
  if (scene.kind === 'thread') return <ThreadScene />
  if (scene.kind === 'worth') return (
    <div className="ps-panel glass wide"><div className="eyebrow">What it’s worth</div><h2>A first estimate, built from your numbers.</h2><ValueBoard /><ul className="assumptions">{(site as any) && ['Built from Limbach’s own estimates and Salesforce benchmarks.', 'Every figure here is a first estimate for Limbach to correct.'].map((a) => <li key={a}>{a}</li>)}</ul></div>
  )
  if (scene.kind === 'roadmap') return (
    <div className="ps-panel glass wide"><div className="eyebrow">Roadmap</div><h2>Your roadmap, in your words.</h2><RoadmapBoard /></div>
  )
  if (scene.kind === 'finale') return <Finale />
  return null
}

function ZoneScene({ id, onDemo, onReel }: { id: any; onDemo: () => void; onReel: () => void }) {
  const z = zoneById(id)
  const f = floors[id as keyof typeof floors]
  return (
    <div className="ps-left" style={{ ['--acc' as any]: z.accent }}>
      <div className="eyebrow" style={{ color: z.accent }}>Zone {z.key} · {z.where} · {z.system}</div>
      <h1>{z.place}</h1>
      <p className="ps-sub">{f.tagline}</p>
      <div className="ps-readings">
        {f.readings.map((r: any) => <div key={r.label}><b>{r.value}</b><span>{r.label}</span><Badge type={r.type} source={r.source} /></div>)}
      </div>
      <div className="ps-told">
        {f.whatYouToldUs.slice(0, 3).map((w: any) => <div key={w.id}><b>{w.headline}</b><p>{w.detail}</p></div>)}
      </div>
      <p className="jab">{f.whyOnePlatform[0]}</p>
      <div className="ps-a">
        <button className="btn solid" onClick={onDemo}>▶ Live demo</button>
        <button className="btn" onClick={onReel}>Play the reel <span className="kbd">V</span></button>
      </div>
    </div>
  )
}

function ThreadScene() {
  const steps: any[] = (site as any).thread
  const [k, setK] = useState(0)
  useEffect(() => { useStore.getState().setFocus(steps[k].floor) }, [k]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const id = setInterval(() => setK((x) => (x + 1) % steps.length), 4800); return () => clearInterval(id) }, [steps.length])
  return (
    <div className="ps-left">
      <div className="eyebrow">The Thread</div>
      <h1>One inquiry, every team, back to revenue.</h1>
      <ThreadList active={k} onPick={setK} />
    </div>
  )
}

function Finale() {
  return (
    <div className="ps-cine finale">
      <div className="eyebrow">Commissioned · Systems 01–04</div>
      <h1>The plant starts up.</h1>
      <p className="ps-sub">Separate brands. One platform.</p>
      <StartupOverlay force />
    </div>
  )
}
