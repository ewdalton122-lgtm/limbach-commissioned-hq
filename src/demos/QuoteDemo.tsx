import { useEffect, useMemo, useState } from 'react'
import { DemoShell, type Step } from './engine'
import { Btn, Card, Field, GlobalHeader, Modal, Path, Phone, RecordHeader, SlackCard, Std, Toast, Util, usd } from './slds'
import { asset, tryit } from '../content'
import { AgentCard, CountUp, Skeleton, Spinner, Stagger, Stream, Thinking, TimedProgress, TypeIn, useAfter, usePhase } from './agentic'

const g: any = (tryit as any)['price-it']

export const QUOTE_STEPS: Step[] = [
  { id: 'm-save', title: 'Captured on the roof.', body: 'On a site visit, Avery Castellano spots a failing rooftop unit at Westmere and logs it from a phone in about 20 seconds.', do: 'Tap Save.', check: 0, clock: '8:42 AM', chip: 'On the roof', kind: 'tap', settle: true, work: { label: 'Saving · syncing to Salesforce…', ms: 1300 } },
  { id: 'k-drag', title: 'One pipeline.', body: 'It joins one pipeline: every branch, every service job, every project. The Westmere chiller project sits in the same view.', do: 'Move the new card to Proposal.', check: 1, clock: '9:05 AM', kind: 'drag' },
  { id: 'q-browse', title: g.configure.title, body: 'Back at the desk, the quote starts from one catalog. No personal pricing file.', do: 'Click Browse Catalogs.', clock: '10:02 AM', work: { label: 'Loading the Limbach catalog…', ms: 900 } },
  { id: 'q-configure', title: g.configure.title, body: g.configure.body, do: g.configure.do, work: { label: 'Opening the configurator…', ms: 800 } },
  { id: 'q-tonnage', title: g.tonnage.title, body: g.tonnage.body, do: g.tonnage.do },
  { id: 'q-size', title: g.choice.title, body: g.choice.body, do: g.choice.do, work: { label: 'Re-pricing · applying the Tampa labor rate…', ms: 1200 } },
  { id: 'q-save', title: g.save.title, body: g.save.body, do: g.save.do, work: { label: 'Adding 5 lines to the quote…', ms: 1300 } },
  { id: 'q-net', title: g.net.title, body: g.net.body, do: g.net.do, check: 2, clock: '10:14 AM', kind: 'point' },
  { id: 'q-discount', title: g.discount.title, body: `${g.discount.body} Agentforce Deal Coach shows how far the discount can go before it needs approval.`, do: g.discount.do, settle: true },
  { id: 'q-submit', title: g.submit.title, body: g.submit.body, do: g.submit.do, work: { label: 'Submitting · routing to Renee Whitfield…', ms: 1400 } },
  { id: 'slack-approve', title: 'Approved from Slack.', body: 'Renee Whitfield, the Tampa branch sales manager, approves it from Slack, in minutes.', do: 'Click Approve.', check: 3, clock: '10:31 AM', chip: 'Approved', settle: true, work: { label: 'Approving in Slack…', ms: 900 } },
  { id: 'doc-generate', title: 'Pick the brand.', body: 'The proposal comes out on brand, with no IT ticket. The seller picks the template.', do: 'Click Generate Document.', work: { label: 'Opening templates…', ms: 700 } },
  { id: 'doc-template', title: 'One template per brand.', body: 'Limbach, Harper Limbach and Industrial Air each have their own template.', do: 'Choose Limbach.' },
  { id: 'doc-send', title: 'Quote sent before lunch.', body: 'Same customer, same morning. The branded PDF goes to Jordan Pell at Westmere.', do: 'Click Send.', check: 4, clock: '11:52 AM', chip: 'Quote sent', settle: true, work: { label: 'Sending to Jordan Pell…', ms: 1300 } },
  { id: 'won', title: 'Next morning: closed won.', body: 'When the customer says yes, the job goes straight to Viewpoint. Viewpoint stays, and nothing disappears.', do: 'Click Mark as Closed Won.', check: 5, clock: 'Next morning', chip: 'Same morning', work: { label: 'Saving…', ms: 800 } },
]

