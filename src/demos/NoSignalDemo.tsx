import { DemoShell, type Step } from './engine'
import { Btn, Card, Field, GlobalHeader, Phone, SlackCard, Std, Toast, Util } from './slds'
import { tryit } from '../content'

const g: any = (tryit as any)['no-signal']

export const NOSIGNAL_STEPS: Step[] = [
  { id: 'assign', title: 'Urgent call covered.', body: 'At 6:42 in the morning, Chiller 2 at Westmere sounds an alarm. Priya Shah sees the best-matched technician: certified, closest, and free.', do: 'Click Assign.', check: 0, clock: '6:42 AM', chip: 'Online' },
  { id: 'notify', title: 'The customer knows who’s coming.', body: 'Jordan Pell gets the arrival window and the technician’s name, like a ride-share app.', do: 'Click Send.', check: 1, clock: '6:44 AM' },
  { id: 'brief', title: 'Briefed on the way.', body: 'Wes Darrow opens the work order. A summary of the alarm and the asset’s last visits is ready before he parks.', do: 'Tap Got it.', check: 2, clock: '6:58 AM', kind: 'tap' },
  { id: 'history', title: g.history.title, body: g.history.body, do: g.history.do, clock: '8:05 AM', chip: 'No signal', chipOnEnter: true, kind: 'tap' },
  { id: 'photo', title: 'Asset documented, offline.', body: 'Wes photographs the nameplate and the bearing housing. Everything saves on the phone.', do: 'Tap Add photo.', check: 4, chip: 'No signal · 3 saved', kind: 'tap' },
  { id: 'reconnect', title: g.reconnect.title, body: g.reconnect.body, do: g.reconnect.do, check: 3, clock: '9:40 AM', chip: 'Synced', kind: 'tap' },
  { id: 'mic', title: g.mic.title, body: g.mic.body, do: g.mic.do, kind: 'tap' },
  { id: 'save', title: g.save.title, body: g.save.body, do: g.save.do, check: 5, kind: 'tap' },
  { id: 'approve', title: g.approve.title, body: g.approve.body, do: g.approve.do, check: 6, chip: 'Approved', kind: 'tap' },
  { id: 'summary', title: g.summary.title, body: g.summary.body, do: g.summary.do, kind: 'tap' },
  { id: 'confirm', title: g.confirm.title, body: g.confirm.body, do: g.confirm.do, kind: 'tap' },
  { id: 'submit', title: g.submit.title, body: g.submit.body, do: g.submit.do, check: 7, chip: 'Labor posted', kind: 'tap' },
]

