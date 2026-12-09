import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Block, Lines } from './parts'
import { C } from './Westmere'
import { G } from './materials'
import { useStore } from '../store'

type Path = { id: string; pts: number[][]; color: string; leakAt: number; count: number; speed: number }

export const PATHS: Path[] = [
  // Lobby inquiry → riser → roof (Sales)
  { id: 'lead', color: C.lime, leakAt: 0.32, count: 7, speed: 0.07, pts: [[-17, 2, 11], [-6, 2, 11], [8, 2, 4], [14.2, 2, -6.6], [14.2, 20, -6.6], [14.2, 35.5, -6.6], [9, 36.5, -9], [5, 37, -11]] },
  // Roof → riser down → tunnel → basement (won job heads to the mechanical room)
  { id: 'job', color: C.green, leakAt: 0.55, count: 7, speed: 0.06, pts: [[5, 37, -11], [14.2, 35.5, -6.6], [14.2, 10, -6.6], [14.2, -2.4, -6.6], [14.2, -2.4, 14.2], [0, -2.4, 14.2], [-9, -3.4, 12]] },
  // Basement → tunnel → bedrock tap (labor to Viewpoint)
  { id: 'labor', color: C.teal, leakAt: 0.45, count: 6, speed: 0.08, pts: [[-9, -4.5, 12], [-8, -5.5, 15], [-8, -8, 15], [-8, -10.5, 15]] },
  // Trailer → tunnel → riser (integration trunk)
  { id: 'trunk', color: C.sf, leakAt: 0.5, count: 9, speed: 0.05, pts: [[-46, 1.6, 2.5], [-46, -2.4, 2.5], [-46, -2.4, 14.2], [-22, -2.4, 14.2], [0, -2.4, 14.2], [14.2, -2.4, 14.2], [30, -2.4, 14.2], [34, -2.4, 8], [34, 1, 0]] },
  // Plant ↔ tunnel (chilled water)
  { id: 'chw', color: C.teal, leakAt: 1, count: 10, speed: 0.09, pts: [[-56, -4.2, 16.6], [-20, -4.2, 16.6], [10, -4.2, 16.6], [34, -4.2, 16.6], [40, -4.2, 16.6]] },
  // Viewpoint taps rising
  { id: 'vp1', color: C.teal, leakAt: 1, count: 3, speed: 0.12, pts: [[-36, -10.5, 15], [-36, -6, 15], [-36, -2.4, 14.2]] },
  { id: 'vp2', color: C.teal, leakAt: 1, count: 3, speed: 0.12, pts: [[22, -10.5, 15], [22, -6, 15], [22, -2.4, 14.2]] },
]

const sphere = new THREE.SphereGeometry(0.42, 10, 8)

function Packets() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const curves = useMemo(() => PATHS.map((p) => new THREE.CatmullRomCurve3(p.pts.map((v) => new THREE.Vector3(...v)), false, 'catmullrom', 0.2)), [])
  const total = PATHS.reduce((n, p) => n + p.count, 0)
  const colors = useMemo(() => PATHS.flatMap((p) => Array.from({ length: p.count }, () => new THREE.Color(p.color))), [])
  const tmp = useMemo(() => new THREE.Object3D(), [])
  const hot = useMemo(() => new THREE.Color('#ff3b1f'), [])
  const col = useMemo(() => new THREE.Color(), [])
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, depthWrite: false }), [])
  useFrame(({ clock }) => {
    const m = mesh.current
    if (!m) return
    const t = clock.elapsedTime
    const commission = G.uCommission.value
    const reveal = G.uReveal.value
    mat.depthTest = G.uXray.value < 0.5
    m.renderOrder = G.uXray.value < 0.5 ? 5 : 25
    let k = 0
    PATHS.forEach((p, pi) => {
      for (let i = 0; i < p.count; i++, k++) {
        let u = (t * p.speed * (0.6 + 0.4 * commission) + i / p.count) % 1
        const leaking = commission < 0.5 && p.leakAt < 1
        let fade = 1
        let fall = 0
        if (leaking && u > p.leakAt) {
          const over = (u - p.leakAt) / (1 - p.leakAt)
          fade = Math.max(0, 1 - over * 3)
          fall = over * 6
          u = p.leakAt
        }
        const pos = curves[pi].getPointAt(u)
        pos.y -= fall
        tmp.position.copy(pos)
        const s = fade * (pos.y > reveal ? 0 : 1) * (0.8 + 0.25 * Math.sin(t * 6 + i))
        tmp.scale.setScalar(Math.max(0.001, s))
        tmp.updateMatrix()
        m.setMatrixAt(k, tmp.matrix)
        col.copy(colors[k]).multiplyScalar(2.2)
        if (leaking && fall > 0) col.lerp(hot.clone().multiplyScalar(2.4), Math.min(1, fall))
        else if (commission < 0.5) col.lerp(new THREE.Color('#9aa6ad'), 0.6)
        m.setColorAt(k, col)
      }
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  })
  return <instancedMesh ref={mesh} args={[sphere, mat, total]} frustumCulled={false} renderOrder={5} />
}

export function Riser() {
  const xray = useStore((s) => s.xray)
  return (
    <group>
      {/* the riser shaft on the tower's corner: Salesforce platform + MuleSoft + Data 360 */}
      <Block min={[13, -2.4, -8]} max={[15.4, 36, -5.4]} accent={C.lime} zone="riser" opacity={0.18} boost={1.8} />
      <Lines points={[[14.2, -2.4, -6.6], [14.2, 36, -6.6]]} accent={C.lime} zone="riser" boost={2.4} />
      {/* underground connectors (visible in x-ray) */}
      <group visible={xray}>
        <Lines points={[[14.2, -2.4, -6.6], [14.2, -2.4, 14.2]]} accent={C.lime} zone="riser" boost={2.2} overlay />
        <Lines points={[[-46, 0.8, 2.5], [-46, -2.4, 2.5], [-46, -2.4, 14.2]]} accent={C.sf} zone="integration" boost={2.2} overlay />
        <Lines points={[[34, -2.4, 14.2], [34, -2.4, 4], [34, 0.6, 0]]} accent={C.teal} zone="plant" boost={2.2} overlay />
        <Lines points={[[-17, 0.1, 11], [-17, -0.6, 11], [-12, -0.6, 11]]} accent={C.lime} zone="marketing" boost={2.2} overlay />
        <Lines points={[[-56, -2.4, 14.2], [44, -2.4, 14.2]]} accent={C.lime} zone="riser" boost={2.4} overlay />
        <Lines points={[[-56, -4.2, 16.6], [44, -4.2, 16.6]]} accent={C.teal} zone="riser" boost={2.4} overlay />
      </group>
      <Packets />
    </group>
  )
}
