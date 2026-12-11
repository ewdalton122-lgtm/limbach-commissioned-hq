import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { TOTAL_CHECKS, ZONES, type FloorId } from './content'

export type Mode = 'today' | 'leaks' | 'commissioned'
export type Focus = 'home' | 'plant' | 'riser' | 'foundation' | 'cto' | FloorId
export type Intro = 'map' | 'dive' | 'reveal' | 'done'

type State = {
  intro: Intro
  mode: Mode
  lensOn: boolean
  lens: { x: number; y: number; r: number }
  xray: boolean
  hour: number
  focus: Focus
  checks: Record<string, true>
  forceBuilt: boolean
  startup: number // 0..1 startup sequence progress
  sound: boolean
  quality: 'high' | 'low'
  reducedMotion: boolean
  hovered: string | null
  /** inside a zone's room: the camera dives into that zone's reel wall */
  room: boolean
  setRoom: (b: boolean) => void
  /** drawing view instead of live 3D; never remembered across visits */
  lite: boolean
  liteAuto: boolean
  setLite: (b: boolean, why?: 'auto' | 'user') => void
  setIntro: (i: Intro) => void
  setMode: (m: Mode) => void
  setLensOn: (b: boolean) => void
  setLens: (l: Partial<State['lens']>) => void
  setXray: (b: boolean) => void
  setHour: (h: number) => void
  setFocus: (f: Focus) => void
  addCheck: (id: string) => void
  resetChecks: (prefix?: string) => void
  setForceBuilt: (b: boolean) => void
  setStartup: (n: number) => void
  setSound: (b: boolean) => void
  setQuality: (q: 'high' | 'low') => void
  setHovered: (h: string | null) => void
}

const prefersReduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export const useStore = create<State>()(
  persist(
    (set) => ({
      intro: 'map',
      mode: 'commissioned',
      lensOn: false,
      lens: { x: -999, y: -999, r: 150 },
      xray: false,
      hour: 9.5,
      focus: 'home',
      checks: {},
      forceBuilt: false,
      startup: 0,
      sound: false,
      quality: 'high',
      reducedMotion: !!prefersReduced,
      hovered: null,
      room: false,
      setRoom: (room) => set({ room }),
      lite: false,
      liteAuto: false,
      setLite: (lite, why = 'user') => set({ lite, liteAuto: lite && why === 'auto' }),
      setIntro: (intro) => set({ intro }),
      setMode: (mode) => set({ mode }),
      setLensOn: (lensOn) => set({ lensOn }),
      setLens: (l) => set((s) => ({ lens: { ...s.lens, ...l } })),
      setXray: (xray) => set({ xray }),
      setHour: (hour) => set({ hour }),
      setFocus: (focus) => set({ focus }),
      addCheck: (id) => set((s) => (s.checks[id] ? s : { checks: { ...s.checks, [id]: true } })),
      resetChecks: (prefix) =>
        set((s) => ({
          checks: prefix ? Object.fromEntries(Object.entries(s.checks).filter(([k]) => !k.startsWith(prefix))) as Record<string, true> : {},
          startup: 0,
        })),
      setForceBuilt: (forceBuilt) => set({ forceBuilt }),
      setStartup: (startup) => set({ startup }),
      setSound: (sound) => set({ sound }),
      setQuality: (quality) => set({ quality }),
      setHovered: (hovered) => set({ hovered }),
    }),
    {
      name: 'westmere-commissioned',
      // Drawing view is no longer remembered: a saved "lite" from an earlier visit kept the live 3D, reels and Present camera off for good.
      version: 2,
      partialize: (s) => ({ checks: s.checks, sound: s.sound }),
      migrate: (old: any) => ({ checks: old?.checks || {}, sound: !!old?.sound }) as any,
      merge: (p: any, cur) => ({ ...cur, checks: p?.checks || {}, sound: !!p?.sound }),
    },
  ),
)

export const useProgress = () => {
  const checks = useStore((s) => s.checks)
  const force = useStore((s) => s.forceBuilt)
  const done = Object.keys(checks).length
  return { done: force ? TOTAL_CHECKS : Math.min(done, TOTAL_CHECKS), total: TOTAL_CHECKS }
}

export const zoneDone = (checks: Record<string, true>, id: FloorId) => {
  const z = ZONES.find((x) => x.id === id)!
  return z.checks.every((_, i) => checks[`${id}:${i}`])
}
export const zoneCount = (checks: Record<string, true>, id: FloorId) => {
  const z = ZONES.find((x) => x.id === id)!
  return z.checks.filter((_, i) => checks[`${id}:${i}`]).length
}

if (typeof window !== 'undefined') (window as any).__store = useStore
