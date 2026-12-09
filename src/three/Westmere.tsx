import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Block, Box, Cyl, Lines } from './parts'
import { bedrockMaterial, groundMaterial, G } from './materials'

export const C = {
  lime: '#D0DC14', green: '#00A854', teal: '#00B0BC', sf: '#3B9BFF', line: '#7fd0d4', warm: '#ffb347', white: '#dff7f8',
}

/** World anchors used by hotspots, camera moves and thermal leaks. */
export const ANCHORS = {
  marketing: new THREE.Vector3(-17, 4.5, 12),
  sales: new THREE.Vector3(5, 36.5, -11),
  service: new THREE.Vector3(-9, -4, 13),
  integration: new THREE.Vector3(-46, 4.6, 2.5),
  plant: new THREE.Vector3(34, 7, -4),
  riser: new THREE.Vector3(14.2, 18, -6.6),
  foundation: new THREE.Vector3(0, -12, 18),
  cto: new THREE.Vector3(-46, 2.8, -0.2),
}

const soil = groundMaterial('soil')
const concrete = groundMaterial('concrete')
const bedrock = bedrockMaterial()
const boxGeo = new THREE.BoxGeometry(1, 1, 1)

function Slab({ min, max, mat }: { min: number[]; max: number[]; mat: THREE.Material }) {
  const s: [number, number, number] = [max[0] - min[0], max[1] - min[1], max[2] - min[2]]
  return <mesh geometry={boxGeo} material={mat} position={[(max[0] + min[0]) / 2, (max[1] + min[1]) / 2, (max[2] + min[2]) / 2]} scale={s} />
}

/** The plinth: a site model cut in section at the front (z = 18). */
function Plinth() {
  return (
    <group>
      <Slab min={[-70, -14, -48]} max={[70, -10, 18]} mat={bedrock} />
      {/* soil, leaving voids for the basement (x -22..4) and the utility tunnel gallery (y -6..-1.5, z 12..18) */}
      <Slab min={[-70, -10, -48]} max={[-60, 0, 18]} mat={soil} />
      <Slab min={[-60, -10, 12]} max={[-22, -6, 18]} mat={soil} />
      <Slab min={[-60, -1.5, 12]} max={[-22, 0, 18]} mat={soil} />
      <Slab min={[-60, -10, -48]} max={[-22, 0, 12]} mat={soil} />
      <Slab min={[-22, -10, 4]} max={[4, -8, 18]} mat={concrete} />
      <Slab min={[-22, -10, -48]} max={[4, 0, 4]} mat={soil} />
      <Slab min={[-22, -0.7, 4]} max={[4, 0, 18]} mat={concrete} />
      <Slab min={[4, -10, 12]} max={[44, -6, 18]} mat={soil} />
      <Slab min={[4, -1.5, 12]} max={[44, 0, 18]} mat={soil} />
      <Slab min={[4, -10, -48]} max={[70, 0, 12]} mat={soil} />
      <Slab min={[44, -10, 12]} max={[70, 0, 18]} mat={soil} />
    </group>
  )
}

function Basement() {
  // Central plant, existing: two old chillers, pumps, headers. Zone: service.
  const z = 'service'
  return (
    <group>
      <Block min={[-21.6, -8, 4.4]} max={[3.6, -0.7, 17.9]} accent={C.teal} zone={z} opacity={0.05} edges={false} />
      <Cyl p={[-15, -6.2, 9]} r={1.5} h={8} axis="x" accent={C.teal} zone={z} opacity={0.35} />
      <Cyl p={[-15, -6.2, 14]} r={1.5} h={8} axis="x" accent={C.teal} zone={z} opacity={0.35} />
      <Box p={[-15, -7.6, 9]} s={[8.5, 0.6, 3.4]} accent={C.teal} zone={z} opacity={0.3} />
      <Box p={[-15, -7.6, 14]} s={[8.5, 0.6, 3.4]} accent={C.teal} zone={z} opacity={0.3} />
      {[-4, -1].map((x) => (
        <group key={x}>
          <Cyl p={[x, -7.1, 8]} r={0.8} h={1.6} accent={C.teal} zone={z} opacity={0.35} />
          <Cyl p={[x, -7.1, 13]} r={0.8} h={1.6} accent={C.teal} zone={z} opacity={0.35} />
        </group>
      ))}
      <Cyl p={[-9, -2.4, 11.5]} r={0.45} h={24} axis="x" accent={C.teal} zone={z} opacity={0.5} />
      <Cyl p={[-9, -3.4, 11.5]} r={0.45} h={24} axis="x" accent={C.teal} zone={z} opacity={0.5} />
      {/* control panel + tech position marker */}
      <Box p={[1.8, -5.6, 6]} s={[1.2, 3, 2.2]} accent={C.teal} zone={z} opacity={0.4} />
    </group>
  )
}

