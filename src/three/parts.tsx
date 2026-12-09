import { useMemo } from 'react'
import * as THREE from 'three'
import { edgeMaterial, glassMaterial } from './materials'

const boxGeo = new THREE.BoxGeometry(1, 1, 1)
const boxEdges = new THREE.EdgesGeometry(boxGeo)
const cylCache = new Map<string, { g: THREE.BufferGeometry; e: THREE.BufferGeometry }>()
function cyl(seg: number) {
  const k = String(seg)
  if (!cylCache.has(k)) {
    const g = new THREE.CylinderGeometry(1, 1, 1, seg, 1)
    cylCache.set(k, { g, e: new THREE.EdgesGeometry(g, 30) })
  }
  return cylCache.get(k)!
}

export type MatOpts = { accent: string; base?: string; opacity?: number; windows?: number; zone?: string; solid?: boolean; edges?: boolean; boost?: number; edgeBase?: string }

function useMats(o: MatOpts) {
  return useMemo(
    () => ({
      fill: glassMaterial({ accent: o.accent, base: o.base, opacity: o.opacity, windows: o.windows, zone: o.zone, solid: o.solid }),
      line: edgeMaterial({ accent: o.accent, zone: o.zone, boost: o.boost, base: o.edgeBase }),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [o.accent, o.base, o.opacity, o.windows, o.zone, o.solid, o.boost, o.edgeBase],
  )
}

/** Axis-aligned box from min/max corners (world units). */
export function Block({ min, max, rotY = 0, onClick, name, ...o }: MatOpts & { min: [number, number, number]; max: [number, number, number]; rotY?: number; onClick?: (e: any) => void; name?: string }) {
  const m = useMats(o)
  const size: [number, number, number] = [max[0] - min[0], max[1] - min[1], max[2] - min[2]]
  const pos: [number, number, number] = [(max[0] + min[0]) / 2, (max[1] + min[1]) / 2, (max[2] + min[2]) / 2]
  return (
    <group position={pos} rotation={[0, rotY, 0]} name={name}>
      <mesh geometry={boxGeo} material={m.fill} scale={size} onClick={onClick} renderOrder={o.solid ? 0 : 2} />
      {o.edges !== false && <lineSegments geometry={boxEdges} material={m.line} scale={size} renderOrder={3} />}
    </group>
  )
}

/** Box from center + size. */
export function Box({ p, s, rot, ...o }: MatOpts & { p: [number, number, number]; s: [number, number, number]; rot?: [number, number, number] }) {
  const m = useMats(o)
  return (
    <group position={p} rotation={rot}>
      <mesh geometry={boxGeo} material={m.fill} scale={s} renderOrder={o.solid ? 0 : 2} />
      {o.edges !== false && <lineSegments geometry={boxEdges} material={m.line} scale={s} renderOrder={3} />}
    </group>
  )
}

/** Cylinder, vertical by default; set axis 'x' or 'z' for horizontal. */
export function Cyl({ p, r, h, axis = 'y', seg = 20, ...o }: MatOpts & { p: [number, number, number]; r: number; h: number; axis?: 'x' | 'y' | 'z'; seg?: number }) {
  const m = useMats(o)
  const c = cyl(seg)
  const rot: [number, number, number] = axis === 'x' ? [0, 0, Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0]
  return (
    <group position={p} rotation={rot}>
      <mesh geometry={c.g} material={m.fill} scale={[r, h, r]} renderOrder={2} />
      {o.edges !== false && <lineSegments geometry={c.e} material={m.line} scale={[r, h, r]} renderOrder={3} />}
    </group>
  )
}

/** Polyline (blueprint line work) in world space. */
export function Lines({ points, segments = false, overlay = false, ...o }: MatOpts & { points: number[][]; segments?: boolean; overlay?: boolean }) {
  const m = useMats(o)
  if (overlay) { m.line.depthTest = false }
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const arr: number[] = []
    if (segments) points.forEach((p) => arr.push(...p))
    else for (let i = 0; i < points.length - 1; i++) arr.push(...points[i], ...points[i + 1])
    g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3))
    return g
  }, [points, segments])
  return <lineSegments geometry={geo} material={m.line} renderOrder={overlay ? 20 : 3} />
}
