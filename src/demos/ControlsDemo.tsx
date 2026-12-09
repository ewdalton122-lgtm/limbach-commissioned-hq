import { useEffect, useState } from 'react'
import { DemoShell, type Step } from './engine'
import { Btn, Card, GlobalHeader, Path, RecordHeader, Std, Toast, Util } from './slds'
import { asset, tryit } from '../content'
import { AgentCard, CountUp, Skeleton, Spinner, Stagger, Stream, Thinking, TimedProgress, useAfter } from './agentic'

const g: any = (tryit as any)['acquisition-onboarded']

export const CONTROLS_STEPS: Step[] = [
  { id: 'sso', title: 'One login for every team.', body: 'Every team signs in the same way, through single sign-on with the identity provider IT already runs.', do: 'Click Continue with SSO.', check: 1, clock: '7:30 AM', chip: 'Synced by hand', work: { label: 'Redirecting to your identity provider · verifying MFA…', ms: 1700 } },
  { id: 'launcher', title: 'Every system, connected.', body: 'One App Launcher for sales, service, field service, marketing and data. Integrations run through MuleSoft, with Viewpoint at the center.', do: 'Click Integrations.', check: 0, chip: 'Viewpoint · Linked', work: { label: 'Opening Integrations…', ms: 700 } },
  { id: 'alert', title: 'When one slips, IT knows.', body: 'One integration missed its last runs. IT gets the alert before anyone in the field notices.', do: 'Click the alert.', chip: '1 alert' },
  { id: 'recover', title: 'Fix it once, for everyone.', body: 'Replay the failed runs. The queue drains, and the board goes green.', do: 'Click Replay failed runs.', check: 2, chip: 'Recovered' },
  { id: 'account', title: 'One record for the whole job.', body: 'Westmere’s account shows Viewpoint work orders and every system’s history on one record. Viewpoint stays at the center. Agentforce summarizes what changed this week.', do: 'Click Viewpoint work orders.', check: 3, settle: true },
  { id: 'file', title: g.file.title, body: g.file.body, do: 'Click the upload box to drop in the file.', work: { label: 'Uploading kestrel_ridge_customers.csv…', ms: 1500 } },
  { id: 'choose', title: g.choose.title, body: g.choose.body, do: g.choose.do, work: { label: 'Reading 214 rows and suggesting a mapping…', ms: 1100 } },
  { id: 'brand', title: g.brand.title, body: g.brand.body, do: 'Click Account: Brand to place it in the empty slot.', settle: true },
  { id: 'start', title: g.start.title, body: g.start.body, do: g.start.do, check: 4, work: { label: 'Importing 214 accounts with their brand…', ms: 2200 } },
  { id: 'won', title: g.won.title, body: `${g.opportunity.body} ${g.won.body}`, do: g.won.do },
  { id: 'health', title: g.health.title, body: g.health.body, do: g.health.do, chip: 'Health 72 → 91', work: { label: 'Re-scanning 120 security settings…', ms: 1600 } },
  { id: 'export', title: g.export.title, body: g.export.body, do: g.export.do, check: 5 },
  { id: 'gmail', title: 'Works where you work.', body: 'Limbach works in Google Workspace. Salesforce sits in the Gmail side panel, so Jordan’s email lands on the right record, and Agentforce drafts the reply.', do: 'Click Log email.', check: 6, chip: 'All systems: online', settle: true, work: { label: 'Logging the email to Westmere…', ms: 1000 } },
]

const INTEG = [
  { n: 'Viewpoint Vista', d: 'Jobs, work orders, labor · via Trimble App Xchange connector', vp: true },
  { n: 'Photos & inspections', d: 'Field photos and forms → Field Service' },
  { n: 'Payroll & time', d: 'Time entries → Viewpoint labor' },
  { n: 'Project leads', d: 'Bid boards and postings → Sales Cloud' },
  { n: 'BI & analytics', d: 'Reporting feed from Data 360' },
]