function Tunnel() {
  // Utility tunnel gallery: chilled-water supply/return + the data trunk (the riser's underground run).
  return (
    <group>
      <Cyl p={[-8, -4.9, 16.6]} r={0.55} h={104} axis="x" accent={C.teal} zone="riser" opacity={0.45} />
      <Cyl p={[-8, -3.6, 16.6]} r={0.55} h={104} axis="x" accent={C.teal} zone="riser" opacity={0.45} />
      <Cyl p={[-8, -2.4, 14.2]} r={0.35} h={104} axis="x" accent={C.lime} zone="riser" opacity={0.5} boost={2} />
      {/* hangers */}
      <Lines points={Array.from({ length: 26 }, (_, i) => -58 + i * 4).flatMap((x) => [[x, -1.5, 16.6], [x, -5.6, 16.6]])} segments accent={C.line} zone="riser" />
      {/* Viewpoint taps: vertical links down to the bedrock */}
      {[-36, -8, 22].map((x) => (
        <Cyl key={x} p={[x, -8, 15]} r={0.22} h={4} accent={C.teal} zone="foundation" opacity={0.7} boost={2.2} />
      ))}
    </group>
  )
}

function Tower() {
  const z = 'site'
  return (
    <group>
      {/* patient tower */}
      <Block min={[-13, 0, -22]} max={[13, 34, -6]} accent={C.line} zone={z} windows={1} opacity={0.16} />
      {Array.from({ length: 8 }, (_, i) => (
        <Lines key={i} points={[[-13, 4 + i * 4, -6], [13, 4 + i * 4, -6], [13, 4 + i * 4, -22]]} accent={C.line} zone={z} />
      ))}
      {/* podium: lobby + ER */}
      <Block min={[-22, 0, -6]} max={[22, 8, 14]} accent={C.line} zone={z} windows={0.8} opacity={0.14} />
      <Lines points={[[-22, 4, 14], [22, 4, 14]]} accent={C.line} zone={z} />
      {/* entrance canopy */}
      <Block min={[-7, 4.2, 14]} max={[7, 4.8, 17.4]} accent={C.white} zone={z} opacity={0.3} />
      {[-6.5, 6.5].map((x) => <Cyl key={x} p={[x, 2.1, 17]} r={0.18} h={4.2} accent={C.white} zone={z} opacity={0.6} />)}
      {/* emergency bay */}
      <Block min={[12, 0, 14]} max={[21, 3.6, 17.6]} accent={C.line} zone={z} opacity={0.12} />
      {/* elevator penthouse */}
      <Block min={[-2, 34, -21]} max={[5, 38, -16]} accent={C.line} zone={z} opacity={0.18} />
      {/* parapet */}
      <Lines points={[[-13, 35, -22], [13, 35, -22], [13, 35, -6], [-13, 35, -6], [-13, 35, -22]]} accent={C.line} zone={z} />
      {/* helipad on podium roof */}
      <Helipad />
      {/* building sign */}
      <Block min={[-8, 30, -5.9]} max={[8, 32.4, -5.6]} accent={C.white} zone={z} opacity={0.35} />
    </group>
  )
}

function Helipad() {
  const pts = useMemo(() => {
    const p: number[][] = []
    for (let i = 0; i <= 48; i++) { const a = (i / 48) * Math.PI * 2; p.push([14 + Math.cos(a) * 5, 8.06, 4 + Math.sin(a) * 5]) }
    return p
  }, [])
  return (
    <group>
      <Lines points={pts} accent={C.white} zone="site" />
      <Lines points={[[12.6, 8.07, 2], [12.6, 8.07, 6], [15.4, 8.07, 2], [15.4, 8.07, 6], [12.6, 8.07, 4], [15.4, 8.07, 4]]} segments accent={C.white} zone="site" />
    </group>
  )
}