function Console({ i, act }: { i: number; act: (id: string) => void }) {
  const hours = ['6 AM', '7 AM', '8 AM', '9 AM', '10 AM', '11 AM']
  const res = [
    { n: 'Wes Darrow', r: 'Chiller certified · 3 mi', jobs: i >= 1 ? [{ s: 0.75, w: 2.4, t: 'Westmere · Chiller 2 alarm', urgent: true }] : [{ s: 2.5, w: 1.5, t: 'PM visit · Bayview Clinic' }] },
    { n: 'Technician 2', r: 'Boiler certified · 11 mi', jobs: [{ s: 0.5, w: 2, t: 'Harbor Labs · AHU' }, { s: 3, w: 1.5, t: 'PM visit' }] },
    { n: 'Technician 3', r: 'Controls · 18 mi', jobs: [{ s: 1, w: 3, t: 'Gulf Coast Data Hall' }] },
  ]
  return (
    <div className="s-page">
      <GlobalHeader app="Field Service" tabs={['Home', 'Dispatcher Console', 'Work Orders', 'Service Appointments']} active="Dispatcher Console" />
      <div className="s-body s-console">
        <Card title="Unscheduled" icon="service_appointment">
          {i === 0 ? (
            <div className="appt urgent">
              <b>Chiller 2 alarm · Westmere Regional Medical Center</b>
              <span>Priority: Critical · Central plant · Received 6:42 AM</span>
              <div className="cands">
                <span className="s-eyebrow">Best matches</span>
                <div className="cand best"><span className="s-avatar">WD</span><div><b>Wes Darrow</b><em>Chiller certified · ETA 14 min · free until 10 AM</em></div><Btn small brand t="assign" onClick={() => act('assign')}>Assign</Btn></div>
                <div className="cand"><span className="s-avatar" style={{ background: '#7f8ced' }}>T2</span><div><b>Technician 2</b><em>ETA 32 min</em></div></div>
              </div>
            </div>
          ) : <div className="s-empty">All urgent work is assigned.</div>}
        </Card>
        <Card title="Gantt · Tampa branch · Today" icon="service_resource">
          <div className="gantt">
            <div className="gantt-h"><span />{hours.map((h) => <span key={h}>{h}</span>)}</div>
            {res.map((r) => (
              <div key={r.n} className="gantt-r">
                <div className="gantt-n"><b>{r.n}</b><em>{r.r}</em></div>
                <div className="gantt-t">
                  {r.jobs.map((j: any) => <span key={j.t} className={`gj ${j.urgent ? 'urgent' : ''}`} style={{ left: `${(j.s / 6) * 100}%`, width: `${(j.w / 6) * 100}%` }}>{j.t}</span>)}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
      {i === 1 && (
        <div className="s-side-phone">
          <Card title="Appointment notification" icon="sms">
            <div className="sms">
              <span className="s-eyebrow">SMS to Jordan Pell · Westmere</span>
              <div className="sms-b">Limbach: Wes D. is on the way to Westmere for Chiller 2. Arriving about 7:00 AM. Tap to track your technician.</div>
            </div>
            <div className="chat-a"><Btn brand t="notify" onClick={() => act('notify')} icon="send">Send</Btn></div>
          </Card>
        </div>
      )}
      {i === 1 && <Toast>Wes Darrow assigned · ETA 14 min (illustrative)</Toast>}
    </div>
  )
}

function Mobile({ i, act }: { i: number; act: (id: string) => void }) {
  const offline = i >= 3 && i <= 5
  const saved = i >= 5 ? 3 : i === 4 ? 1 : 0
  return (
    <div className="s-mobile-stage">
      <Phone time={i >= 5 ? '9:40' : i >= 3 ? '8:05' : '6:58'}>
        {offline ? (
          <div className="m-offline"><Util name="routing_offline" size={14} color="#fff" /> No signal · working offline{saved ? ` · ${saved} change${saved > 1 ? 's' : ''} saved` : ''}</div>
        ) : i >= 6 ? <div className="m-online"><Util name="sync" size={13} color="#fff" /> {i === 6 ? '3 changes synced' : 'Online'}</div> : null}
        <div className="m-h"><Std name="work_order" size={22} /> <b>WO-58214 · Chiller 2 alarm</b></div>
        <div className="m-f">
          {i === 2 && (
            <div className="m-card ai">
              <span className="s-eyebrow"><Util name="sparkles" size={11} color="#0176d3" /> Briefing · AI summary, review before use</span>
              <p>Chiller 2 tripped on high condenser pressure at 6:42 AM. Last visit four months ago: condenser tube cleaning. Asset is 22 years old. Bring condenser gaskets.</p>
              <Btn small brand t="brief" onClick={() => act('brief')}>Got it</Btn>
            </div>
          )}
          {i >= 3 && i <= 4 && (
            <>
              <div className="m-tabs"><span className="on">Details</span><span data-t={i === 3 ? 'history' : undefined} onClick={() => act('history')}>Service history</span><span>Checklist</span></div>
              {i === 4 && (
                <div className="m-card">
                  <b>Chiller CH-2 · service history</b>
                  <span>4 mo ago · Condenser tube cleaning · Tampa branch</span>
                  <span>9 mo ago · Annual inspection · Wes Darrow</span>
                  <span>14 mo ago · Refrigerant top-off · Tampa branch</span>
                  <div className="m-photo" data-t="photo" onClick={() => act('photo')}><Util name="photo" size={16} color="#0176d3" /> Add photo</div>
                </div>
              )}
              {i === 3 && <div className="m-card"><b>Asset · Chiller CH-2</b><span>Westmere central plant · installed 22 years ago</span><span>Checklist: 4 of 9 done</span></div>}
            </>
          )}
          {i === 5 && (
            <div className="m-card">
              <b>3 changes saved on this phone</b>
              <span><Util name="photo" size={12} color="#0176d3" /> Nameplate photo</span>
              <span><Util name="photo" size={12} color="#0176d3" /> Bearing housing photo</span>
              <span><Util name="check" size={12} color="#2e844a" /> Checklist: 9 of 9</span>
              <Btn small brand t="reconnect" onClick={() => act('reconnect')} icon="sync">Reconnect</Btn>
            </div>
          )}
          {(i === 6 || i === 7) && (
            <div className="m-card">
              <b>New deficiency</b>
              {i === 6 ? (
                <div className="m-mic" data-t="mic" onClick={() => act('mic')}><Util name="voice_mode" size={18} color="#fff" /> Voice to Record Edit</div>
              ) : (
                <>
                  <div className="m-transcript">“Bearing noise on compressor two. Recommend a bearing replacement, about three hours.”</div>
                  <Field label="Deficiency" value="Compressor 2 bearing noise" />
                  <Field label="Recommended repair" value="Bearing replacement" />
                  <Field label="Estimated labor" value="3.0 hrs" />
                  <Btn small brand t="save" onClick={() => act('save')}>Save</Btn>
                </>
              )}
            </div>
          )}
          {i === 8 && (
            <div className="m-card">
              <b>Quote Q-01177 · Compressor 2 bearing replacement</b>
              <span>Parts, labor and start-up · <b>$8,400</b> (illustrative)</span>
              <span className="m-warn">Over the approval limit: a supervisor must approve.</span>
              <Btn small brand t="approve" onClick={() => act('approve')}>Submit for Approval</Btn>
            </div>
          )}
          {i >= 9 && i <= 10 && (
            <div className="m-card ai">
              <span className="s-mini-ok"><Util name="success" size={12} color="#2e844a" /> Quote approved by Priya Shah</span>
              {i === 9 ? (
                <Btn small brand t="summary" onClick={() => act('summary')} icon="sparkles">Write a post-work summary</Btn>
              ) : (
                <>
                  <span className="s-eyebrow"><Util name="sparkles" size={11} color="#0176d3" /> Post-work summary · draft</span>
                  <p>Reset Chiller 2 after a high condenser pressure trip and cleaned the strainer. Documented the asset with photos. Found bearing noise on compressor 2; quoted and approved a bearing replacement on site.</p>
                  <Btn small brand t="confirm" onClick={() => act('confirm')}>Looks good</Btn>
                </>
              )}
            </div>
          )}
          {i >= 11 && (
            <div className="m-card">
              <b>Timesheet · today</b>
              <span>WO-58214 · Westmere · <b>3.0 h</b> (illustrative)</span>
              <span className="muted">From status timestamps: travel, on site, complete</span>
              {i === 11 ? <Btn small brand t="submit" onClick={() => act('submit')}>Submit</Btn> : <span className="s-mini-ok"><Util name="success" size={12} color="#2e844a" /> Labor posted to Viewpoint ✓</span>}
            </div>
          )}
        </div>
      </Phone>
      {i === 9 && (
        <div className="s-side-phone">
          <SlackCard channel="Approvals">
            <div className="sl-msg"><b>Approved · Q-01177</b><span>Compressor 2 bearing replacement · $8,400 (illustrative)</span><span className="muted">Priya Shah, Service Supervisor, Tampa · approved before the truck leaves</span></div>
          </SlackCard>
        </div>
      )}
      <div className="s-mobile-note"><Util name="salesforce1" size={16} color="#0176d3" /> Field Service mobile app · Wes Darrow, technician</div>
    </div>
  )
}

export default function NoSignalDemo({ autopilot, onNext }: { autopilot?: boolean; onNext?: () => void }) {
  return (
    <DemoShell zone="service" title="No signal" steps={NOSIGNAL_STEPS} autopilot={autopilot} onNext={onNext} startChip="Online"
      pass={{ goal: 'The goal: every hour and every repair captured.', jab: 'Works where the signal doesn’t.', ask: 'Send us one real work order. We’ll run it in Salesforce, live.' }}>
      {({ i, act }) => (i <= 1 ? <Console i={i} act={act} /> : <Mobile i={i} act={act} />)}
    </DemoShell>
  )
}