function Board({ i, act }: { i: number; act: (id: string) => void }) {
  const alert = i === 2 || i === 3
  return (
    <div className="s-page">
      <GlobalHeader app="Integrations" tabs={['Home', 'Integrations', 'Alerts', 'Setup']} active="Integrations" />
      <div className="s-body">
        <div className="s-list-h"><Std name="flow" size={28} /><div><span className="s-eyebrow">MuleSoft · Anypoint monitoring</span><h3>Limbach integrations</h3></div><span className="s-fine" style={{ marginLeft: 'auto' }}>Shown as status</span></div>
        <div className="integ">
          {INTEG.map((x, k) => {
            const bad = alert && k === 1
            return (
              <div key={x.n} className={`integ-r ${bad ? 'bad' : ''} ${x.vp ? 'vp' : ''}`} data-t={bad && i === 2 ? 'alert' : undefined} onClick={() => bad && act('alert')}>
                <span className={`light ${bad ? 'red' : 'green'}`} />
                <div><b>{x.n}</b><span>{x.d}</span></div>
                <em>{bad ? (i === 3 ? '3 failed runs · retrying' : '3 failed runs') : x.vp ? 'Linked · two-way' : 'Healthy'}</em>
              </div>
            )
          })}
        </div>
        {i === 3 && <Replay act={act} />}
      </div>
      {i === 2 && <Toast kind="warning">Alert: Photos & inspections missed its last 3 runs. IT on-call notified.</Toast>}
    </div>
  )
}

function Replay({ act }: { act: (id: string) => void }) {
  const [run, setRun] = useState(false)
  return (
    <Card title="Photos & inspections → Field Service" icon="flow">
      {!run ? (
        <>
          <p>Last 3 runs failed: source timeout. 41 records queued.</p>
          <Btn brand t="recover" onClick={() => setRun(true)} icon="refresh">Replay failed runs</Btn>
        </>
      ) : (
        <>
          <p>Queue: <b><CountUp from={41} to={0} ms={2200} /></b> records left</p>
          <TimedProgress ms={2400} tone="green" labels={['Replaying run 1 of 3…', 'Replaying run 2 of 3…', 'Replaying run 3 of 3…', 'All 41 records delivered']} onDone={() => setTimeout(() => act('recover'), 700)} />
        </>
      )}
    </Card>
  )
}

function Pulse({ settle }: { settle: () => void }) {
  const [thought, setThought] = useState(false)
  const [said, setSaid] = useState(false)
  return (
    <AgentCard title="Account Pulse" working={!said}>
      {!thought ? (
        <Thinking stepMs={640} steps={[{ label: 'Viewpoint work orders', detail: '3 open · 1 approved this week' }, { label: 'Quotes and opportunities', detail: 'Q-00482 approved, project in flight' }, { label: 'Field visits', detail: 'Chiller 2 alarm closed same morning' }, { label: 'Customer sentiment', detail: 'Jordan’s emails and the last survey' }]} used="Viewpoint via MuleSoft, Sales, Field Service, email" onDone={() => setThought(true)} />
      ) : (
        <div className="pulse">
          <div className="pulse-g"><span>Sentiment</span><b>Positive</b><div className="pulse-bar"><i /></div></div>
          <p><Stream text="This week at Westmere: the Chiller 2 alarm was fixed the same morning and a bearing replacement was approved on site. The rooftop unit quote closed and Viewpoint job 24-1187 is scheduled. Jordan thanked the team; send the bearing schedule today." onDone={() => { setSaid(true); settle() }} /></p>
        </div>
      )}
    </AgentCard>
  )
}

