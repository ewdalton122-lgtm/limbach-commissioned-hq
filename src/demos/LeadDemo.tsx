import { DemoShell, type Step } from './engine'
import { Btn, Card, Field, GlobalHeader, Path, RecordHeader, Std, Toast, Util } from './slds'
import { asset, tryit } from '../content'

const g: any = (tryit as any)['accept-lead']

export const LEAD_STEPS: Step[] = [
  { id: 'web-submit', title: 'An inquiry walks in.', body: 'A hospital facilities director asks for a chiller assessment on the website. Almost every Limbach lead starts here.', do: 'Click Submit.', check: 0, clock: 'Week 1', chip: 'Website inquiry' },
  { id: 'score', title: g.score.title, body: g.score.body, do: g.score.do, check: 1 },
  { id: 'accept', title: g.accept.title, body: g.accept.body, do: g.accept.do, check: 2, chip: 'Routed to Tampa' },
  { id: 'campaigns', title: g.campaigns.title, body: g.campaigns.body, do: g.campaigns.do },
  { id: 'generate', title: g.generate.title, body: g.generate.body, do: g.generate.do },
  { id: 'activate', title: g.activate.title, body: g.activate.body, do: g.activate.do, check: 3, chip: 'Campaign live' },
  { id: 'brands', title: 'Separate brands. One platform.', body: 'Each brand sends from its own verified domain, with a sender score anyone can read. Verified domain, not a guaranteed inbox.', do: 'Click Check sender health.', check: 4 },
  { id: 'convert', title: g.convert.title, body: g.convert.body, do: g.convert.do, clock: 'Weeks later', chip: 'Email click' },
  { id: 'won', title: g.won.title, body: g.won.body, do: g.won.do },
  { id: 'report', title: g.report.title, body: g.report.body, do: g.report.do, check: 5, chip: 'Revenue credited' },
]

const CAMPAIGN = 'Q1 Chiller Replacement — Healthcare'

function LeadRecord({ i, act }: { i: number; act: (id: string) => void }) {
  const accepted = i >= 3
  const score = i >= 7 ? 91 : 78
  return (
    <div className="s-page">
      <GlobalHeader app="Sales" tabs={['Home', 'Leads', 'Opportunities', 'Agentic Campaigns', 'Reports']} active="Leads" tabT={i === 3 ? { tab: 'Agentic Campaigns', t: 'campaigns', onClick: () => act('campaigns') } : undefined} />
      <div className="s-body">
        <RecordHeader icon="lead" object="Lead" title="Jordan Pell · Westmere Regional Medical Center"
          fields={[['Title', 'Director of Facilities'], ['Lead Source', 'Web · Facility Assessment Request'], ['Owner', accepted ? 'Avery Castellano' : 'Tampa branch queue'], ['Status', i >= 8 ? 'Converted' : accepted ? 'Working' : 'New']]}
          actions={<>{i === 7 && <Btn brand t="convert" onClick={() => act('convert')}>Convert</Btn>}</>}
        />
        <div className="s-grid2">
          <Card title="Lead score" icon="insights">
            <div className="lscore">
              <button className="lscore-b" data-t={i === 1 ? 'score' : undefined} onClick={() => act('score')}><span>Fit</span><b>A</b></button>
              <div className="lscore-b"><span>Engagement</span><b>{score}</b>{i >= 7 && <em>▲ climbed</em>}</div>
            </div>
            {i >= 2 && (
              <div className="lscore-why">
                <div><b>Fit:</b> role, industry, facility size, region.</div>
                <div><b>Engagement:</b> form submits, page views, email clicks.</div>
              </div>
            )}
          </Card>
          <Card title="Activity" icon="event">
            <ul className="s-timeline">
              {i >= 7 && <li className="new"><Util name="email" size={14} color="#0176d3" /> Clicked email · “Is your central plant ready for summer?” <span>{CAMPAIGN} · Email 2</span></li>}
              <li><Util name="record_create" size={14} color="#0176d3" /> Submitted form · Facility Assessment Request <span>limbach.com/contact · Interest: Chiller assessment</span></li>
              <li><Util name="send" size={14} color="#0176d3" /> Auto-reply sent · “Thanks, we're on it”</li>
              <li><Util name="description" size={14} color="#0176d3" /> “Our two central plant chillers are 22 years old. Can we schedule an assessment?”</li>
            </ul>
          </Card>
        </div>
        {accepted && i < 8 && <div className="s-banner"><Util name="success" size={14} color="#2e844a" /> Routed to Tampa branch. Nobody had to be the switchboard.</div>}
      </div>
      {i === 2 && (
        <div className="omni">
          <div className="omni-h"><Util name="omni_channel" size={16} color="#fff" /> Omni-Channel · New work</div>
          <div className="omni-b">
            <b>Lead · Westmere Regional Medical Center</b>
            <span>Offered to Avery Castellano, Account Executive, Tampa</span>
            <span className="muted">Territory: Tampa · Score: A / 78</span>
            <div className="omni-a"><Btn small>Decline</Btn><Btn small brand t="accept" onClick={() => act('accept')}>Accept</Btn></div>
          </div>
        </div>
      )}
    </div>
  )
}

