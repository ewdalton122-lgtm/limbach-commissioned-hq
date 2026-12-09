import { create } from 'zustand'

/** The 3-minute tour, rebuilt as a camera tour across the job site. */
export type TourStop = { id: string; focus: string; route: string; mode?: 'today' | 'leaks' | 'commissioned'; xray?: boolean; title: string; body: string }

export const TOUR: TourStop[] = [
  { id: 'welcome', focus: 'home', route: '/', mode: 'commissioned', title: 'Welcome to Limbach, Commissioned.', body: 'Limbach commissions the systems that keep buildings running. This site does the same for the systems that keep Limbach running.' },
  { id: 'site', focus: 'home', route: '/', title: 'This job site is Limbach.', body: 'Westmere Regional Medical Center is a fictional hospital in the Tampa branch’s territory. Every Limbach team touches this one job: the Lobby is Marketing, the Roof is Sales, the Mechanical Room is Service, and the job trailer is the Controls Room.' },
  { id: 'riser', focus: 'riser', route: '/', xray: true, title: 'Salesforce platform + MuleSoft + Data 360', body: 'The riser. One connected platform every team taps into, wired to Viewpoint through MuleSoft. Under the site, the same tunnel carries chilled water and data.' },
  { id: 'foundation', focus: 'foundation', route: '/', xray: false, title: 'Viewpoint Vista · system of record', body: 'The foundation. Viewpoint Vista stays the system of record, and every system stands on it.' },
  { id: 'today', focus: 'home', route: '/', mode: 'today', title: 'Today', body: 'How work moves between Limbach’s systems now. Packets stall where a handoff breaks.' },
  { id: 'leaks', focus: 'home', route: '/', mode: 'leaks', title: 'Where work leaks', body: 'Each hot spot is a handoff that loses time. Drag the thermal lens anywhere, or hover a hot spot to read it.' },
  { id: 'commissioned', focus: 'home', route: '/', mode: 'commissioned', title: 'Commissioned', body: 'The same work on one connected platform. Every handoff connects, and Viewpoint stays.' },
  { id: 'lobby', focus: 'marketing', route: '/marketing', title: 'The Lobby · Marketing', body: 'A hospital facilities director asks for a chiller assessment on the website. Nobody has to be the switchboard.' },
  { id: 'roof', focus: 'sales', route: '/sales', title: 'The Roof · Sales & quoting', body: 'A failing rooftop unit becomes a sent, on-brand quote before lunch.' },
  { id: 'basement', focus: 'service', route: '/service', title: 'The Mechanical Room · Service', body: 'No signal down here. The work still has to count, and the hours still reach Viewpoint.' },
  { id: 'trailer', focus: 'integration', route: '/integration', title: 'The Controls Room · Integration & trust', body: 'One login, monitored integrations, and one record for the whole job. Viewpoint stays.' },
  { id: 'plant', focus: 'plant', route: '/', title: 'The new central plant', body: 'Every check you pass in a demo adds a piece. At 27 of 27, the plant starts up and Westmere is commissioned.' },
]

type T = { on: boolean; i: number; set: (p: Partial<T>) => void }
export const useTour = create<T>((set) => ({ on: false, i: 0, set: (p) => set(p) }))
export const startTour = () => useTour.getState().set({ on: true, i: 0 })
