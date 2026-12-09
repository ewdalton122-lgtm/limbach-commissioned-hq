import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'

// Keep camera flights on real time even when frames are slow.
gsap.ticker.lagSmoothing(0)
import { G, ZU } from './materials'
import { useStore, type Focus } from '../store'
import { leaksFor } from './Hotspots'
import type { FloorId } from '../content'

export const VIEWS: Record<Focus, { pos: [number, number, number]; target: [number, number, number] }> = {
  home: { pos: [118, 66, 152], target: [-4, 2, -3] },
  marketing: { pos: [-42, 17, 60], target: [-14, 3, 10] },
  sales: { pos: [38, 55, 28], target: [0, 33, -13] },
  service: { pos: [-2, -1, 54], target: [-9, -4.5, 11] },
  integration: { pos: [-22, 15, 36], target: [-46, 2.5, 2] },
  plant: { pos: [72, 32, 40], target: [34, 6, -4] },
  riser: { pos: [44, 22, 34], target: [14, 12, -6] },
  foundation: { pos: [24, -3, 64], target: [0, -11, 12] },
  cto: { pos: [-70, 20, -30], target: [-46, 2.5, 1] },
}

/** Camera: orbit + GSAP flights between views. Panel offset shifts the subject left of a right-side panel. */
export function Rig() {
  const focus = useStore((s) => s.focus)
  const intro = useStore((s) => s.intro)
  const reduced = useStore((s) => s.reducedMotion)
  const controls = useRef<any>(null)
  const { camera } = useThree()
  useEffect(() => { controls.current?.target.set(-2, 6, -4); (window as any).__rig = { camera, controls: controls.current } }, [camera])
  useEffect(() => {
    if (intro !== 'done' || !controls.current) return
    const v = VIEWS[focus]
    const c = controls.current
    const d = reduced ? 0.01 : 1.6
    gsap.to(camera.position, { x: v.pos[0], y: v.pos[1], z: v.pos[2], duration: d, ease: 'power3.inOut', overwrite: true })
    gsap.to(c.target, { x: v.target[0], y: v.target[1], z: v.target[2], duration: d, ease: 'power3.inOut', overwrite: true, onUpdate: () => c.update() })
  }, [focus, intro, camera, reduced])
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enabled={intro === 'done'}
      enableDamping
      dampingFactor={0.08}
      minDistance={12}
      maxDistance={260}
      maxPolarAngle={Math.PI * 0.52}
    />
  )
}

/** Panel offset: shift the projection so the subject sits left of an open side panel. */
export function ViewOffset() {
  const { camera, size } = useThree()
  const panel = useStore((s) => (s.focus !== 'home' ? 1 : 0))
  const intro = useStore((s) => s.intro)
  const cur = useRef(0)
  useFrame((_, dt) => {
    const want = CAPTURE ? 0 : size.width <= 900 ? 0 : panel ? Math.min(380, size.width * 0.26) : intro === 'done' ? -Math.min(60, size.width * 0.035) : 0
    cur.current += (want - cur.current) * Math.min(1, dt * 3)
    const cam = camera as THREE.PerspectiveCamera
    if (Math.abs(cur.current) < 0.5) { if (cam.view) cam.clearViewOffset(); return }
    cam.setViewOffset(size.width, size.height, cur.current, 0, size.width, size.height)
  })
  return null
}

const LEAK_WORLD: Record<string, [number, number, number]> = {
  marketing: [-16, 4, 11], sales: [5, 36, -11], service: [-9, -5, 13], integration: [-46, 2.5, 2.5],
}

const FORCE3D = typeof window !== 'undefined' && /force3d/.test(window.location.href)
export const CAPTURE = typeof window !== 'undefined' && /capture/.test(window.location.href)

/** Drives shared shader uniforms from the store each frame, and watches frame rate. */
export function Driver() {
  const { gl, size } = useThree()
  const perf = useRef({ t: 0, n: 0, checked: 0 })
  useFrame(({ clock }, dt) => {
    // Frame-rate watch: step quality down on slow machines, fall back to the drawing on very slow ones.
    const p = perf.current
    p.t += dt; p.n++
    if (p.t > 2.5 && p.checked < 3) {
      const fps = p.n / p.t
      const st = useStore.getState()
      if (fps < 24 && st.quality === 'high' && !FORCE3D) st.setQuality('low')
      if (fps < 5 && p.checked >= 1 && !FORCE3D) st.setLite(true)
      p.t = 0; p.n = 0; p.checked++
    }
    const s = useStore.getState()
    const k = Math.min(1, dt * 2.5)
    G.uTime.value = clock.elapsedTime
    G.uThermal.value += ((s.mode === 'leaks' ? 1 : 0) - G.uThermal.value) * k
    G.uCommission.value += ((s.mode === 'commissioned' ? 1 : 0) - G.uCommission.value) * k
    G.uXray.value += ((s.xray ? 1 : 0) - G.uXray.value) * k
    G.uDay.value = THREE.MathUtils.clamp((s.hour - 6) / 6, 0, 1)
    G.uStartup.value += (s.startup - G.uStartup.value) * k
    const dpr = gl.getPixelRatio()
    G.uLensOn.value += ((s.lensOn ? 1 : 0) - G.uLensOn.value) * Math.min(1, dt * 8)
    G.uLens.value.set(s.lens.x * dpr, (size.height - s.lens.y) * dpr, s.lens.r * dpr)
    // heat sources: zones with leaks, hotter in "today"/leaks modes
    const ids: FloorId[] = ['marketing', 'sales', 'service', 'integration']
    ids.forEach((id, i) => {
      const p = LEAK_WORLD[id]
      const intensity = leaksFor(id).length ? 1 - G.uCommission.value * 0.85 : 0
      G.uLeaks.value[i].set(p[0], p[1], p[2], intensity)
    })
    G.uLeaks.value[4].set(14.2, 2, -6.6, 0.7 * (1 - G.uCommission.value))
    G.uLeaks.value[5].set(14.2, 30, -6.6, 0.6 * (1 - G.uCommission.value))
    G.uLeaks.value[6].set(-8, -3, 15, 0.8 * (1 - G.uCommission.value))
    G.uLeaks.value[7].set(34, 3, -4, 0.35 * (1 - G.uCommission.value))
    // focus dimming
    const f = s.focus
    for (const key of Object.keys(ZU)) {
      const want = f === 'home' || f === key || key === 'riser' || key === 'foundation' || (f === 'cto' && key === 'integration') ? 1 : key === 'site' ? 0.7 : 0.45
      ZU[key].dim.value += (want - ZU[key].dim.value) * k
    }
  })
  return null
}