const LINES = [
  { name: 'Rooftop unit replacement · 15 ton', qty: 1, list: 38400, net: 38400 },
  { name: 'Crane lift & rigging', qty: 1, list: 4200, net: 4200 },
  { name: 'Removal & disposal', qty: 1, list: 1850, net: 1850 },
  { name: 'Installation labor (hrs)', qty: 46, list: 118, net: 129.8, labor: true },
  { name: 'Controls & start-up', qty: 1, list: 2400, net: 2400 },
]

function Kanban({ act }: { act: (id: string) => void }) {
  const [moved, setMoved] = useState(false)
  const move = () => { if (moved) return; setMoved(true); setTimeout(() => act('k-drag'), 1400) }
  const cols = [
    { n: 'Qualification', cards: moved ? [] : ['new'], base: [{ t: 'Bayview Clinic – Boiler service', a: 42000 }] },
    { n: 'Needs Analysis', cards: [], base: [{ t: 'Westmere – Central plant chiller replacement', a: 2480000, project: true }] },
    { n: 'Proposal', cards: moved ? ['new'] : [], base: [{ t: 'Harbor Labs – AHU retrofit', a: 186000 }] },
    { n: 'Negotiation', cards: [], base: [{ t: 'Gulf Coast Data Hall – CRAH units', a: 640000, project: true }] },
  ]
  const NEW = 46482
  return (
    <div className="s-page">
      <GlobalHeader app="Sales" tabs={['Home', 'Opportunities', 'Quotes', 'Accounts', 'Reports']} active="Opportunities" />
      <div className="s-list-h">
        <Std name="opportunity" size={28} />
        <div><span className="s-eyebrow">Opportunities</span><h3>All open · Tampa branch</h3></div>
        <div className="s-rt-tabs"><span className="on">All</span><span>Service Job</span><span>Project</span></div>
      </div>
      <div className="s-kanban">
        {cols.map((c) => {
          const sum = c.base.reduce((a, x) => a + x.a, 0) + (c.cards.length ? NEW : 0)
          return (
            <div key={c.n} className="s-kcol">
              <div className="s-kcol-h"><b>{c.n}</b><span>{usd(sum).replace('.00', '')} · {c.base.length + c.cards.length}</span></div>
              {c.cards.map(() => (
                <div key="new" className={`s-kcard new ${moved ? 'landed' : ''}`} data-t={!moved ? 'k-drag' : undefined} onClick={move} draggable onDragEnd={move}>
                  <b>Westmere – Rooftop unit replacement</b>
                  <span>Westmere Regional Medical Center</span>
                  <span className="s-kfoot"><em className="rt svc">Service Job</em> {usd(NEW).replace('.00', '')}</span>
                </div>
              ))}
              {c.base.map((x) => (
                <div key={x.t} className="s-kcard">
                  <b>{x.t}</b>
                  <span className="s-kfoot"><em className={`rt ${x.project ? 'prj' : 'svc'}`}>{x.project ? 'Project' : 'Service Job'}</em> {usd(x.a).replace('.00', '')}</span>
                </div>
              ))}
              {!moved && c.n === 'Proposal' && <div className="s-kdrop">Drop here</div>}
            </div>
          )
        })}
      </div>
      {moved && <Toast>Stage updated to Proposal. Column totals updated.</Toast>}
    </div>
  )
}

