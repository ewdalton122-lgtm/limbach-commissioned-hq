/** The reel walls built into the site: one per level, each on that level's own face. */
export type ScreenDef = { zone: string; reel: string; p: [number, number, number]; rotY: number; w: number; h: number; label: string }

export const SCREENS: Record<string, ScreenDef> = {
  sales: { zone: 'sales', reel: 'r2', p: [0, 26.4, -5.66], rotY: 0, w: 20.4, h: 11.475, label: '2 \u00b7 THE ROOF \u00b7 SALES & QUOTING' },
  marketing: { zone: 'marketing', reel: 'r1', p: [-15.1, 4.6, 14.34], rotY: 0, w: 10.4, h: 5.85, label: 'L \u00b7 THE LOBBY \u00b7 MARKETING' },
  service: { zone: 'service', reel: 'r3', p: [-4.8, -4.0, 16.8], rotY: 0.15, w: 8.9, h: 5.0, label: 'B \u00b7 MECHANICAL ROOM' },
  integration: { zone: 'integration', reel: 'r4', p: [-51.6, 8.0, 5.24], rotY: 0, w: 8.6, h: 4.84, label: 'C \u00b7 CONTROLS ROOM' },
}

/** Camera position that puts a screen edge-to-edge in the viewport (a touch of margin), looking straight at it. */
export function diveView(s: ScreenDef, aspect: number, fovDeg = 34, fill = 0.92) {
  const t = Math.tan((fovDeg * Math.PI) / 360)
  const railH = Math.max(0.9, s.w * 0.07)
  const h = s.h + railH * 0.6
  const d = Math.max(h / 2 / t, s.w / 2 / (t * aspect)) / fill
  const n = [Math.sin(s.rotY), 0, Math.cos(s.rotY)]
  return { pos: [s.p[0] + n[0] * d, s.p[1] - railH * 0.3, s.p[2] + n[2] * d] as [number, number, number], target: [s.p[0], s.p[1] - railH * 0.3, s.p[2]] as [number, number, number] }
}
