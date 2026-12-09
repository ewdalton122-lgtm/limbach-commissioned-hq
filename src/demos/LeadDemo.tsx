import { useEffect, useState } from 'react'
import { DemoShell, type Step } from './engine'
import { Btn, Card, Field, GlobalHeader, Path, RecordHeader, Std, Toast, Util } from './slds'
import { AgentCard, CountUp, Factor, Skeleton, Stagger, Stream, Thinking, TypeIn, useAfter, usePhase } from './agentic'
import { asset, tryit } from '../content'

const g: any = (tryit as any)['accept-lead']

export const LEAD_STEPS: Step[] = [
  { id: 'web-submit', title: 'An inquiry walks in.', body: 'A hospital facilities director asks for a chiller assessment on the website. Almost every Limbach lead starts here.', do: 'Click Submit.', check: 0, clock: 'Week 1', chip: 'Website inquiry', settle: true, work: { label: 'Submitting your request…', ms: 1300 } },
  { id: 'day-open', title: 'Avery’s day is already built.', body: 'Avery Castellano opens Salesforce. Agentforce has read the overnight inquiries, ranked them by fit and urgency, and put Westmere at the top. Nobody had to ask.', do: 'Click the Westmere inquiry.', settle: true },
  { id: 'score', title: g.score.title, body: g.score.body, do: 'Click Explain on the Fit score.', check: 1 },
  { id: 'route', title: 'The score shows its work.', body: 'Agentforce explains the A: who Jordan is, how old the chillers are, how close the Tampa branch is and what similar projects closed. It also recommends the next step.', do: 'Click Route to best owner.', settle: true },
  { id: 'accept', title: g.accept.title, body: `${g.accept.body} Agentforce picked Avery for territory, healthcare experience and open capacity.`, do: g.accept.do, check: 2, chip: 'Routed to Tampa', settle: true, work: { label: 'Assigning to Avery Castellano…', ms: 1100 } },
  { id: 'campaigns', title: g.campaigns.title, body: g.campaigns.body, do: g.campaigns.do },
  { id: 'generate', title: g.generate.title, body: g.generate.body, do: g.generate.do, settle: true },
  { id: 'activate', title: g.activate.title, body: g.activate.body, do: g.activate.do, check: 3, chip: 'Campaign live', settle: true, work: { label: 'Scheduling sends across email and SMS…', ms: 1700 } },
  { id: 'brands', title: 'Separate brands. One platform.', body: 'Each brand sends from its own verified domain, with a sender score anyone can read. Verified domain, not a guaranteed inbox.', do: 'Click Check sender health.', check: 4, settle: true, work: { label: 'Checking limbachinc.com and harperlimbach.com…', ms: 1500 } },
  { id: 'convert', title: g.convert.title, body: g.convert.body, do: g.convert.do, clock: 'Weeks later', chip: 'Email click', settle: true, work: { label: 'Converting · matching account, contact and opportunity…', ms: 1900 } },
  { id: 'won', title: g.won.title, body: g.won.body, do: g.won.do, work: { label: 'Saving…', ms: 900 } },
  { id: 'report', title: g.report.title, body: g.report.body, do: g.report.do, check: 5, chip: 'Revenue credited' },
]

const CAMPAIGN = 'Q1 Chiller Replacement — Healthcare'
const SCREEN = (i: number) => (i === 0 ? 'web' : i === 1 ? 'home' : i <= 5 ? 'lead' : i <= 7 ? 'campaign' : i === 8 ? 'brands' : i === 9 ? 'lead2' : i <= 11 ? 'opp' : 'dash')

type P = { i: number; act: (id: string) => void; settle: () => void }