function Account({ act, settle }: { i: number; act: (id: string) => void; settle: () => void }) {
  const [vp, setVp] = useState(false)
  const loaded = useAfter(900, vp)
  const open = () => { if (vp) return; setVp(true); setTimeout(() => act('account'), 3200) }
  return (
    <div className="s-page">
      <GlobalHeader app="Service" tabs={['Home', 'Accounts', 'Cases', 'Work Orders', 'Reports']} active="Accounts" />
      <div className="s-body">
        <RecordHeader icon="account" object="Account" title="Westmere Regional Medical Center" fields={[['Brand', 'Limbach'], ['Branch', 'Tampa'], ['AR balance (Viewpoint)', '$126,400'], ['Open work orders', '3']]} />
        <div className="s-tabs-row"><span className={!vp ? 'on' : ''}>Related</span><span className={vp ? 'on' : ''} data-t={!vp ? 'account' : undefined} onClick={open}>Viewpoint work orders</span><span>Assets</span><span>Activity</span></div>
        {!vp && <Pulse settle={settle} />}
        {vp ? (
          <Card title="Viewpoint work orders (3)" icon="work_order">
            {!loaded ? <Skeleton rows={4} h={14} /> : <table className="s-table slide">
              <thead><tr><th>Work order</th><th>Description</th><th>Status</th><th>Source</th></tr></thead>
              <tbody>
                <tr><td>24-1187</td><td>Rooftop unit replacement</td><td>Scheduled</td><td>Viewpoint</td></tr>
                <tr><td>24-1203</td><td>Chiller 2 · compressor bearing</td><td>Approved</td><td>Viewpoint</td></tr>
                <tr><td>24-0954</td><td>Central plant chiller replacement</td><td>In progress</td><td>Viewpoint</td></tr>
              </tbody>
            </table>}
            <p className="s-fine">Viewpoint data on the account, read through the connector. Viewpoint stays the system of record.</p>
          </Card>
        ) : (
          <div className="s-grid2">
            <Card title="Opportunities (2)" icon="opportunity"><span>Central Plant Chiller Replacement · Closed Won</span><br /><span>Rooftop unit replacement · Closed Won</span></Card>
            <Card title="Field visits (4)" icon="service_appointment"><span>Chiller 2 alarm · Completed · Wes Darrow</span></Card>
          </div>
        )}
      </div>
    </div>
  )
}

function MapRows({ mapped, settle }: { mapped: boolean; settle: () => void }) {
  const rows: [string, string | null, number][] = [['Company', 'Account: Account Name', 99], ['Main phone', 'Account: Phone', 98], ['Site address', 'Account: Billing Address', 96], ['Contact', 'Contact: Full Name', 97], ['Brand', mapped ? 'Account: Brand' : null, 0]]
  const done = useAfter(1500)
  useEffect(() => { if (done && !mapped) settle() }, [done, mapped, settle])
  return (
    <Stagger gap={260}>
      {rows.map(([a, b, c]) => (
        <div key={a} className="map-r"><span>{a}</span><Util name="arrow_right" size={12} color="#747474" />{b ? <b className={a === 'Brand' ? 'new' : ''}>{b}</b> : <em>Unmapped</em>}{c ? <span className="a-chip">{c}% match</span> : null}</div>
      ))}
    </Stagger>
  )
}

