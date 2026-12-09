import type { FloorId } from '../content'
import type { Focus, Mode } from '../store'

export type SceneKind = 'cinematic' | 'scroll' | 'demo' | 'arch' | 'worth' | 'roadmap' | 'finale' | 'welcome' | 'today' | 'zone' | 'thread'
export type Scene = {
  id: string
  kind: SceneKind
  title: string
  short: string
  zone?: FloorId
  focus: Focus
  mode?: Mode
  xray?: boolean
  notes: string[]
  /** co-presenter cue: who takes over, and what they cover */
  handoff?: { to: string; talk: string }[]
}

/** Present mode: cinematic scenes, scroll stories and live demos. Any order; tracks suggest one. */
export const SCENES: Scene[] = [
  { id: 'open', kind: 'cinematic', title: 'Cold open', short: 'Cold open', focus: 'home', mode: 'commissioned',
    notes: ['Limbach commissions critical systems before anyone depends on them.', 'Here, we commission yours: one hospital job, every team, one platform.', 'Westmere is a fictional hospital in the Tampa branch’s territory.'] },
  { id: 'welcome', kind: 'welcome', title: 'Welcome to Limbach, Commissioned', short: 'Welcome', focus: 'home', mode: 'commissioned',
    notes: ['125 years building critical systems. 23 offices, 2,100+ experts (public filing).', 'Built in 1901. Wired for 2030.', 'Every figure on this site carries a tag that says where it came from.'] },
  { id: 'today', kind: 'today', title: 'Today: every team runs its own way', short: 'Today', focus: 'home', mode: 'leaks',
    notes: ['Leads disappear in an inbox. Quotes take 3–5 days. Field notes go on paper. Data gets copied by hand.', 'Each hot spot is a handoff that loses time. Use T for the thermal lens.'] },
  { id: 'lobby', kind: 'zone', zone: 'marketing', title: 'The Lobby · Marketing', short: 'Lobby', focus: 'marketing', mode: 'commissioned',
    notes: ['Almost every lead starts on the website, then goes to one person’s inbox and a spreadsheet.', 'Every month the leadership report shows $0 attributed to marketing (stated).', 'Your marketing platform shouldn’t need a spreadsheet to talk to sales.'] },
  { id: 'lobby-demo', kind: 'demo', zone: 'marketing', title: 'Demo · Follow the lead', short: 'Follow the lead', focus: 'marketing', mode: 'commissioned',
    notes: ['Press A for autopilot, or let them click.', 'Six checks: inquiry captured, scored, routed, campaign launched, every brand healthy, revenue credited.', 'Ask: four campaigns per top vertical in 2027. Build the first one together.', 'Agentforce is in the workflow, not a chat: Avery’s day, the fit score explaining itself, Campaign Agent drafting.'],
    handoff: [{ to: 'Marketing Cloud specialist (optional)', talk: 'Data 360 audience build, Campaign Agent guardrails, and how attribution credits the email click.' }] },
  { id: 'roof', kind: 'zone', zone: 'sales', title: 'The Roof · Sales & quoting', short: 'Roof', focus: 'sales', mode: 'commissioned',
    notes: ['On a site visit, Avery spots a failing rooftop unit.', 'Today: 3–5 days per quote (stated). More than half of quick-turn field sales never reach the CRM (stated).', 'Looks like Lightning, but it isn’t.'] },
  { id: 'roof-demo', kind: 'demo', zone: 'sales', title: 'Demo · Quote by lunch', short: 'Quote by lunch', focus: 'sales', mode: 'commissioned',
    notes: ['8:42 AM on the roof → 11:52 AM quote sent.', 'Regional labor adjustment is a pricing rule we configure. Configured, not coded.', 'Viewpoint stays: won jobs become Viewpoint projects automatically.', 'Ask: send us one recent quote. We’ll rebuild it in Salesforce, live.', 'Deal Coach: Agentforce checks similar deals and the margin floor, then drafts the approval reason.'],
    handoff: [{ to: 'Revenue Cloud specialist', talk: 'At the catalog and pricing steps: product catalog, the Tampa labor pricing rule, discount approval policy and branded document generation.' }, { to: 'MuleSoft (Ricky)', talk: 'At Closed Won: how the job reaches Viewpoint through the connector, and what happens if a call fails.' }] },
  { id: 'basement', kind: 'zone', zone: 'service', title: 'The Mechanical Room · Service', short: 'Mechanical Room', focus: 'service', mode: 'commissioned',
    notes: ['6:42 AM, a chiller alarm at Westmere.', 'No signal down here. The work still has to count.', 'Labor capture gap: $1.95M–$3.9M, Limbach’s own model.'] },
  { id: 'basement-demo', kind: 'demo', zone: 'service', title: 'Demo · No signal', short: 'No signal', focus: 'service', mode: 'commissioned',
    notes: ['Eight checks, ending with labor posted to Viewpoint.', 'Works where the signal doesn’t.', 'Ask: send us one real work order. We’ll run it in Salesforce, live.', 'Agentforce picks the technician with reasons, writes the pre-work brief and the post-work summary.'],
    handoff: [{ to: 'MuleSoft (Ricky)', talk: 'At the last step: labor posting to Viewpoint, retries and monitoring.' }] },
  { id: 'trailer', kind: 'zone', zone: 'integration', title: 'The Controls Room · Integration & trust', short: 'Controls Room', focus: 'integration', mode: 'commissioned',
    notes: ['Viewpoint is the number one concern. Any platform has to work with Viewpoint Vista, not around it.', 'One login, monitored integrations, one record.'] },
  { id: 'trailer-demo', kind: 'demo', zone: 'integration', title: 'Demo · Keep it running', short: 'Keep it running', focus: 'integration', mode: 'commissioned',
    notes: ['Seven checks: connected, one platform, monitored, Account 360, acquisition onboarded, trust verified, works where you work.', 'Custom code is a change order that never closes.', 'Account Pulse and the Gmail draft are Agentforce on the record, where people already work.'],
    handoff: [{ to: 'MuleSoft (Ricky)', talk: 'At the integration board: API-led connectivity, Anypoint monitoring, replaying failed runs and the Viewpoint connector.' }] },
  { id: 'arch', kind: 'arch', title: 'Architecture: every system, one riser', short: 'Architecture', focus: 'riser', mode: 'commissioned', xray: true,
    notes: ['X-ray: the same tunnel carries chilled water and data.', 'Trace a job: lead to project, work order to billing, acquisition day one.', 'A working design for discussion, not an agreed plan.'] },
  { id: 'thread', kind: 'thread', title: 'The Thread: one inquiry, every team', short: 'The Thread', focus: 'home', mode: 'commissioned',
    notes: ['One inquiry, every team, back to revenue.', 'The loop closes when the project is credited to the campaign that brought Westmere back.'] },
  { id: 'worth', kind: 'worth', title: 'What it’s worth', short: 'What it’s worth', focus: 'plant', mode: 'commissioned',
    notes: ['~$10.3M a year at full adoption. Salesforce estimate, pending Limbach review.', 'Slide adoption: 45% early, 70% most teams, 100% full.', 'Every figure here is a first estimate for Limbach to correct.'] },
  { id: 'roadmap', kind: 'roadmap', title: 'Your roadmap, in your words', short: 'Roadmap', focus: 'foundation', mode: 'commissioned',
    notes: ['Three phases, named the way Limbach named them.', 'Viewpoint stays the system of record. Cut over in a non-peak season, mid-month, on a weekend.'] },
  { id: 'finale', kind: 'finale', title: 'Commissioned: the whole business', short: 'PASS', focus: 'plant', mode: 'commissioned',
    notes: ['The plant starts up. Systems 01–04: PASS.', 'The goal: no silos by 2030. Separate brands. One platform.', 'Ask: thirty minutes with your leadership team to pressure-test the picture.'] },
]

export type Track = { id: string; name: string; roles: string[]; scenes: string[] }
export const TRACKS: Track[] = [
  { id: 'full', name: 'Full story', roles: [], scenes: SCENES.map((s) => s.id) },
  { id: 'leadership', name: 'Leadership', roles: ['leadership', 'finance'], scenes: ['open', 'welcome', 'today', 'thread', 'roof-demo', 'worth', 'roadmap', 'finale'] },
  { id: 'marketing', name: 'Marketing', roles: ['marketing', 'demand-gen'], scenes: ['open', 'today', 'lobby', 'lobby-demo', 'thread', 'worth', 'finale'] },
  { id: 'sales', name: 'Sales', roles: ['sales'], scenes: ['open', 'today', 'roof', 'roof-demo', 'arch', 'worth', 'finale'] },
  { id: 'service', name: 'Service', roles: ['service'], scenes: ['open', 'today', 'basement', 'basement-demo', 'arch', 'worth', 'finale'] },
  { id: 'it', name: 'IT / CTO', roles: ['it', 'cto'], scenes: ['open', 'today', 'trailer', 'trailer-demo', 'arch', 'roadmap', 'finale'] },
]