function Web({ act, settle }: P) {
  const [n, setN] = useState(0)
  const vals: [string, string][] = [['Name', 'Jordan Pell'], ['Organization', 'Westmere Regional Medical Center'], ['Title', 'Director of Facilities'], ['Interest', 'Chiller assessment'], ['Message', 'Our two central plant chillers are 22 years old. Can we schedule an assessment?']]
  const typed = n >= vals.length
  return (
    <div className="s-page web">
      <div className="web-h"><img src={asset('brand/limbach/limbach-logo-black.svg')} alt="Limbach" /><span>Solutions</span><span>Markets</span><span>About</span><span className="on">Contact</span></div>
      <div className="web-b">
        <div><h2>Request a facility assessment</h2><p>Keep your mission critical systems ahead of the moment.</p></div>
        <div className="web-form">
          {vals.map(([l, v], k) => <Field key={l} label={l} focus={k === n} value={k < n ? v : k === n ? <TypeIn value={v} cps={k === 4 ? 46 : 30} delay={k === 0 ? 500 : 120} onDone={() => { setN(k + 1); if (k === vals.length - 1) settle() }} /> : ''} />)}
          <Btn brand t={typed ? 'web-submit' : undefined} disabled={!typed} onClick={() => act('web-submit')}>Submit</Btn>
        </div>
      </div>
    </div>
  )
}

function Home({ act, settle }: P) {
  const [thought, setThought] = useState(false)
  const [said, setSaid] = useState(false)
  const items = [
    { t: 'New A-fit inquiry · Westmere Regional Medical Center', d: 'Chiller assessment request, 2 chillers at 22 years. Respond today: healthcare inquiries close 2× more often inside 24 hours.', tag: 'Lead · just in', hot: true },
    { t: 'Baycare Health · central plant proposal due Friday', d: 'Pricing approved yesterday. Send the Limbach-branded proposal.', tag: 'Opportunity · $1.1M' },
    { t: 'St. Pete Medical Arts · maintenance renewal', d: 'Renews in 21 days. Usage up 18%; consider the expanded plan.', tag: 'Renewal' },
  ]
  return (
    <div className="s-page">
      <GlobalHeader app="Sales" tabs={['Home', 'Leads', 'Opportunities', 'Agentic Campaigns', 'Reports']} active="Home" />
      <div className="s-body">
        <div className="s-list-h"><Std name="home" size={28} /><div><span className="s-eyebrow">Good morning, Avery</span><h3>Tuesday · Tampa branch</h3></div></div>
        <AgentCard title="Your day, built by Agentforce" working={!said}>
          {!thought && <Thinking steps={[{ label: 'Checking new work in the Tampa territory', detail: '3 web inquiries overnight, 1 high-fit' }, { label: 'Reading the inquiries and account history', detail: 'Westmere: no open deals, 2 chillers at 22 years' }, { label: 'Ranking by fit, urgency and deal stage', detail: 'Westmere first, then two open deals' }]} used="Leads, Opportunities, Data 360 engagement" onDone={() => setThought(true)} />}
          {thought && <p><Stream text="Three things today. Start with Westmere: a facilities director asked for a chiller assessment overnight, and it’s an A fit. Then the Baycare proposal and a renewal." onDone={() => { setSaid(true); settle() }} /></p>}
          {said && (
            <Stagger className="day-list">
              {items.map((it, k) => (
                <button key={it.t} className={`day-i ${it.hot ? 'hot' : ''}`} data-t={k === 0 ? 'day-open' : undefined} onClick={k === 0 ? () => act('day-open') : undefined}>
                  <span className="day-n">{k + 1}</span>
                  <div><b>{it.t}</b><span>{it.d}</span></div>
                  <span className="a-chip">{it.tag}</span>
                </button>
              ))}
            </Stagger>
          )}
        </AgentCard>
      </div>
    </div>
  )
}