/** Lobby zone: facilities office + digital sign. */
function Lobby() {
  const z = 'marketing'
  return (
    <group>
      <Block min={[-21.6, 0.2, 7.5]} max={[-12.5, 3.8, 13.8]} accent={C.lime} zone={z} opacity={0.3} />
      <Box p={[-19, 1.3, 10]} s={[2.4, 0.15, 1.2]} accent={C.lime} zone={z} opacity={0.6} />
      <Box p={[-15, 1.3, 11.5]} s={[2.4, 0.15, 1.2]} accent={C.lime} zone={z} opacity={0.6} />
      {/* digital sign on the canopy */}
      <Block min={[-10.5, 5.2, 14.05]} max={[-3.5, 7.4, 14.35]} accent={C.lime} zone={z} opacity={0.75} boost={2.2} />
    </group>
  )
}

/** Roof zone: rooftop units; RTU-4 is the failing unit from Reel 2. */
function Roof() {
  const shimmer = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (shimmer.current) {
      const t = clock.elapsedTime
      shimmer.current.position.y = 37.6 + Math.sin(t * 2) * 0.15
      ;(shimmer.current.material as THREE.MeshBasicMaterial).opacity = (0.25 + 0.15 * Math.sin(t * 5)) * (1 - G.uCommission.value * 0.8)
    }
  })
  const z = 'sales'
  return (
    <group>
      {[[-9, -19], [-2.5, -11], [-9, -11]].map(([x, zz], i) => (
        <group key={i}>
          <Box p={[x, 35.2, zz]} s={[5, 2.4, 3.6]} accent={C.green} zone={z} opacity={0.18} />
          <Cyl p={[x - 1.2, 36.45, zz]} r={0.9} h={0.12} accent={C.green} zone={z} opacity={0.3} />
          <Cyl p={[x + 1.2, 36.45, zz]} r={0.9} h={0.12} accent={C.green} zone={z} opacity={0.3} />
        </group>
      ))}
      {/* RTU-4 */}
      <Box p={[5, 35.4, -11]} s={[6, 2.8, 4.2]} accent={C.green} zone={z} opacity={0.4} boost={2.2} />
      <Cyl p={[3.6, 36.9, -11]} r={1.1} h={0.14} accent={C.green} zone={z} opacity={0.5} />
      <Cyl p={[6.4, 36.9, -11]} r={1.1} h={0.14} accent={C.green} zone={z} opacity={0.5} />
      <mesh ref={shimmer} position={[5, 37.6, -11]}>
        <cylinderGeometry args={[2.6, 1.6, 2.2, 24, 1, true]} />
        <meshBasicMaterial color="#ff6a2b" transparent opacity={0.3} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <Lines points={[[5, 35, -11], [5, 34, -11]]} accent={C.green} zone={z} />
    </group>
  )
}

/** The Controls Room: Limbach's job trailer. */
function Trailer() {
  const z = 'integration'
  return (
    <group>
      {[-51, -47, -43].map((x) => <Box key={x} p={[x, 0.4, 2.5]} s={[0.8, 0.8, 4]} accent={C.sf} zone={z} opacity={0.3} />)}
      <Block min={[-53, 0.8, 0]} max={[-39, 4.6, 5]} accent={C.sf} zone={z} opacity={0.3} />
      {/* Limbach stripe */}
      <Block min={[-53, 3.6, 5.01]} max={[-39, 3.9, 5.05]} accent={C.green} zone={z} opacity={0.9} boost={2.2} edges={false} />
      <Block min={[-53, 3.3, 5.01]} max={[-39, 3.55, 5.05]} accent={C.teal} zone={z} opacity={0.9} boost={2.2} edges={false} />
      {/* screens inside */}
      {[-51, -48.5, -46, -43.5].map((x) => <Box key={x} p={[x, 2.6, 0.6]} s={[2, 1.3, 0.1]} accent={C.sf} zone={z} opacity={0.85} boost={2.4} />)}
      {/* door + steps */}
      <Block min={[-42, 0.8, 5]} max={[-40.6, 3.6, 5.1]} accent={C.sf} zone={z} opacity={0.4} />
      <Box p={[-41.3, 0.4, 6]} s={[1.6, 0.8, 1.6]} accent={C.sf} zone={z} opacity={0.3} />
      {/* antenna / comms */}
      <Lines points={[[-40, 4.6, 1], [-40, 9, 1]]} accent={C.sf} zone={z} />
      {/* containers + laydown */}
      <Block min={[-58, 0, -10]} max={[-46, 3, -6]} accent={C.line} zone="site" opacity={0.1} />
      <Block min={[-58, 0, -16]} max={[-46, 3, -12]} accent={C.line} zone="site" opacity={0.1} />
    </group>
  )
}

