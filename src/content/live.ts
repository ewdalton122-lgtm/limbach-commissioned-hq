import type { FloorId } from './index'

/**
 * Live Salesforce demo org (presenter-only). Opening a link needs a login to the org;
 * customers using the public site never see these unless presenter mode is on.
 */
export const LIVE_ORG = 'https://trailsignup-532613796e235b.my.salesforce.com'
const APP = '06mg800000E6zNJAAZ' // Limbach Commissioned app
const inApp = (p: string) => `${LIVE_ORG}/lightning/app/${APP}${p}`

export type LiveLink = { label: string; href: string; note: string }

export const LIVE: Record<FloorId, { intro: string; links: LiveLink[] }> = {
  marketing: {
    intro: 'Run Follow the lead for real, in the Limbach app.',
    links: [
      { label: 'Avery’s home · your day', href: inApp('/home'), note: 'Agentforce builds the day on the Limbach home page: the Chiller 2 alarm, Jordan Pell’s inquiry, the open deals. Log in as Avery to see hers.' },
      { label: 'Jordan Pell lead · fit explained', href: inApp('/r/Lead/00Qg800000MwR1ZEAV/view'), note: 'Agentforce shows its reasoning, the weighted factors and why the lead is an A, with a recommended next step.' },
      { label: 'Tampa Branch Leads queue', href: inApp('/o/Lead/list?filterName=00Bg800000ZTrXpEAL'), note: 'Jordan Pell’s chiller-assessment inquiry waits here. Accept it (or change owner) to give it to Avery.' },
      { label: 'Campaign · Q1 Chiller Replacement — Healthcare', href: inApp('/r/Campaign/701g800001MphU2AAJ/view'), note: 'Jordan is a member who responded. This is the campaign that gets the credit.' },
      { label: 'Marketing app (Agentic Campaigns)', href: `${LIVE_ORG}/lightning/app/06mg800000Bll22AAB`, note: 'Optional: draft a campaign from one sentence with Campaign Agent.' },
      { label: 'Close the project', href: inApp('/r/Opportunity/006g800000CYCavAAH/view'), note: 'Convert the lead into the existing Westmere account, contact and this opportunity, then mark it Closed Won.' },
      { label: 'Marketing attribution dashboard', href: `${LIVE_ORG}/lightning/r/Dashboard/01Zg8000005JY4jEAG/view`, note: 'Refresh: Closed Won revenue now shows against the campaign. The report stops saying zero.' },
    ],
  },
  sales: {
    intro: 'Quote by lunch, live in Revenue Cloud. Log in as Avery Castellano for the approval step.',
    links: [
      { label: 'Deal Coach · rooftop unit', href: inApp('/r/Opportunity/006g800000CYCawAAH/view'), note: 'Agentforce Deal Coach on the opportunity: how far the discount can go before it needs Renee’s approval, and a suggested reason.' },
      { label: 'Limbach Pipeline', href: inApp('/o/Opportunity/list?filterName=00Bg800000ZU1iTEAT'), note: 'Switch the view to Kanban. Service Jobs and Projects in one pipeline; drag a card to the next stage.' },
      { label: 'Westmere – Rooftop unit replacement', href: inApp('/r/Opportunity/006g800000CYCawAAH/view'), note: 'Create a quote on the Limbach Price Book, then Browse Catalogs → Limbach Catalog and add the unit, crane lift, removal, labor and controls.' },
      { label: 'Discount and approval', href: inApp('/r/Opportunity/006g800000CYCawAAH/view'), note: 'Add a 12% line discount, then Submit for Approval. As Avery, it routes to Renee Whitfield, her manager.' },
      { label: 'Closed Won → Viewpoint', href: inApp('/r/Opportunity/006g800000CYCawAAH/view'), note: 'Mark Closed Won. Viewpoint Status flips to “Project created in Viewpoint” with a job number (shown as status).' },
    ],
  },
  service: {
    intro: 'No signal, live in Field Service. Wes Darrow is the chiller-certified tech in the Limbach · Tampa Branch territory.',
    links: [
      { label: 'Chiller 2 work order · pre-work brief', href: inApp('/r/WorkOrder/0WOg8000001FO6HGAW/view'), note: 'Agentforce reads the alarm, CH-2’s history and age, and writes the technician’s brief on the record.' },
      { label: 'Field Service app (dispatcher console)', href: `${LIVE_ORG}/lightning/app/06mg800000Bll2TAAR`, note: 'Pick the Limbach · Tampa Branch territory. The Chiller 2 alarm is unscheduled; schedule it to Wes Darrow.' },
      { label: 'Chiller CH-2 asset', href: inApp('/r/Asset/02ig80000031rWnAAI/view'), note: '22 years old, with three past visits. This is the history Wes sees on the way.' },
      { label: 'Westmere account (service history)', href: inApp('/r/Account/001g800001MphTxAAJ/view'), note: 'Open the Chiller 2 alarm work order from Service Requests. Completing it flips Viewpoint Labor Status to “Labor posted to Viewpoint”.' },
      { label: 'Field Service mobile', href: `${LIVE_ORG}/lightning/app/06mg800000Bll2TAAR`, note: 'On a phone, log in to the Field Service app as Wes and turn on airplane mode to show offline work syncing later.' },
    ],
  },
  integration: {
    intro: 'Keep it running, live: one login, Account 360, an acquisition import and the trust check.',
    links: [
      { label: 'Account Pulse · Westmere', href: inApp('/r/Account/001g800001MphTxAAJ/view'), note: 'Agentforce summarizes what changed this week from Viewpoint work orders, deals and field visits, with a sentiment signal.' },
      { label: 'Account 360 · Westmere', href: inApp('/r/Account/001g800001MphTxAAJ/view'), note: 'Limbach & Viewpoint section, Viewpoint work orders, opportunities, field visits and assets on one record.' },
      { label: 'Data Import Wizard', href: `${LIVE_ORG}/lightning/setup/DataManagementDataImporter/home`, note: 'Import Accounts and Contacts from the Kestrel Ridge file below. Map Brand → Account: Brand.' },
      { label: 'Download the Kestrel Ridge customer file', href: `${import.meta.env.BASE_URL}live/kestrel_ridge_customers.csv`, note: '24 demo customer sites, brand Kestrel Ridge Mechanical. The reset script removes them afterwards.' },
      { label: 'Cypress Point Labs – Rooftop unit replacement', href: inApp('/r/Opportunity/006g800000CYCb0AAH/view'), note: 'A Kestrel Ridge customer on the same platform. Close it won to show the Viewpoint hand-off status.' },
      { label: 'Security Center', href: `${LIVE_ORG}/lightning/app/06mg800000BlpARAAZ`, note: 'The real health check score for this org. Report exports over 10,000 rows ask for identity verification; blocking them needs Shield or Event Monitoring.' },
    ],
  },
}

export const LIVE_RESET = 'Before each meeting, run the reset script in the org project (bash reset_demo.sh). It clears quotes and imported Kestrel accounts and puts the lead, opportunities and chiller alarm back to their starting state.'

const KEY = 'westmere-presenter'
/** Presenter mode: turn on with ?presenter (or #/…?presenter), off with ?presenter=off. */
export function isPresenter() {
  if (typeof window === 'undefined') return false
  const all = window.location.search + window.location.hash
  const m = all.match(/[?&]presenter(=([a-z]+))?/i)
  if (m) localStorage.setItem(KEY, m[2] === 'off' ? '0' : '1')
  return localStorage.getItem(KEY) === '1'
}