function FitExplain({ settle, act }: { settle: () => void; act: (id: string) => void }) {
  const [thought, setThought] = useState(false)
  const [said, setSaid] = useState(false)
  const grade = useAfter(400, thought)
  return (
    <AgentCard title="Why this lead is an A" working={!said} className="fit-card">
      {!thought ? (
        <Thinking stepMs={720} steps={[
          { label: 'Reading Jordan Pell’s request', detail: '“Two central plant chillers, 22 years old.”' },
          { label: 'Role and buying power', detail: 'Director of Facilities: owns the capital plan' },
          { label: 'Facility profile', detail: '412-bed regional hospital, critical cooling load' },
          { label: 'Territory and coverage', detail: 'Tampa branch, 11 miles away' },
          { label: 'Intent signals', detail: 'Assessment request + 3 views of chiller pages' },
          { label: 'Similar wins', detail: '14 Florida healthcare central-plant projects' },
        ]} used="Lead, web engagement (Data 360), Closed Won history" onDone={() => setThought(true)} />
      ) : (
        <>
          <div className="fit-top">
            <div className={`fit-grade ${grade ? 'on' : ''}`}>A</div>
            <div className="fit-factors">
              <Factor label="Equipment age · replacement window" weight="30%" value={94} />
              <Factor label="Role · decision maker" weight="25%" value={90} delay={120} />
              <Factor label="Facility · healthcare, 412 beds" weight="20%" value={86} delay={240} />
              <Factor label="Territory · Tampa branch" weight="15%" value={97} delay={360} />
              <Factor label="Intent · assessment request" weight="10%" value={82} delay={480} />
            </div>
          </div>
          <p><Stream delay={900} text="Jordan owns the capital plan for a hospital whose chillers are past their service life, and the Tampa branch can be on site this week. Hospitals like this one have closed 14 times in Florida, usually after a plant assessment." onDone={() => { setSaid(true); settle() }} /></p>
          {said && (
            <div className="a-reco">
              <Util name="sparkles" size={13} color="#7f4fe6" /><div><b>Recommended:</b> offer a plant assessment this week, owned by the Tampa branch.</div>
              <Btn small brand t="route" onClick={() => act('route')}>Route to best owner</Btn>
            </div>
          )}
        </>
      )}
    </AgentCard>
  )
}

function Omni({ act, settle }: P) {
  const [found, setFound] = useState(false)
  return (
    <div className="omni wide">
      <div className="omni-h"><Util name="omni_channel" size={16} color="#fff" /> Omni-Channel · {found ? 'New work' : 'Finding the best owner…'}</div>
      <div className="omni-b">
        {!found ? (
          <Thinking stepMs={650} steps={[{ label: 'Territory', detail: 'Tampa · Southeast region' }, { label: 'Healthcare experience', detail: 'Avery: 9 hospital projects' }, { label: 'Open capacity', detail: '4 open leads, under target' }]} onDone={() => { setFound(true); settle() }} />
        ) : (
          <Stagger>
            <b>Lead · Westmere Regional Medical Center</b>
            <span>Offered to Avery Castellano, Account Executive, Tampa</span>
            <span className="muted">Matched on territory, healthcare experience and capacity · Fit A</span>
            <div className="omni-a"><Btn small>Decline</Btn><Btn small brand t="accept" onClick={() => act('accept')}>Accept</Btn></div>
          </Stagger>
        )}
      </div>
    </div>
  )
}

