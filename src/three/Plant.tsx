import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Box, Cyl, Lines } from './parts'
import { C } from './Westmere'
import { useProgress, useStore } from '../store'
import { G } from './materials'

type Piece = { kind: 'box'; p: [number, number, number]; s: [number, number, number]; accent: string; opacity?: number; boost?: number } | { kind: 'cyl'; p: [number, number, number]; r: number; h: number; axis?: 'x' | 'y' | 'z'; accent: string; opacity?: number; boost?: number }

/** 27 pieces, one per functional check across Systems 01–04. */
export const PIECES: Piece[] = (() => {
  const P: Piece[] = []
  const x0 = 24, x1 = 44, z0 = -12, z1 = 4, H = 12
  P.push({ kind: 'box', p: [(x0 + x1) / 2, 0.3, (z0 + z1) / 2], s: [x1 - x0, 0.6, z1 - z0], accent: C.line, opacity: 0.35 })
  const cols: [number, number][] = [[x0, z0], [34, z0], [x1, z0], [x1, -4], [x1, z1], [34, z1], [x0, z1], [x0, -4]]
  cols.forEach(([x, z]) => P.push({ kind: 'box', p: [x, H / 2, z], s: [0.6, H, 0.6], accent: C.warm, opacity: 0.5 }))
  P.push({ kind: 'box', p: [(x0 + x1) / 2, H, z0], s: [x1 - x0, 0.6, 0.6], accent: C.warm, opacity: 0.5 })
  P.push({ kind: 'box', p: [x1, H, (z0 + z1) / 2], s: [0.6, 0.6, z1 - z0], accent: C.warm, opacity: 0.5 })
  P.push({ kind: 'box', p: [(x0 + x1) / 2, H, z1], s: [x1 - x0, 0.6, 0.6], accent: C.warm, opacity: 0.5 })
  P.push({ kind: 'box', p: [x0, H, (z0 + z1) / 2], s: [0.6, 0.6, z1 - z0], accent: C.warm, opacity: 0.5 })
  P.push({ kind: 'box', p: [(x0 + 34) / 2, H + 0.4, (z0 + z1) / 2], s: [10, 0.3, z1 - z0], accent: C.line, opacity: 0.22 })
  P.push({ kind: 'box', p: [(34 + x1) / 2, H + 0.4, (z0 + z1) / 2], s: [10, 0.3, z1 - z0], accent: C.line, opacity: 0.22 })
  ;[-8, -4, 0].forEach((z) => P.push({ kind: 'cyl', p: [33, 2.2, z], r: 1.4, h: 9, axis: 'x', accent: C.teal, opacity: 0.45, boost: 2 }))
  ;[28.5, 39.5].forEach((x) => P.push({ kind: 'cyl', p: [x, H + 2.4, -4], r: 3.2, h: 3.6, accent: C.teal, opacity: 0.35, boost: 2 }))
  P.push({ kind: 'box', p: [(x0 + x1) / 2, H / 2, z1 + 0.1], s: [x1 - x0, H, 0.2], accent: C.green, opacity: 0.16 })
  P.push({ kind: 'box', p: [x1 + 0.1, H / 2, (z0 + z1) / 2], s: [0.2, H, z1 - z0], accent: C.green, opacity: 0.16 })
  P.push({ kind: 'box', p: [(x0 + x1) / 2, H / 2, z0 - 0.1], s: [x1 - x0, H, 0.2], accent: C.green, opacity: 0.16 })
  P.push({ kind: 'box', p: [x0 - 0.1, H / 2, (z0 + z1) / 2], s: [0.2, H, z1 - z0], accent: C.green, opacity: 0.16 })
  P.push({ kind: 'cyl', p: [34, -2.5, 8], r: 0.6, h: 9, axis: 'z', accent: C.teal, opacity: 0.6, boost: 2.2 })
  P.push({ kind: 'box', p: [42.5, 2, 5.2], s: [2.4, 4, 1], accent: C.sf, opacity: 0.6, boost: 2.2 })
  P.push({ kind: 'box', p: [34, H - 2.2, z1 + 0.4], s: [12, 2, 0.15], accent: C.lime, opacity: 0.85, boost: 2.4 })
  return P
})()

function useEased(target: number, speed = 2.4) {
  const v = useRef(target)
  return { v, step: (dt: number) => { v.current += (target - v.current) * Math.min(1, dt * speed); return v.current } }
}

function PieceView({ piece, built, index }: { piece: Piece; built: boolean; index: number }) {
  const g = useRef<THREE.Group>(null)
  const a = useRef(built ? 1 : 0)
  useFrame((_, dt) => {
    const target = built ? 1 : 0
    a.current += (target - a.current) * Math.min(1, dt * (built ? 1.8 : 6))
    if (!g.current) return
    const e = 1 - Math.pow(1 - a.current, 3)
    g.current.visible = a.current > 0.01
    g.current.position.y = (1 - e) * 22
    g.current.scale.setScalar(0.6 + 0.4 * e)
  })
  const props = { accent: piece.accent, zone: 'plant', opacity: piece.opacity, boost: piece.boost }
  return (
    <group ref={g} visible={built} userData={{ index }}>
      {piece.kind === 'box' ? <Box p={piece.p} s={piece.s} {...props} /> : <Cyl p={piece.p} r={piece.r} h={piece.h} axis={piece.axis} {...props} />}
    </group>
  )
}