function Campaigns({ i, act }: { i: number; act: (id: string) => void }) {
  return (
    <div className="s-page">
      <GlobalHeader app="Marketing" tabs={['Home', 'Agentic Campaigns', 'Segments', 'Content', 'Analytics']} active="Agentic Campaigns" />
      <div className="s-body s-split">
        <Card title="Campaign Agent" icon="agent_astro" className="agent">
          <div className="chat">
            <div className="bubble agentb">Describe what you want. Campaign Agent assembles a draft for you to review.</div>
            <div className="bubble me">Q1 chiller-replacement campaign for healthcare facilities directors across the Southeast.</div>
            {i >= 5 && <div className="bubble agentb">Got it. I'll draft the audience, channels and content plan from your brief. One question: should SMS go only to contacts who opted in? <b>Yes, opted-in only.</b></div>}
          </div>
          {i === 4 && <div className="chat-a"><Btn brand t="generate" onClick={() => act('generate')} icon="sparkles">Generate Draft</Btn></div>}
        </Card>
        <Card title={i >= 5 ? CAMPAIGN : 'Draft'} icon="campaign" actions={i === 5 ? <Btn brand t="activate" onClick={() => act('activate')}>Activate</Btn> : i >= 6 ? <span className="s-status approved">Active</span> : null}>
          {i < 5 ? <div className="s-empty">No draft yet.</div> : (
            <div className="brief">
              <p>Reach facilities and engineering leaders at Southeast healthcare systems with aging central plants. Lead with reliability and downtime risk, follow with a free plant assessment, and optimize for assessment requests.</p>
              <div className="brief-g">
                <div><span>Goal</span><b>Target: 40 assessment requests</b></div>
                <div><span>Audience</span><b>Healthcare facilities leaders, Southeast</b><em>Built in Data 360 · est. 2,340 eligible</em></div>
                <div><span>Channels</span><b>Email: 3 variants · SMS: 2 variants</b></div>
                <div><span>Compliance</span><b><Util name="success" size={12} color="#2e844a" /> Passed review</b></div>
              </div>
              <p className="s-fine">Illustrative draft and audience.</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}

function Brands({ act }: { act: (id: string) => void }) {
  const rows = [
    { b: 'Limbach', d: 'limbachinc.com', l: 'brand/limbach/limbach-logo-black.svg', s: 96 },
    { b: 'Harper Limbach', d: 'harperlimbach.com', l: 'brand/harper/harper_logo_black.svg', s: 94 },
  ]
  return (
    <div className="s-page">
      <GlobalHeader app="Marketing" tabs={['Home', 'Agentic Campaigns', 'Segments', 'Content', 'Analytics']} active="Home" />
      <div className="s-body">
        <Card title="Sending brands" icon="email" actions={<Btn t="brands" onClick={() => act('brands')} icon="refresh">Check sender health</Btn>}>
          <table className="s-table">
            <thead><tr><th>Brand</th><th>Verified sending domain</th><th>Status</th><th>Sender score</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.b}>
                  <td><img src={asset(r.l)} alt={r.b} style={{ height: 18, width: 'auto' }} /></td>
                  <td>{r.d}</td>
                  <td><span className="s-status approved">Verified</span></td>
                  <td><b>{r.s}</b> / 100</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="s-fine">Each brand sends as itself, with analytics. Verified domain, not a guaranteed inbox. Illustrative scores.</p>
        </Card>
      </div>
      <Toast>“{CAMPAIGN}” is now active.</Toast>
    </div>
  )
}

function Opportunity({ i, act }: { i: number; act: (id: string) => void }) {
  return (
    <div className="s-page">
      <GlobalHeader app="Sales" tabs={['Home', 'Leads', 'Opportunities', 'Agentic Campaigns', 'Reports']} active="Opportunities" />
      <div className="s-body">
        <RecordHeader icon="opportunity" object="Opportunity" title="Westmere — Central Plant Chiller Replacement"
          fields={[['Account', 'Westmere Regional Medical Center'], ['Amount', '$2,480,000'], ['Primary Campaign Source', CAMPAIGN], ['Owner', 'Avery Castellano']]}
          actions={i === 9 ? <Btn t="report" onClick={() => act('report')} icon="chart">Marketing Analytics</Btn> : undefined} />
        <div className="s-card s-path-card">
          <Path stages={['Qualification', 'Assessment', 'Proposal', 'Negotiation', 'Closed']} current={i >= 9 ? 5 : 3} won={i >= 9} />
          {i === 8 ? <Btn brand t="won" onClick={() => act('won')}>Closed Won</Btn> : <span className="s-won"><Util name="success" size={16} color="#2e844a" /> Closed Won</span>}
        </div>
        <Card title="Campaign influence" icon="campaign">
          <ul className="s-timeline">
            <li>Contract signed · Central plant chiller replacement</li>
            <li>Plant assessment completed on site</li>
            <li className="new">Clicked email · “Is your central plant ready for summer?” <span>{CAMPAIGN}</span></li>
          </ul>
          <p className="s-fine">Engagement window: 30 days before creation through Closed Won. Amounts illustrative.</p>
        </Card>
      </div>
    </div>
  )
}

function Dashboard() {
  return (
    <div className="s-page">
      <GlobalHeader app="Marketing" tabs={['Home', 'Agentic Campaigns', 'Segments', 'Content', 'Analytics']} active="Analytics" />
      <div className="s-body">
        <div className="s-list-h"><Std name="dashboard" size={28} /><div><span className="s-eyebrow">Marketing Analytics · Dashboard</span><h3>Campaign attribution</h3></div><span className="s-fine" style={{ marginLeft: 'auto' }}>Time Period: This Fiscal Year · illustrative data</span></div>
        <div className="dash">
          <div className="dash-k"><span>Closed Won revenue influenced</span><b>$2.48M</b><em>Credited: {CAMPAIGN} · email click · illustrative</em></div>
          <div className="dash-k"><span>Avg. Time to Closed Won (Days)</span><b>64</b><em>illustrative</em></div>
          <div className="dash-k"><span>Assessment requests</span><b>43</b><em>Target 40 · illustrative</em></div>
          <div className="dash-chart">
            <span className="s-eyebrow">Influenced revenue by campaign</span>
            {[[CAMPAIGN, 100], ['Data center readiness', 46], ['Higher-ed summer shutdown', 31]].map(([n, w]) => (
              <div key={n as string} className="bar"><span>{n}</span><i style={{ width: `${w}%` }} /></div>
            ))}
          </div>
        </div>
        <p className="s-fine">Opportunity Influence uses email and SMS click engagement to attribute Closed Won revenue. Amounts illustrative.</p>
      </div>
      <Toast>The leadership report stops saying zero.</Toast>
    </div>
  )
}

export default function LeadDemo({ autopilot, onNext }: { autopilot?: boolean; onNext?: () => void }) {
  return (
    <DemoShell zone="marketing" title="Follow the lead" steps={LEAD_STEPS} autopilot={autopilot} onNext={onNext} startChip="Website inquiry"
      pass={{ goal: 'The goal: no silos by 2030.', jab: 'Your marketing platform shouldn’t need a spreadsheet to talk to sales.', ask: 'Your 2027 plan calls for 4 campaigns per top vertical. Let’s build the first one together.' }}>
      {({ i, act }) => {
        if (i === 0) return (
          <div className="s-page web">
            <div className="web-h"><img src={asset('brand/limbach/limbach-logo-black.svg')} alt="Limbach" /><span>Solutions</span><span>Markets</span><span>About</span><span className="on">Contact</span></div>
            <div className="web-b">
              <div><h2>Request a facility assessment</h2><p>Keep your mission critical systems ahead of the moment.</p></div>
              <div className="web-form">
                <Field label="Name" value="Jordan Pell" />
                <Field label="Organization" value="Westmere Regional Medical Center" />
                <Field label="Title" value="Director of Facilities" />
                <Field label="Interest" value="Chiller assessment" />
                <Field label="Message" value="Our two central plant chillers are 22 years old. Can we schedule an assessment?" />
                <Btn brand t="web-submit" onClick={() => act('web-submit')}>Submit</Btn>
              </div>
            </div>
            <p className="s-fine" style={{ padding: '0 24px' }}>Illustrative page. Westmere and Jordan Pell are fictional.</p>
          </div>
        )
        if (i <= 3) return <LeadRecord i={i} act={act} />
        if (i <= 5) return <Campaigns i={i} act={act} />
        if (i === 6) return <Brands act={act} />
        if (i === 7) return <LeadRecord i={i} act={act} />
        if (i <= 9) return <Opportunity i={i} act={act} />
        return <Dashboard />
      }}
    </DemoShell>
  )
}