function DealCoach({ settle, act, live }: { settle: () => void; act: (id: string) => void; live: boolean }) {
  const [thought, setThought] = useState(!live)
  const [said, setSaid] = useState(!live)
  return (
    <AgentCard title="Deal Coach" working={!said} className="coach">
      {!thought ? (
        <Thinking stepMs={760} steps={[
          { label: 'Comparing similar rooftop-unit deals', detail: '18 closed in Florida · average discount 8%' },
          { label: 'Checking the margin floor', detail: 'Service jobs: 22% gross margin minimum' },
          { label: 'Checking the approval policy', detail: 'Over 10% routes to the branch sales manager' },
        ]} used="Closed Won quotes, pricing policy, approval rules" onDone={() => setThought(true)} />
      ) : (
        <>
          <p><Stream text="Up to 10% keeps this job above the margin floor. Westmere asked for 12% to match a competitor; that works, but it needs Renee’s approval. I drafted the reason for her." onDone={() => { setSaid(true); settle() }} /></p>
          {said && <div className="a-reco"><b>Suggested reason:</b> “Match competing bid; multi-site healthcare account with a $2.48M project in flight.”</div>}
          {said && live && <div className="coach-a"><Btn small brand t="q-discount" onClick={() => act('q-discount')}>Apply 12% and add reason</Btn></div>}
        </>
      )}
    </AgentCard>
  )
}

function SlackApproval({ act, settle }: { act: (id: string) => void; settle: () => void }) {
  const arrived = useAfter(1500)
  useEffect(() => { if (arrived) { const t = setTimeout(settle, 400); return () => clearTimeout(t) } }, [arrived, settle])
  return (
    <div className="s-side-phone">
      <SlackCard channel="Approvals">
        {!arrived ? <div className="sl-typing"><span /><span /><span /> Salesforce is posting…</div> : (
          <div className="sl-msg slide">
            <b>Approval requested · Q-00482</b>
            <span>Westmere – Rooftop unit replacement</span>
            <span>Discount 12% (limit 10%) · Total {usd(LINES.reduce((a, l) => a + l.net * l.qty, 0) * 0.88)}</span>
            <span className="sl-reason">Reason (drafted by Agentforce): Match competing bid; multi-site healthcare account with a $2.48M project in flight.</span>
            <span className="muted">Requested by Avery Castellano</span>
            <div className="sl-a"><button className="sl-btn ok" data-t="slack-approve" onClick={() => act('slack-approve')}>Approve</button><button className="sl-btn">Reject</button></div>
          </div>
        )}
      </SlackCard>
      <span className="s-mobile-note">Renee Whitfield · Branch Sales Manager, Tampa</span>
    </div>
  )
}

function Handoff() {
  const p = usePhase([700, 900, 900, 600])
  const nodes = [['Salesforce', 'Closed Won · quote Q-00482'], ['MuleSoft', 'Viewpoint project API'], ['Viewpoint', 'Project created']]
  return (
    <Card title="Integration status" icon="flow">
      <div className="handoff">
        {nodes.map(([n, d], k) => (
          <div key={n} className={`ho-n ${p > k ? 'on' : p === k ? 'cur' : ''}`}>
            <span className="ho-dot">{p > k ? <Util name="check" size={11} color="#fff" /> : p === k ? <Spinner size={12} light /> : null}</span>
            <b>{n}</b><em>{d}</em>
          </div>
        ))}
      </div>
      {p >= 3 && <div className="s-int slide"><Util name="success" size={16} color="#2e844a" /> <b>Project created in Viewpoint ✓</b><span>Job <TypeIn value="24-1187" cps={14} /> · via Viewpoint connector</span></div>}
    </Card>
  )
}

