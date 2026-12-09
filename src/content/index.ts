import site from './site.json'
import floorsRaw from './floors.json'
import systems from './systems.json'
import value from './value.json'
import leaks from './leaks.json'
import roadmap from './roadmap.json'
import team from './team.json'
import tryit from './tryit.json'
import reelsRaw from './reels.json'
import company from './company.json'

export { site, systems, value, leaks, roadmap, team, tryit, company }

export type FloorId = 'marketing' | 'sales' | 'service' | 'integration'
export type BadgeType = 'public' | 'stated' | 'modeled' | 'illustrative' | 'ourMath' | 'sfEstimate' | 'customerStory' | 'pending'

export const floors = floorsRaw as Record<FloorId, any>
export const reels = reelsRaw as any[]
export const reelById = (id: string) => reels.find((r) => r.id === id)
export const media = (p: string) => `${import.meta.env.BASE_URL}video/${p}`
export const asset = (p: string) => `${import.meta.env.BASE_URL}${p.replace(/^\//, '')}`

/** Job-site zones: same keys and routes as the current site, new places on the Westmere job site. */
export type Zone = {
  id: FloorId
  key: string
  place: string
  where: string
  team: string
  system: string
  accent: string
  accentVar: string
  demo: string
  checks: string[]
  clock: string
  blurb: string
}

export const ZONES: Zone[] = [
  {
    id: 'marketing', key: 'L', place: 'The Lobby', where: 'Facilities office, main lobby', team: 'Marketing',
    system: 'System 01 · Marketing', accent: '#D0DC14', accentVar: 'var(--lime)', demo: 'lead',
    checks: ['Inquiry captured', 'Lead scored', 'Routed to branch', 'Campaign launched', 'Every brand live & healthy', 'Revenue credited'],
    clock: 'Weeks earlier', blurb: "Jordan Pell's chiller-assessment request leaves the facilities office and finds the right branch on its own.",
  },
  {
    id: 'sales', key: '2', place: 'The Roof', where: 'Patient tower roof, rooftop unit RTU-4', team: 'Sales & quoting',
    system: 'System 02 · Sales & Quoting', accent: '#00A854', accentVar: 'var(--green)', demo: 'quote',
    checks: ['Job captured on site', 'One pipeline', 'Priced from one catalog', 'Approved in minutes', 'On-brand proposal', 'Handed to Viewpoint'],
    clock: '8:42 AM', blurb: 'A failing rooftop unit becomes a sent, on-brand quote before lunch.',
  },
  {
    id: 'service', key: 'B', place: 'The Mechanical Room', where: 'Basement central plant', team: 'Service & field service',
    system: 'System 03 · Field Service', accent: '#00B0BC', accentVar: 'var(--teal)', demo: 'nosignal',
    checks: ['Urgent call covered', 'Customer informed', 'Tech briefed', 'Works with no signal', 'Asset documented', 'Extra repair quoted on site', 'Approved before the truck leaves', 'Labor posted to Viewpoint'],
    clock: '6:42 AM', blurb: 'No bars underground. The work still counts, and the hours still reach Viewpoint.',
  },
  {
    id: 'integration', key: 'C', place: 'The Controls Room', where: 'Limbach job trailer', team: 'Integration & trust',
    system: 'System 04 · Integration & Trust', accent: '#3B9BFF', accentVar: 'var(--sf)', demo: 'controls',
    checks: ['Systems connected', 'One platform', 'Integrations monitored', 'Account 360', 'Acquisition onboarded', 'Trust verified', 'Works where you work'],
    clock: 'All day', blurb: 'One login, monitored integrations, and one record for the whole job.',
  },
]
export const zoneById = (id: string) => ZONES.find((z) => z.id === id)!
export const TOTAL_CHECKS = ZONES.reduce((n, z) => n + z.checks.length, 0)
export const checkId = (zone: FloorId, i: number) => `${zone}:${i}`

/** Current Limbach location map (limbachinc.com, accessed Dec 9, 2026). Cities only. */
export const OFFICES = {
  source: 'limbachinc.com, Location Map (accessed Dec 9, 2026)',
  items: [
    { city: 'Tampa', state: 'FL', lat: 27.96, lng: -82.53, hq: true },
    { city: 'Lake Mary', state: 'FL', lat: 28.77, lng: -81.35 },
    { city: 'Boynton Beach', state: 'FL', lat: 26.55, lng: -80.08 },
    { city: 'Chattanooga', state: 'TN', lat: 35.01, lng: -85.29 },
    { city: 'Franklin', state: 'TN', lat: 35.95, lng: -86.81 },
    { city: 'Owensboro', state: 'KY', lat: 37.73, lng: -87.16 },
    { city: 'Frisco', state: 'TX', lat: 33.15, lng: -96.82 },
    { city: 'Columbus', state: 'OH', lat: 39.98, lng: -82.99 },
    { city: 'Athens', state: 'OH', lat: 39.31, lng: -81.98 },
    { city: 'Warrendale', state: 'PA', lat: 40.65, lng: -80.08 },
    { city: 'Warrington', state: 'PA', lat: 40.22, lng: -75.14 },
    { city: 'Princeton', state: 'NJ', lat: 40.35, lng: -74.66 },
    { city: 'Burtonsville', state: 'MD', lat: 39.11, lng: -76.93 },
    { city: 'Burlington', state: 'MA', lat: 42.5, lng: -71.19 },
    { city: 'Pontiac', state: 'MI', lat: 42.65, lng: -83.25 },
    { city: 'Detroit', state: 'MI', lat: 42.33, lng: -83.05 },
    { city: 'Lansing', state: 'MI', lat: 42.73, lng: -84.56 },
    { city: 'Grand Rapids', state: 'MI', lat: 42.99, lng: -85.67 },
    { city: 'Madison', state: 'WI', lat: 43.07, lng: -89.38 },
  ],
}

export const BADGE_LABEL: Record<string, string> = { ...(site as any).badges }

/** Fill "{n}"-style tokens. */
export const fmt = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''))

export const FICTION_LINE = 'This site is an illustration. Westmere Regional Medical Center, its people and records are fictional.'