export function Plant() {
  const { done } = useProgress()
  const startup = useStore((s) => s.startup)
  const fans = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    if (fans.current) fans.current.rotation.y += dt * (0.4 + G.uStartup.value * 8)
  })
  return (
    <group>
      {PIECES.map((p, i) => <PieceView key={i} piece={p} built={i < done} index={i} />)}
      {done >= 20 && (
        <group ref={fans} position={[28.5, 16.4, -4]}>
          <Lines points={[[-2.6, 0, 0], [2.6, 0, 0], [0, 0, -2.6], [0, 0, 2.6]]} segments accent={C.teal} zone="plant" boost={2.5} />
        </group>
      )}
      {startup > 0 && <StartupGlow />}
      <Crane done={done} />
    </group>
  )
}

function StartupGlow() {
  const m = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (!m.current) return
    const t = G.uStartup.value
    m.current.scale.setScalar(1 + t * 0.2 + Math.sin(clock.elapsedTime * 3) * 0.02)
    ;(m.current.material as THREE.MeshBasicMaterial).opacity = 0.18 * t
  })
  return (
    <mesh ref={m} position={[34, 7, -4]}>
      <sphereGeometry args={[16, 32, 16]} />
      <meshBasicMaterial color="#00e0c8" transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}

/** Tower crane that swings to the piece being placed. */
function Crane({ done }: { done: number }) {
  const jib = useRef<THREE.Group>(null)
  const trolley = useRef<THREE.Group>(null)
  const hook = useRef<THREE.Mesh>(null)
  const cable = useRef<THREE.Mesh>(null)
  const base = useMemo(() => new THREE.Vector3(56, 0, -34), [])
  const H = 40
  const angle = useRef(0)
  const reach = useRef(20)
  const drop = useRef(10)
  useFrame(({ clock }, dt) => {
    const idx = Math.min(done, PIECES.length - 1)
    const target = new THREE.Vector3(...(PIECES[idx].p as [number, number, number]))
    const d = new THREE.Vector2(target.x - base.x, target.z - base.z)
    let ta = Math.atan2(-d.y, d.x)
    if (done >= PIECES.length) ta = 0.6 + Math.sin(clock.elapsedTime * 0.1) * 0.3
    let diff = ta - angle.current
    while (diff > Math.PI) diff -= Math.PI * 2
    while (diff < -Math.PI) diff += Math.PI * 2
    angle.current += diff * Math.min(1, dt * 0.9)
    reach.current += (Math.min(36, Math.max(6, d.length())) - reach.current) * Math.min(1, dt * 1.2)
    const hookY = done >= PIECES.length ? 30 : Math.max(target.y + 6, 4) + Math.sin(clock.elapsedTime * 1.2) * 0.4
    drop.current += (H - hookY - drop.current) * Math.min(1, dt * 1.5)
    if (jib.current) jib.current.rotation.y = angle.current
    if (trolley.current) trolley.current.position.x = reach.current
    if (cable.current) { cable.current.scale.y = drop.current; cable.current.position.y = -drop.current / 2 }
    if (hook.current) hook.current.position.y = -drop.current
  })
  const mast = useMemo(() => {
    const p: number[][] = []
    for (let y = 0; y < H; y += 3) {
      p.push([-1, y, -1], [1, y + 3, -1], [1, y, -1], [-1, y + 3, -1], [-1, y, 1], [1, y + 3, 1], [1, y, 1], [-1, y + 3, 1])
      p.push([-1, y, -1], [-1, y + 3, 1], [1, y, -1], [1, y + 3, 1])
    }
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push([x, 0, z], [x, H, z])
    return p
  }, [])
  const jibLines = useMemo(() => {
    const p: number[][] = []
    p.push([-12, 0, 0], [40, 0, 0], [-12, 1.6, 0], [40, 1.6, 0])
    for (let x = -12; x < 40; x += 3) p.push([x, 0, 0], [x + 3, 1.6, 0], [x, 1.6, 0], [x + 3, 0, 0])
    p.push([0, 7, 0], [40, 1.6, 0], [0, 7, 0], [-12, 1.6, 0], [0, 1.6, 0], [0, 7, 0])
    return p
  }, [])
  return (
    <group position={base}>
      <Lines points={mast} segments accent={C.lime} zone="plant" base="#8a9a3a" />
      <group ref={jib} position={[0, H, 0]}>
        <Lines points={jibLines} segments accent={C.lime} zone="plant" base="#8a9a3a" />
        <Box p={[-9, -0.6, 0]} s={[4, 2.2, 2.4]} accent={C.lime} zone="plant" opacity={0.3} />
        <Box p={[1.5, -1.2, 0]} s={[2.4, 2, 2]} accent={C.lime} zone="plant" opacity={0.4} />
        <group ref={trolley} position={[20, 0, 0]}>
          <mesh ref={cable} position={[0, -5, 0]}>
            <boxGeometry args={[0.06, 1, 0.06]} />
            <meshBasicMaterial color="#d0dc14" />
          </mesh>
          <mesh ref={hook} position={[0, -10, 0]}>
            <boxGeometry args={[0.6, 0.8, 0.6]} />
            <meshBasicMaterial color="#ffcf3a" />
          </mesh>
        </group>
      </group>
    </group>
  )
}