function LeadRecord({ i, act, settle }: P) {
  const accepted = i >= 5
  const later = i === 9
  return (
    <div className="s-page">
      <GlobalHeader app="Sales" tabs={['Home', 'Leads', 'Opportunities', 'Agentic Campaigns', 'Reports']} active="Leads" tabT={i === 5 ? { tab: 'Agentic Campaigns', t: 'campaigns', onClick: () => act('campaigns') } : undefined} />
      <div className="s-body">
        <RecordHeader icon="lead" object="Lead" title="Jordan Pell · Westmere Regional Medical Center"
          fields={[['Title', 'Director of Facilities'], ['Lead Source', 'Web · Facility Assessment Request'], ['Owner', accepted ? 'Avery Castellano' : 'Tampa branch queue'], ['Status', accepted ? 'Working' : 'New']]}
          actions={later ? <Btn brand t="convert" onClick={() => act('convert')}>Convert</Btn> : undefined}
        />
        <div className="s-grid2">
          <div className="lead-col">
            <Card title="Lead score" icon="insights">
              <div className="lscore">
                <div className="lscore-b"><span>Fit</span><b>{i >= 3 ? 'A' : '—'}</b>{i === 2 && <button className="s-btn small brand" data-t="score" onClick={() => act('score')}><Util name="sparkles" size={11} /> Explain</button>}</div>
                <div className="lscore-b"><span>Engagement</span><b>{later ? <CountUp from={78} to={91} ms={1600} delay={600} /> : 78}</b>{later && <em>▲ climbed</em>}</div>
              </div>
            </Card>
            {(i === 3 || i === 4) && <FitExplain settle={i === 3 ? settle : () => {}} act={act} />}
          </div>
          <Card title="Activity" icon="event">
            <ul className="s-timeline">
              {later && <li className="new slide"><Util name="email" size={14} color="#0176d3" /> Clicked email · “Is your central plant ready for summer?” <span>{CAMPAIGN} · Email 2</span></li>}
              {later && <EngagementSettle settle={settle} />}
              <li><Util name="record_create" size={14} color="#0176d3" /> Submitted form · Facility Assessment Request <span>limbach.com/contact · Interest: Chiller assessment</span></li>
              <li><Util name="send" size={14} color="#0176d3" /> Auto-reply sent · “Thanks, we're on it”</li>
              <li><Util name="description" size={14} color="#0176d3" /> “Our two central plant chillers are 22 years old. Can we schedule an assessment?”</li>
            </ul>
          </Card>
        </div>
        {accepted && !later && <div className="s-banner slide"><Util name="success" size={14} color="#2e844a" /> Routed to Tampa branch. Nobody had to be the switchboard.</div>}
      </div>
      {i === 4 && <Omni i={i} act={act} settle={settle} />}
    </div>
  )
}
function EngagementSettle({ settle }: { settle: () => void }) { useEffect(() => { const t = setTimeout(settle, 2300); return () => clearTimeout(t) }, [settle]); return null }

function Campaigns({ i, act, settle }: P) {
  const [typed, setTyped] = useState(i > 6)
  const [thought, setThought] = useState(false)
  const [said, setSaid] = useState(false)
  const drafting = i === 7
  return (
    <div className="s-page">
      <GlobalHeader app="Marketing" tabs={['Home', 'Agentic Campaigns', 'Segments', 'Content', 'Analytics']} active="Agentic Campaigns" />
      <div className="s-body s-split">
        <Card title="Campaign Agent" icon="agent_astro" className="agent">
          <div className="chat">
            <div className="bubble agentb">Describe what you want. Campaign Agent assembles a draft for you to review.</div>
            <div className="bubble me">{i > 6 ? 'Q1 chiller-replacement campaign for healthcare facilities directors across the Southeast.' : <TypeIn value="Q1 chiller-replacement campaign for healthcare facilities directors across the Southeast." cps={34} delay={500} onDone={() => { setTyped(true); settle() }} />}</div>
            {drafting && thought && <div className="bubble agentb"><Stream text="Got it. I drafted the audience, channels and content plan from your brief. One question: should SMS go only to contacts who opted in?" /> <b>Yes, opted-in only.</b></div>}
          </div>
          {i === 6 && <div className="chat-a"><Btn brand t={typed ? 'generate' : undefined} disabled={!typed} onClick={() => act('generate')} icon="sparkles">Generate Draft</Btn></div>}
        </Card>
        {i === 6 ? (
          <Card title="Draft" icon="campaign"><div className="s-empty">No draft yet.</div></Card>
        ) : (
          <AgentCard title={thought ? CAMPAIGN : 'Drafting the campaign'} working={!said} action={said ? <Btn brand t="activate" onClick={() => act('activate')}>Activate</Btn> : undefined}>
            {!thought ? (
              <Thinking stepMs={850} steps={[
                { label: 'Building the audience in Data 360', detail: 'Healthcare facilities leaders, Southeast' },
                { label: 'Drafting email and SMS variants', detail: '3 email · 2 SMS' },
                { label: 'Checking brand voice', detail: 'Limbach tone guide applied' },
                { label: 'Running compliance review', detail: 'Opt-in rules and claims checked' },
              ]} used="Data 360 segments, brand kit, compliance policies" onDone={() => setThought(true)} />
            ) : (
              <div className="brief">
                <p><Stream text="Reach facilities and engineering leaders at Southeast healthcare systems with aging central plants. Lead with reliability and downtime risk, follow with a free plant assessment, and optimize for assessment requests." onDone={() => { setSaid(true); settle() }} /></p>
                <Stagger className="brief-g" gap={180}>
                  <div><span>Goal</span><b>Target: <CountUp to={40} ms={900} /> assessment requests</b></div>
                  <div><span>Audience</span><b>Healthcare facilities leaders, Southeast</b><em>Built in Data 360 · est. <CountUp to={2340} ms={1400} /> eligible</em></div>
                  <div><span>Channels</span><b>Email: 3 variants · SMS: 2 variants</b></div>
                  <div><span>Compliance</span><b><Util name="success" size={12} color="#2e844a" /> Passed review</b></div>
                </Stagger>
              </div>
            )}
          </AgentCard>
        )}
      </div>
    </div>
  )
}