function SiteDressing() {
  const trees = useMemo(() => {
    const t: [number, number][] = []
    for (let i = 0; i < 12; i++) t.push([-66 + i * 3.2, 12])
    for (let i = 0; i < 8; i++) t.push([24 + i * 3.8, 15.5])
    for (let i = 0; i < 6; i++) t.push([-66, -44 + i * 6])
    return t
  }, [])
  const cars = useMemo(() => {
    const c: [number, number][] = []
    for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) if ((i * 7 + r * 3) % 5 !== 0) c.push([-36 + i * 3.4, -40 + r * 9])
    return c
  }, [])
  return (
    <group>
      {trees.map(([x, z], i) => (
        <mesh key={i} position={[x, 1.6, z]}>
          <coneGeometry args={[1.1, 3.2, 6]} />
          <meshBasicMaterial color="#0f3b33" transparent opacity={0.7} />
        </mesh>
      ))}
      {/* parking */}
      <Lines points={Array.from({ length: 8 }, (_, i) => -38 + i * 3.4).flatMap((x) => [[x, 0.02, -44], [x, 0.02, -40], [x, 0.02, -35], [x, 0.02, -31], [x, 0.02, -26], [x, 0.02, -22]])} segments accent={C.line} zone="site" />
      {cars.map(([x, z], i) => <Box key={i} p={[x + 1.7, 0.6, z + 2]} s={[1.8, 1.1, 3.6]} accent={C.line} zone="site" opacity={0.08} />)}
      {/* road along the front */}
      <Lines points={[[-70, 0.02, 16.5], [70, 0.02, 16.5]]} accent={C.line} zone="site" />
      {/* construction fence around the new plant */}
      <Lines points={[[20, 0.05, -16], [56, 0.05, -16], [56, 0.05, 10], [20, 0.05, 10], [20, 0.05, -16]]} accent={C.warm} zone="plant" />
      {Array.from({ length: 19 }, (_, i) => 20 + i * 2).map((x) => (
        <Lines key={x} points={[[x, 0, 10], [x, 1.6, 10]]} accent={C.warm} zone="plant" />
      ))}
    </group>
  )
}

/** Six Limbach markets as a faint skyline on the horizon. */
function Skyline() {
  const z = -270
  const k = 0.55
  const shapes: number[][][] = [
    // healthcare (tower + wing)
    [[-170, 0, z], [-170, 30, z], [-150, 30, z], [-150, 12, z], [-130, 12, z], [-130, 0, z]],
    // data center (long low box + cooling)
    [[-110, 0, z], [-110, 10, z], [-60, 10, z], [-60, 0, z]],
    // higher ed (dome)
    [[-40, 0, z], [-40, 14, z], ...Array.from({ length: 9 }, (_, i) => [-30 + Math.cos(Math.PI - (i / 8) * Math.PI) * 10, 14 + Math.sin((i / 8) * Math.PI) * 9, z]), [-20, 14, z], [-20, 0, z]],
    // life sciences (stepped lab)
    [[10, 0, z], [10, 20, z], [26, 20, z], [26, 14, z], [40, 14, z], [40, 0, z]],
    // industrial (sawtooth + stack)
    [[60, 0, z], [60, 8, z], [68, 12, z], [68, 8, z], [76, 12, z], [76, 8, z], [84, 12, z], [84, 8, z], [92, 8, z], [92, 26, z], [95, 26, z], [95, 0, z]],
    // cultural (arena)
    [[115, 0, z], [115, 9, z], ...Array.from({ length: 9 }, (_, i) => [135 + Math.cos(Math.PI - (i / 8) * Math.PI) * 20, 9 + Math.sin((i / 8) * Math.PI) * 6, z]), [155, 9, z], [155, 0, z]],
  ]
  return (
    <group>
      {shapes.map((s, i) => <Lines key={i} points={s.map(([x, y, zz]) => [x * 1.4, y * k, zz])} accent={C.line} zone="site" base="#2c4a4c" />)}
    </group>
  )
}

export function Westmere() {
  return (
    <group>
      <Plinth />
      <Basement />
      <Tunnel />
      <Tower />
      <Lobby />
      <Roof />
      <Trailer />
      <SiteDressing />
      <Skyline />
    </group>
  )
}