function Import({ i, act, settle }: { i: number; act: (id: string) => void; settle: () => void }) {
  const fileIn = i >= 6
  const mapped = i >= 8
  return (
    <div className="s-page">
      <GlobalHeader app="Setup" tabs={['Home', 'Data Import Wizard']} active="Data Import Wizard" />
      <div className="s-body">
        <Card title="Data Import Wizard · Kestrel Ridge Mechanical" icon="form">
          <div className="wiz-steps"><span className="on">1 · Choose data</span><span className={i >= 7 ? 'on' : ''}>2 · Edit mapping</span><span className={i >= 9 ? 'on' : ''}>3 · Start import</span></div>
          {i <= 6 && (
            <div className="wiz">
              <div className="wiz-col"><b>What kind of data?</b><span className="on">Accounts and Contacts</span><span>Leads</span><span>Custom objects</span></div>
              <div className="wiz-col"><b>Where is your data?</b><span className="on">CSV</span><span>Outlook CSV</span></div>
              <div className={`drop ${fileIn ? 'in' : ''}`} data-t={i === 5 ? 'file' : undefined} onClick={() => act('file')}>
                {fileIn ? <><Util name="attach" size={14} color="#2e844a" /> kestrel_ridge_customers.csv · 214 rows</> : <><Util name="download" size={16} color="#0176d3" /> Drop the CSV here</>}
              </div>
              {i === 6 && <Btn brand t="choose" onClick={() => act('choose')}>Next</Btn>}
            </div>
          )}
          {i >= 7 && i <= 8 && (
            <div className="map">
              <MapRows mapped={mapped} settle={settle} />
              {!mapped && <div className="map-chip" data-t="brand" onClick={() => act('brand')}>Account: Brand</div>}
              {mapped && <Btn brand t="start" onClick={() => act('start')}>Next</Btn>}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}

function Kestrel({ act }: { i: number; act: (id: string) => void }) {
  const [won, setWon] = useState(false)
  const close = () => { if (won) return; setWon(true); setTimeout(() => act('won'), 2400) }
  const i = won ? 10 : 9
  return (
    <div className="s-page">
      <GlobalHeader app="Sales" tabs={['Home', 'Accounts', 'Opportunities', 'Reports']} active="Opportunities" />
      <div className="s-body">
        <div className="s-banner"><Util name="success" size={14} color="#2e844a" /> Import complete: <CountUp to={214} ms={1200} /> accounts with their brand. Kestrel Ridge Mechanical, a Limbach company.</div>
        <RecordHeader icon="opportunity" object="Opportunity" title="Cypress Point Labs · Rooftop unit replacement" fields={[['Account', 'Cypress Point Labs'], ['Brand', 'Kestrel Ridge Mechanical'], ['Owner', 'Avery Castellano'], ['Stage', i >= 10 ? 'Closed Won' : 'Negotiation']]} />
        <div className="s-card s-path-card">
          <Path stages={['Qualification', 'Proposal', 'Negotiation', 'Closed']} current={i >= 10 ? 4 : 2} won={i >= 10} />
          {i === 9 ? <Btn brand t="won" onClick={close}>Closed Won</Btn> : <span className="s-won"><Util name="success" size={16} color="#2e844a" /> Closed Won</span>}
        </div>
        {i >= 10 && <Card title="Integration status" icon="flow"><KestrelSync /></Card>}
      </div>
    </div>
  )
}

function KestrelSync() {
  const ok = useAfter(1300)
  return ok ? <div className="s-int slide"><Util name="success" size={16} color="#2e844a" /> <b>Project created in Viewpoint ✓</b><span>Status change via the Viewpoint connector</span></div>
    : <div className="s-int"><Spinner size={16} /> <b>Sending to Viewpoint via MuleSoft…</b></div>
}

function Security({ i: step, act }: { i: number; act: (id: string) => void }) {
  const [blocked, setBlocked] = useState(false)
  const i = blocked ? 12 : step
  const score = i >= 11 ? 91 : 72
  const exp = () => { if (blocked) return; setBlocked(true); setTimeout(() => act('export'), 2600) }
  return (
    <div className="s-page">
      <GlobalHeader app="Security Center" tabs={['Home', 'Health Check', 'Policies', 'Reports']} active="Health Check" />
      <div className="s-body">
        <div className="s-grid2">
          <Card title="Security health score" icon="insights" actions={i === 10 ? <Btn t="health" onClick={() => act('health')} icon="refresh">Update Data</Btn> : undefined}>
            <div className="gauge" style={{ ['--v' as any]: score }}><b>{i === 11 ? <CountUp from={72} to={91} ms={1600} /> : score}</b><span>/ 100</span></div>
            {i >= 11 && <Stagger className="hc-list" gap={200}>{['MFA required for every login', 'Session timeout 2 hours', 'Password policy: strong', 'Login IP ranges set'].map((x) => <span key={x}><Util name="check" size={11} color="#2e844a" /> {x}</span>)}</Stagger>}
            <p className="s-fine">Scored against the Salesforce baseline standard, for every team at once.</p>
          </Card>
          <Card title="Report · All work orders, all brands" icon="report" actions={i === 11 ? <Btn t="export" onClick={exp} icon="download">Export</Btn> : undefined}>
            <p>12,400 rows</p>
            {i >= 12 && <div className="blocked"><Util name="lock" size={14} color="#ba0517" /> Export blocked by policy: report exports over 10,000 rows. IT has been notified.</div>}
            <p className="s-fine">Export blocking requires Salesforce Shield or Event Monitoring.</p>
          </Card>
        </div>
      </div>
      {i === 12 && <Toast kind="warning">Transaction Security policy blocked an export of 12,400 rows.</Toast>}
    </div>
  )
}

function Gmail({ act, settle }: { act: (id: string) => void; settle: () => void }) {
  const loaded = useAfter(1000)
  const [said, setSaid] = useState(false)
  return (
    <div className="s-page gmail">
      <div className="gm-h"><b>Gmail</b><div className="gm-search">Search mail</div><span className="s-avatar">AC</span></div>
      <div className="gm-b">
        <div className="gm-list"><span className="on"><b>Jordan Pell</b> Re: Chiller 2 visit this morning</span><span>Shared services · Viewpoint job 24-1187 set up</span><span>Renee Whitfield · Q-00482 approved</span></div>
        <div className="gm-mail"><b>Re: Chiller 2 visit this morning</b><span className="muted">Jordan Pell · Westmere Regional Medical Center</span><p>Thanks for the quick response today. Please send the bearing replacement schedule when you have it.</p></div>
        <div className="gm-side">
          <div className="gm-side-h"><img src={asset('brand/salesforce/salesforce-logo-full-color.png')} alt="Salesforce" /> Salesforce</div>
          {!loaded ? <Skeleton rows={4} /> : (
            <Stagger gap={160}>
              <div className="gm-rec"><Std name="contact" size={22} /><div><b>Jordan Pell</b><span>Westmere Regional Medical Center</span></div></div>
              <div className="gm-rec"><Std name="work_order" size={22} /><div><b>WO 24-1203</b><span>Chiller 2 · compressor bearing</span></div></div>
              <AgentCard title="Draft reply" working={!said} footer={false}>
                <Stream delay={500} cps={46} text="Hi Jordan, the bearing replacement on compressor 2 is scheduled for Thursday at 7 AM with Wes Darrow, about three hours on site. We’ll confirm the day before. Thanks, Avery" onDone={() => { setSaid(true); settle() }} />
              </AgentCard>
              {said && <Btn brand t="gmail" onClick={() => act('gmail')}>Log email</Btn>}
            </Stagger>
          )}
        </div>
      </div>
    </div>
  )
}

export default function ControlsDemo({ autopilot, onNext }: { autopilot?: boolean; onNext?: () => void }) {
  return (
    <DemoShell zone="integration" title="Keep it running" steps={CONTROLS_STEPS} autopilot={autopilot} onNext={onNext} startChip="Synced by hand" screenOf={(i) => (i === 0 ? 'sso' : i === 1 ? 'launcher' : i <= 3 ? 'board' : i === 4 ? 'account' : i <= 8 ? 'import' : i === 9 ? 'kestrel' : i <= 11 ? 'security' : 'gmail')}
      pass={{ goal: 'The goal: one system of record.', jab: 'Custom code is a change order that never closes.', ask: 'Pick one system. We’ll commission it with you, live.' }}>
      {({ i, act, settle }) => {
        if (i === 0) return (
          <div className="s-page sso">
            <div className="sso-card">
              <img src={asset('brand/limbach/limbach-logo-black.svg')} alt="Limbach" />
              <h3>Sign in to Limbach</h3>
              <p>Use your company account. Multi-factor authentication protects every login.</p>
              <Btn brand t="sso" onClick={() => act('sso')} icon="lock">Continue with SSO</Btn>
            </div>
          </div>
        )
        if (i === 1) return (
          <div className="s-page">
            <GlobalHeader app="Home" tabs={['Home']} active="Home" />
            <div className="s-body">
              <Card title="App Launcher" icon="home">
                <Stagger className="apps" gap={70}>
                  {[['Sales', 'opportunity'], ['Service', 'work_queue'], ['Field Service', 'service_resource'], ['Revenue Cloud', 'quotes'], ['Marketing', 'campaign'], ['Data 360', 'segments'], ['Integrations', 'flow'], ['Security Center', 'insights']].map(([n, ic]) => (
                    <button key={n} className="s-app-tile" data-t={n === 'Integrations' ? 'launcher' : undefined} onClick={() => n === 'Integrations' && act('launcher')}><Std name={ic} size={34} /><span>{n}</span></button>
                  ))}
                </Stagger>
              </Card>
            </div>
          </div>
        )
        if (i <= 3) return <Board i={i} act={act} />
        if (i === 4) return <Account i={i} act={act} settle={settle} />
        if (i <= 8) return <Import i={i} act={act} settle={settle} />
        if (i === 9) return <Kestrel i={i} act={act} />
        if (i <= 11) return <Security i={i} act={act} />
        return <Gmail act={act} settle={settle} />
      }}
    </DemoShell>
  )
}