function Brands({ act, settle }: P) {
  const rows = [
    { b: 'Limbach', d: 'limbachinc.com', l: 'brand/limbach/limbach-logo-black.svg', s: 96 },
    { b: 'Harper Limbach', d: 'harperlimbach.com', l: 'brand/harper/harper_logo_black.svg', s: 94 },
  ]
  const p = usePhase([500, 700, 900])
  useEffect(() => { if (p === 3) settle() }, [p, settle])
  return (
    <div className="s-page">
      <GlobalHeader app="Marketing" tabs={['Home', 'Agentic Campaigns', 'Segments', 'Content', 'Analytics']} active="Home" />
      <div className="s-body">
        <Card title="Sending brands" icon="email" actions={<Btn t={p >= 3 ? 'brands' : undefined} onClick={() => act('brands')} icon="refresh">Check sender health</Btn>}>
          <table className="s-table">
            <thead><tr><th>Brand</th><th>Verified sending domain</th><th>Status</th><th>Sender score</th></tr></thead>
            <tbody>
              {rows.map((r, k) => (
                <tr key={r.b}>
                  <td><img src={asset(r.l)} alt={r.b} style={{ height: 18, width: 'auto' }} /></td>
                  <td>{r.d}</td>
                  <td>{p > k + 1 ? <span className="s-status approved">Verified</span> : <span className="muted">Checking…</span>}</td>
                  <td>{p > k + 1 ? <><b><CountUp to={r.s} ms={700} /></b> / 100</> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="s-fine">Each brand sends as itself, with analytics. Verified domain, not a guaranteed inbox.</p>
        </Card>
      </div>
      <Toast>“{CAMPAIGN}” is now active.</Toast>
    </div>
  )
}

function Opportunity({ i, act }: P) {
  const won = i >= 11
  return (
    <div className="s-page">
      <GlobalHeader app="Sales" tabs={['Home', 'Leads', 'Opportunities', 'Agentic Campaigns', 'Reports']} active="Opportunities" />
      <div className="s-body">
        <RecordHeader icon="opportunity" object="Opportunity" title="Westmere — Central Plant Chiller Replacement"
          fields={[['Account', 'Westmere Regional Medical Center'], ['Amount', '$2,480,000'], ['Primary Campaign Source', CAMPAIGN], ['Owner', 'Avery Castellano']]}
          actions={won ? <Btn t="report" onClick={() => act('report')} icon="chart">Marketing Analytics</Btn> : undefined} />
        <div className="s-card s-path-card">
          <Path stages={['Qualification', 'Assessment', 'Proposal', 'Negotiation', 'Closed']} current={won ? 5 : 3} won={won} />
          {!won ? <Btn brand t="won" onClick={() => act('won')}>Closed Won</Btn> : <span className="s-won slide"><Util name="success" size={16} color="#2e844a" /> Closed Won</span>}
        </div>
        <Card title="Campaign influence" icon="campaign">
          <ul className="s-timeline">
            <li>Contract signed · Central plant chiller replacement</li>
            <li>Plant assessment completed on site</li>
            <li className="new">Clicked email · “Is your central plant ready for summer?” <span>{CAMPAIGN}</span></li>
          </ul>
          <p className="s-fine">Engagement window: 30 days before creation through Closed Won.</p>
        </Card>
      </div>
      {won && <Toast>Closed Won. The campaign is already on the opportunity.</Toast>}
    </div>
  )
}

function Dashboard() {
  const loaded = useAfter(1100)
  return (
    <div className="s-page">
      <GlobalHeader app="Marketing" tabs={['Home', 'Agentic Campaigns', 'Segments', 'Content', 'Analytics']} active="Analytics" />
      <div className="s-body">
        <div className="s-list-h"><Std name="dashboard" size={28} /><div><span className="s-eyebrow">Marketing Analytics · Dashboard</span><h3>Campaign attribution</h3></div><span className="s-fine" style={{ marginLeft: 'auto' }}>Time Period: This Fiscal Year</span></div>
        {!loaded ? <div className="dash"><div className="dash-k"><Skeleton rows={2} h={14} /></div><div className="dash-k"><Skeleton rows={2} h={14} /></div><div className="dash-k"><Skeleton rows={2} h={14} /></div><div className="dash-chart"><Skeleton rows={3} h={16} /></div></div> : (
          <div className="dash">
            <div className="dash-k"><span>Closed Won revenue influenced</span><b><CountUp to={2.48} ms={1300} format={(n) => `$${n.toFixed(2)}M`} /></b><em>Credited: {CAMPAIGN} · email click</em></div>
            <div className="dash-k"><span>Avg. Time to Closed Won (Days)</span><b><CountUp to={64} ms={1100} /></b></div>
            <div className="dash-k"><span>Assessment requests</span><b><CountUp to={43} ms={1100} /></b><em>Target 40</em></div>
            <div className="dash-chart">
              <span className="s-eyebrow">Influenced revenue by campaign</span>
              {[[CAMPAIGN, 100], ['Data center readiness', 46], ['Higher-ed summer shutdown', 31]].map(([n, w], k) => (
                <div key={n as string} className="bar"><span>{n}</span><i style={{ width: `${w}%`, animationDelay: `${k * 150}ms` }} /></div>
              ))}
            </div>
          </div>
        )}
        {loaded && (
          <AgentCard title="Agentforce insight">
            <Stream delay={900} text="Q1 Chiller Replacement influenced $2.48M in Closed Won revenue this year, led by Westmere. Healthcare responds best to the downtime-risk email; consider the same play for data centers." />
          </AgentCard>
        )}
        <p className="s-fine">Opportunity Influence uses email and SMS click engagement to attribute Closed Won revenue.</p>
      </div>
      <Toast>The leadership report stops saying zero.</Toast>
    </div>
  )
}

export default function LeadDemo({ autopilot, onNext }: { autopilot?: boolean; onNext?: () => void }) {
  return (
    <DemoShell zone="marketing" title="Follow the lead" steps={LEAD_STEPS} autopilot={autopilot} onNext={onNext} startChip="Website inquiry" screenOf={SCREEN}
      pass={{ goal: 'The goal: no silos by 2030.', jab: 'Your marketing platform shouldn’t need a spreadsheet to talk to sales.', ask: 'Your 2027 plan calls for 4 campaigns per top vertical. Let’s build the first one together.' }}>
      {({ i, act, settle }) => {
        const p = { i, act, settle }
        if (i === 0) return <Web {...p} />
        if (i === 1) return <Home {...p} />
        if (i <= 5 || i === 9) return <LeadRecord {...p} />
        if (i <= 7) return <Campaigns {...p} />
        if (i === 8) return <Brands {...p} />
        if (i <= 11) return <Opportunity {...p} />
        return <Dashboard />
      }}
    </DemoShell>
  )
}