function QuoteGrid({ i, act }: { i: number; act: (id: string) => void }) {
  const lines = i >= 7 ? LINES : []
  const subtotal = LINES.reduce((a, l) => a + l.net * l.qty, 0)
  const disc = i >= 9 ? 0.12 : 0
  const status = i >= 11 ? 'Approved' : i >= 10 ? 'In Review' : 'Draft'
  return (
    <div className="s-page">
      <GlobalHeader app="Revenue Cloud" tabs={['Home', 'Opportunities', 'Quotes', 'Products', 'Approvals']} active="Quotes" />
      <div className="s-body">
        <RecordHeader icon="quotes" object="Quote" title="Q-00482 · Westmere – Rooftop unit replacement"
          fields={[['Account', 'Westmere Regional Medical Center'], ['Opportunity owner', 'Avery Castellano'], ['Status', <span className={`s-status ${status.toLowerCase().replace(' ', '')}`}>{status}</span>], ['Brand', 'Limbach']]}
          actions={<>
            <Btn t="q-browse" onClick={() => act('q-browse')} icon="search">Browse Catalogs</Btn>
            <Btn brand t="q-submit" onClick={() => act('q-submit')}>Submit for Approval</Btn>
            <Btn t="doc-generate" onClick={() => act('doc-generate')} icon="description">Generate Document</Btn>
          </>}
        />
        <Card title={`Quote Lines (${lines.length})`} icon="product">
          {lines.length === 0 ? <div className="s-empty">No line items yet. Use Browse Catalogs to add products.</div> : (
            <table className="s-table">
              <thead><tr><th>Product</th><th>Qty</th><th>List Price</th><th>Net Unit Price</th><th>Total</th></tr></thead>
              <tbody>
                {lines.map((l, k) => (
                  <tr key={l.name} className="s-line-in" style={{ animationDelay: `${i === 7 ? k * 140 : 0}ms` }}>
                    <td>{l.name}</td><td>{l.qty}</td><td>{usd(l.list)}</td>
                    <td>
                      {l.labor ? (
                        <span className="s-net" data-t="q-net" onClick={() => act('q-net')} onMouseEnter={() => act('q-net')}>{usd(l.net)}<Util name="info" size={12} color="#0176d3" /></span>
                      ) : usd(l.net)}
                      {l.labor && i >= 8 && i < 11 && (
                        <div className="s-pop">
                          <b>Price Waterfall · Installation labor</b>
                          <div><span>List price</span><span>{usd(118)}</span></div>
                          <div className="hl"><span>Regional labor adjustment (Tampa)</span><span>+10% · {usd(11.8)}</span></div>
                          <div className="tot"><span>Net unit price</span><span>{usd(129.8)}</span></div>
                          <em>Pricing rule, configured.</em>
                        </div>
                      )}
                    </td>
                    <td>{usd(l.net * l.qty)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {lines.length > 0 && (
            <div className="s-totals">
              <Field label="Discount" value={disc ? '12%' : '0%'} focus={i === 8} warn={disc ? 'Discounts over 10% need manager approval.' : undefined} />
              <div><span>Subtotal</span><b>{i === 7 ? <CountUp to={subtotal} ms={1300} format={usd} /> : usd(subtotal)}</b></div>
              <div><span>Discount</span><b>−{i === 9 ? <CountUp to={subtotal * disc} ms={900} format={usd} /> : usd(subtotal * disc)}</b></div>
              <div className="grand"><span>Total</span><b>{i === 7 || i === 9 ? <CountUp from={i === 9 ? subtotal : 0} to={subtotal * (1 - disc)} ms={1300} format={usd} /> : usd(subtotal * (1 - disc))}</b></div>
            </div>
          )}
        </Card>
        </div>
      {i >= 10 && i < 11 && <Toast kind="info">Quote submitted for approval to Renee Whitfield.</Toast>}
      {i === 11 && <Toast>Quote approved by the sales manager.</Toast>}
    </div>
  )
}

function CatalogBody({ act }: { act: (id: string) => void }) {
  const loaded = useAfter(800)
  return (
    <div className="s-catalog">
      <div className="s-cat-side"><b>Limbach catalog</b><span className="on">HVAC · Rooftop</span><span>Chillers</span><span>Boilers</span><span>Controls</span><span>Service agreements</span></div>
      {!loaded ? <div className="s-cat-grid">{[0, 1, 2, 3].map((k) => <div key={k} className="s-prod"><Skeleton rows={3} /></div>)}</div> : (
        <Stagger className="s-cat-grid" gap={110}>
          {[['Rooftop unit replacement', 'Unit, crane lift, rigging, removal and disposal'], ['Rooftop unit repair', 'Diagnosis and parts'], ['Economizer retrofit', 'Damper and controls'], ['Preventive maintenance', 'Quarterly visit']].map(([n, d], k) => (
            <div key={n} className="s-prod">
              <Std name="product" size={28} /><b>{n}</b><span>{d}</span>
              {k === 0 ? <Btn small t="q-configure" onClick={() => act('q-configure')}>Configure</Btn> : <Btn small>Add</Btn>}
            </div>
          ))}
        </Stagger>
      )}
    </div>
  )
}

function PdfBody({ settle }: { settle: () => void }) {
  const [ready, setReady] = useState(false)
  useEffect(() => { if (ready) { const t = setTimeout(settle, 900); return () => clearTimeout(t) } }, [ready, settle])
  if (!ready) return <div className="pdf-gen"><TimedProgress ms={2800} labels={['Merging 5 quote lines…', 'Applying the Limbach template…', 'Rendering PDF…', 'Attached to quote Q-00482']} onDone={() => setReady(true)} /></div>
  const total = LINES.reduce((a, l) => a + l.net * l.qty, 0) * 0.88
  return (
    <div className="s-pdf slide">
      <div className="pdf-h"><img src={asset('brand/limbach/limbach-logo-black.svg')} alt="Limbach" /><div><b>Proposal Q-00482</b><span>Tampa branch</span></div></div>
      <div className="pdf-to"><b>Prepared for</b> Jordan Pell, Director of Facilities · Westmere Regional Medical Center</div>
      <table className="s-table"><tbody>{LINES.map((l) => <tr key={l.name}><td>{l.name}</td><td>{l.qty}</td><td>{usd(l.net * l.qty)}</td></tr>)}</tbody></table>
      <div className="pdf-tot">Total (12% discount applied) <b>{usd(total)}</b></div>
      <div className="pdf-f">Limbach · Proposal</div>
    </div>
  )
}

export default function QuoteDemo({ autopilot, onNext }: { autopilot?: boolean; onNext?: () => void }) {
  const steps = useMemo(() => QUOTE_STEPS, [])
  return (
    <DemoShell zone="sales" title="Quote by lunch" steps={steps} autopilot={autopilot} onNext={onNext} startChip="On the roof" screenOf={(i) => (i === 0 ? 'phone' : i === 1 ? 'kanban' : i <= 13 ? 'quote' : 'opp')}
      pass={{ goal: 'The goal: quotes in under a day.', jab: 'This is Lightning.', ask: 'Send us one recent quote. We’ll rebuild it in Salesforce, live.' }}>
      {({ i, act, settle }) => {
        if (i === 0) return (
          <div className="s-mobile-stage">
            <Phone time="8:42">
              <div className="m-h"><Util name="back" size={14} color="#0176d3" /> <b>New Opportunity</b></div>
              <div className="m-f">
                <Field label="Account" value="Westmere Regional Medical Center" />
                <Field label="Opportunity Name" value="Westmere – Rooftop unit replacement" />
                <Field label="Record Type" value="Service Job" />
                <Field label="Stage" value="Qualification" />
                <Field label="Close Date" value="Next week" />
                <Field label="Notes" focus value={<TypeIn value="RTU-4 short-cycling. Replace like-for-like, 15 ton." cps={30} delay={600} onDone={settle} />} />
              </div>
              <div className="m-a"><Btn brand t="m-save" onClick={() => act('m-save')}>Save</Btn></div>
            </Phone>
            <div className="s-mobile-note"><Util name="salesforce1" size={16} color="#0176d3" /> Salesforce mobile app · captured on site</div>
          </div>
        )
        if (i === 1) return <Kanban act={act} />
        if (i >= 2 && i <= 11) return (
          <>
            <QuoteGrid i={i} act={act} />
            {i >= 3 && i <= 6 && (
              <Modal wide title={i === 3 ? 'Browse Catalogs · Quote Q-00482' : 'Product Configurator · Rooftop unit replacement'}
                footer={i >= 4 ? <><Btn>Cancel</Btn><Btn brand t="q-save" onClick={() => act('q-save')}>Save</Btn></> : undefined}>
                {i === 3 ? (
                  <CatalogBody act={act} />
                ) : (
                  <div className="s-config">
                    <div>
                      <Field label="Tonnage" t="q-tonnage" onClick={() => act('q-tonnage')} focus={i === 4} value={<span>{i >= 6 ? '15 ton' : 'Select…'} <Util name="chevrondown" size={10} color="#747474" /></span>} />
                      {i === 5 && (
                        <div className="s-listbox">
                          {['7.5 ton', '10 ton', '12.5 ton', '15 ton', '20 ton'].map((x) => (
                            <div key={x} className={x === '15 ton' ? 'hl' : ''} data-t={x === '15 ton' ? 'q-size' : undefined} onClick={() => x === '15 ton' && act('q-size')}>{x}</div>
                          ))}
                        </div>
                      )}
                      <Field label="Voltage" value="460V / 3-phase" />
                      <Field label="Curb adapter" value="Included" />
                    </div>
                    <div className="s-bundle">
                      <b>Included with the unit</b>
                      {['Crane lift & rigging', 'Removal & disposal', 'Installation labor', 'Controls & start-up'].map((x) => <span key={x}><Util name="check" size={12} color="#2e844a" /> {x}</span>)}
                    </div>
                  </div>
                )}
              </Modal>
            )}
            {i === 8 && <div className="coach-dock"><DealCoach live settle={settle} act={act} /></div>}
            {i === 10 && <SlackApproval act={act} settle={settle} />}
          </>
        )
        if (i === 12 || i === 13) return (
          <>
            <QuoteGrid i={11} act={act} />
            <Modal wide title={i === 12 ? 'Generate Document · choose a template' : 'Preview · Q-00482.pdf'}
              footer={i === 13 ? <><Btn>Download</Btn><Btn brand t="doc-send" onClick={() => act('doc-send')} icon="send">Send</Btn></> : undefined}>
              {i === 12 ? (
                <div className="s-templates">
                  {[['Limbach', 'brand/limbach/limbach-logo-black.svg'], ['Harper Limbach', 'brand/harper/harper_logo_black.svg'], ['Industrial Air', 'brand/industrial-air/industrial_air_logo_black.png']].map(([n, l]) => (
                    <button key={n} className={`s-tpl ${n === 'Limbach' ? 'hl' : ''}`} data-t={n === 'Limbach' ? 'doc-template' : undefined} onClick={() => n === 'Limbach' && act('doc-template')}>
                      <img src={asset(l)} alt={n} /><b>{n} proposal</b><span>Branch and brand template</span>
                    </button>
                  ))}
                </div>
              ) : (
                <PdfBody settle={settle} />
              )}
            </Modal>
          </>
        )
        // i >= 14: next morning
        return (
          <div className="s-page">
            <GlobalHeader app="Sales" tabs={['Home', 'Opportunities', 'Quotes', 'Accounts', 'Reports']} active="Opportunities" />
            <div className="s-body">
              <RecordHeader icon="opportunity" object="Opportunity" title="Westmere – Rooftop unit replacement"
                fields={[['Account', 'Westmere Regional Medical Center'], ['Amount', '$46,482.30'], ['Record Type', 'Service Job'], ['Owner', 'Avery Castellano']]} />
              <div className="s-card s-path-card">
                <Path stages={['Qualification', 'Needs Analysis', 'Proposal', 'Negotiation', 'Closed']} current={i >= 15 ? 5 : 3} won={i >= 15} />
                {i < 15 ? <Btn brand t="won" onClick={() => act('won')}>Mark as Closed Won</Btn> : <span className="s-won"><Util name="success" size={16} color="#2e844a" /> Closed Won</span>}
              </div>
              {i >= 15 && (
                <div className="s-grid2">
                  <Handoff />
                  <SlackCard channel="#shared-services">
                    <div className="sl-msg"><b>Won: Westmere – Rooftop unit replacement</b><span>Viewpoint job 24-1187 created. Crew scheduling can start.</span></div>
                  </SlackCard>
                </div>
              )}
            </div>
          </div>
        )
      }}
    </DemoShell>
  )
}
