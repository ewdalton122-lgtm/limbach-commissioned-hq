import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useNavigate } from 'react-router-dom'
import { useProgress, useStore } from '../store'
import { G } from './materials'
import { canvasTex, pbr, solid, worldBox } from './pbr'
import { asset } from '../content'

type Kind = 'slab' | 'column' | 'beam' | 'deck' | 'chiller' | 'tower' | 'clad' | 'pipe' | 'panel' | 'banner'
type Piece = { kind: Kind; p: [number, number, number]; s?: [number, number, number]; r?: number; h?: number; axis?: 'x' | 'y' | 'z' }

/** 27 pieces, one per functional check across Systems 01–04. */
export const PIECES: Piece[] = (() => {
  const P: Piece[] = []
  const x0 = 24, x1 = 44, z0 = -12, z1 = 4, H = 12
  P.push({ kind: 'slab', p: [(x0 + x1) / 2, 0.35, (z0 + z1) / 2], s: [x1 - x0 + 1, 0.6, z1 - z0 + 1] })
  const cols: [number, number][] = [[x0, z0], [34, z0], [x1, z0], [x1, -4], [x1, z1], [34, z1], [x0, z1], [x0, -4]]
  cols.forEach(([x, z]) => P.push({ kind: 'column', p: [x, H / 2 + 0.6, z], s: [0.55, H, 0.55] }))
  P.push({ kind: 'beam', p: [(x0 + x1) / 2, H + 0.6, z0], s: [x1 - x0, 0.7, 0.45] })
  P.push({ kind: 'beam', p: [x1, H + 0.6, (z0 + z1) / 2], s: [0.45, 0.7, z1 - z0] })
  P.push({ kind: 'beam', p: [(x0 + x1) / 2, H + 0.6, z1], s: [x1 - x0, 0.7, 0.45] })
  P.push({ kind: 'beam', p: [x0, H + 0.6, (z0 + z1) / 2], s: [0.45, 0.7, z1 - z0] })
  P.push({ kind: 'deck', p: [(x0 + 34) / 2, H + 1.05, (z0 + z1) / 2], s: [10, 0.25, z1 - z0] })
  P.push({ kind: 'deck', p: [(34 + x1) / 2, H + 1.05, (z0 + z1) / 2], s: [10, 0.25, z1 - z0] })
  ;[-8, -4, 0].forEach((z) => P.push({ kind: 'chiller', p: [33, 2.3, z], r: 1.35, h: 9, axis: 'x' }))
  ;[28.5, 39.5].forEach((x) => P.push({ kind: 'tower', p: [x, H + 2.9, -4], r: 3.0, h: 3.4 }))
  P.push({ kind: 'clad', p: [(x0 + x1) / 2, H / 2 + 0.6, z1 + 0.15], s: [x1 - x0, H, 0.25] })
  P.push({ kind: 'clad', p: [x1 + 0.15, H / 2 + 0.6, (z0 + z1) / 2], s: [0.25, H, z1 - z0] })
  P.push({ kind: 'clad', p: [(x0 + x1) / 2, H / 2 + 0.6, z0 - 0.15], s: [x1 - x0, H, 0.25] })
  P.push({ kind: 'clad', p: [x0 - 0.15, H / 2 + 0.6, (z0 + z1) / 2], s: [0.25, H, z1 - z0] })
  P.push({ kind: 'pipe', p: [34, -2.5, 8], r: 0.6, h: 9, axis: 'z' })
  P.push({ kind: 'panel', p: [42.5, 2.6, 5.3], s: [2.4, 4, 1] })
  P.push({ kind: 'banner', p: [34, H - 1.8, z1 + 0.45], s: [12, 2.2, 0.12] })
  return P
})()

function usePlantMats() {
  return useMemo(() => {
    const banner = canvasTex(1024, 192, (x, W, H) => {
      x.fillStyle = '#00A854'; x.fillRect(0, 0, W, H)
      x.fillStyle = '#ffffff'; x.font = '800 92px Inter, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('WESTMERE CENTRAL PLANT', W / 2, H / 2 + 4)
    })
    const bm = solid({ color: '#ffffff', roughness: 0.5, zone: 'plant' }); (bm as any).map = banner.tex
    return {
      slab: pbr('brushed_concrete_03', { color: '#cfcbc4', zone: 'plant' }),
      column: solid({ color: '#9aa3a8', metalness: 0.85, roughness: 0.35, zone: 'plant' }),
      beam: solid({ color: '#8f989c', metalness: 0.85, roughness: 0.4, zone: 'plant' }),
      deck: pbr('box_profile_metal_sheet', { color: '#b8bdbf', metalness: 0.6, roughness: 0.45, zone: 'plant' }),
      chiller: solid({ color: '#2e6c86', metalness: 0.5, roughness: 0.35, zone: 'plant' }),
      tower: solid({ color: '#c3c8c9', metalness: 0.25, roughness: 0.55, zone: 'plant' }),
      clad: pbr('box_profile_metal_sheet', { color: '#35403f', metalness: 0.55, roughness: 0.5, zone: 'plant' }),
      pipe: solid({ color: '#eceae4', roughness: 0.6, zone: 'plant' }),
      panel: solid({ color: '#c5cacc', metalness: 0.4, roughness: 0.4, zone: 'plant' }),
      banner: bm,
    } as Record<Kind, THREE.Material>
  }, [])
}

function PieceView({ piece, built, mats }: { piece: Piece; built: boolean; mats: Record<Kind, THREE.Material> }) {
  const g = useRef<THREE.Group>(null)
  const a = useRef(built ? 1 : 0)
  const geo = useMemo(() => piece.s ? worldBox(piece.s[0], piece.s[1], piece.s[2], piece.kind === 'slab' ? 4 : 2) : new THREE.CylinderGeometry(piece.r, piece.r, piece.h, 28), [piece])
  useFrame((_, dt) => {
    a.current += ((built ? 1 : 0) - a.current) * Math.min(1, dt * (built ? 1.6 : 6))
    if (!g.current) return
    const e = 1 - Math.pow(1 - a.current, 3)
    g.current.visible = a.current > 0.01
    g.current.position.y = (1 - e) * 24
  })
  const rot: [number, number, number] = piece.axis === 'x' ? [0, 0, Math.PI / 2] : piece.axis === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0]
  return (
    <group ref={g} visible={built}>
      <mesh geometry={geo} material={mats[piece.kind]} position={piece.p} rotation={rot} castShadow receiveShadow />
    </group>
  )
}

/** Construction hoarding: a printed fence wrap with the live check count. */
function Hoarding() {
  const { done, total } = useProgress()
  const nav = useNavigate()
  const logo = useRef<HTMLImageElement | null>(null)
  const wrap = useMemo(() => canvasTex(2048, 256, () => {}), [])
  const draw = (x: CanvasRenderingContext2D, W: number, H: number) => {
    x.fillStyle = '#231F20'; x.fillRect(0, 0, W, H)
    const stripe = (y: number, c: string) => { x.fillStyle = c; x.fillRect(0, y, W, 10) }
    stripe(H - 30, '#00B0BC'); stripe(H - 20, '#00A854'); stripe(H - 10, '#D0DC14')
    if (logo.current) x.drawImage(logo.current, 40, 54, 380, 380 * (logo.current.height / logo.current.width || 0.2))
    x.fillStyle = '#ffffff'; x.font = '800 72px Inter, Arial'; x.textBaseline = 'alphabetic'; x.fillText('NEW CENTRAL PLANT', 470, 118)
    x.fillStyle = '#bfe9ec'; x.font = '500 34px "IBM Plex Mono", monospace'; x.fillText('BUILDS AS CHECKS PASS · CHILLER REPLACEMENT · ILLUSTRATIVE', 474, 172)
    // live progress
    const bx = 1460, bw = 520
    x.fillStyle = '#D0DC14'; x.font = '800 86px Inter, Arial'; x.fillText(`${done}`, bx, 124)
    const wDone = x.measureText(`${done}`).width
    x.fillStyle = '#9aa6ad'; x.font = '600 46px Inter, Arial'; x.fillText(` / ${total} CHECKS`, bx + wDone, 120)
    x.fillStyle = '#3a3f42'; x.fillRect(bx, 150, bw, 18)
    const g = x.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, '#00B0BC'); g.addColorStop(0.5, '#00A854'); g.addColorStop(1, '#D0DC14')
    x.fillStyle = g; x.fillRect(bx, 150, bw * (done / total), 18)
  }
  useEffect(() => {
    const img = new Image(); img.crossOrigin = 'anonymous'; img.src = asset('brand/limbach/limbach-logo-white.svg')
    img.onload = () => { logo.current = img; wrap.redraw(draw) }
    wrap.redraw(draw)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { wrap.redraw(draw) }, [done, total]) // eslint-disable-line react-hooks/exhaustive-deps
  const front = useMemo(() => { const m = solid({ color: '#ffffff', roughness: 0.75, zone: 'plant' }); (m as any).map = wrap.tex; return m }, [wrap])
  const side = useMemo(() => solid({ color: '#2a2e30', roughness: 0.8, zone: 'plant' }), [])
  const post = useMemo(() => solid({ color: '#8d9599', metalness: 0.8, roughness: 0.4 }), [])
  return (
    <group onClick={(e) => { e.stopPropagation(); nav('/thread') }} onPointerOver={(e) => { e.stopPropagation(); useStore.getState().setHovered('plant'); document.body.style.cursor = 'pointer' }} onPointerOut={() => { useStore.getState().setHovered(null); document.body.style.cursor = '' }}>
      <mesh material={front} position={[38, 1.25, 10.05]} castShadow receiveShadow><boxGeometry args={[36, 2.4, 0.06]} /></mesh>
      <mesh material={side} position={[56.05, 1.25, -3]}><boxGeometry args={[0.06, 2.4, 26]} /></mesh>
      {Array.from({ length: 10 }, (_, i) => 20.2 + i * 3.95).map((x) => <mesh key={x} material={post} position={[x, 1.3, 9.95]}><boxGeometry args={[0.1, 2.6, 0.1]} /></mesh>)}
    </group>
  )
}

export function Plant() {
  const { done } = useProgress()
  const mats = usePlantMats()
  const fans = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (fans.current) fans.current.rotation.y += dt * (0.4 + G.uStartup.value * 8) })
  const fanMat = useMemo(() => solid({ color: '#2b3033', metalness: 0.7, roughness: 0.4 }), [])
  return (
    <group>
      {PIECES.map((p, i) => <PieceView key={i} piece={p} built={i < done} mats={mats} />)}
      {done >= 20 && (
        <group ref={fans} position={[28.5, 16.7, -4]}>
          <mesh material={fanMat}><boxGeometry args={[5, 0.08, 0.5]} /></mesh>
          <mesh material={fanMat} rotation={[0, Math.PI / 2, 0]}><boxGeometry args={[5, 0.08, 0.5]} /></mesh>
        </group>
      )}
      <Hoarding />
      <Crane done={done} />
    </group>
  )
}

/** Tower crane in painted steel, built from real struts, swinging to the piece being placed. */
function Crane({ done }: { done: number }) {
  const jib = useRef<THREE.Group>(null), trolley = useRef<THREE.Group>(null), hook = useRef<THREE.Mesh>(null), cable = useRef<THREE.Mesh>(null)
  const base = useMemo(() => new THREE.Vector3(56, 0, -34), [])
  const H = 40
  const angle = useRef(0), reach = useRef(20), drop = useRef(10)
  const paint = useMemo(() => solid({ color: '#e2b007', metalness: 0.45, roughness: 0.45, zone: 'plant' }), [])
  const concrete = useMemo(() => pbr('brushed_concrete_03', { color: '#bdb9b2', zone: 'plant' }), [])
  const cab = useMemo(() => solid({ color: '#e9e9e4', metalness: 0.3, roughness: 0.4, zone: 'plant' }), [])
  const steelDark = useMemo(() => solid({ color: '#2a2e30', metalness: 0.8, roughness: 0.35 }), [])
  const struts = useMemo(() => {
    const L: [number[], number[]][] = []
    const s = 1.1
    for (let y = 0; y < H; y += 2.2) {
      for (const [a, b] of [[[-s, -s], [s, -s]], [[s, -s], [s, s]], [[s, s], [-s, s]], [[-s, s], [-s, -s]]] as number[][][]) {
        L.push([[a[0], y, a[1]], [b[0], y + 2.2, b[1]]]); L.push([[a[0], y, a[1]], [b[0], y, b[1]]])
      }
    }
    for (const [x, z] of [[-s, -s], [s, -s], [s, s], [-s, s]]) L.push([[x, 0, z], [x, H, z]])
    return L
  }, [])
  const jibStruts = useMemo(() => {
    const L: [number[], number[]][] = []
    L.push([[-12, 0, -0.8], [40, 0, -0.8]], [[-12, 0, 0.8], [40, 0, 0.8]], [[-12, 1.8, 0], [40, 1.8, 0]])
    for (let x = -12; x < 40; x += 2.6) { L.push([[x, 0, -0.8], [x + 2.6, 1.8, 0]], [[x, 0, 0.8], [x + 2.6, 1.8, 0]], [[x, 0, -0.8], [x, 0, 0.8]]) }
    L.push([[0, 8, 0], [40, 1.8, 0]], [[0, 8, 0], [-12, 1.8, 0]], [[0, 0, 0], [0, 8, 0]])
    return L
  }, [])
  const mastRef = useRef<THREE.InstancedMesh>(null), jibRef = useRef<THREE.InstancedMesh>(null)
  useEffect(() => {
    const place = (im: THREE.InstancedMesh | null, list: [number[], number[]][], r: number) => {
      if (!im) return
      const o = new THREE.Object3D(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0)
      list.forEach(([p, q], i) => {
        a.set(p[0], p[1], p[2]); b.set(q[0], q[1], q[2])
        const len = a.distanceTo(b)
        o.position.copy(a).add(b).multiplyScalar(0.5)
        o.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize())
        o.scale.set(r, len, r); o.updateMatrix(); im.setMatrixAt(i, o.matrix)
      })
      im.instanceMatrix.needsUpdate = true
    }
    place(mastRef.current, struts, 0.11); place(jibRef.current, jibStruts, 0.09)
  }, [struts, jibStruts])
  useFrame(({ clock }, dt) => {
    const idx = Math.min(done, PIECES.length - 1)
    const target = new THREE.Vector3(...PIECES[idx].p)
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
  const unitCyl = useMemo(() => new THREE.CylinderGeometry(1, 1, 1, 6), [])
  return (
    <group position={base}>
      <mesh material={concrete} position={[0, 0.6, 0]} castShadow receiveShadow><boxGeometry args={[5, 1.2, 5]} /></mesh>
      <instancedMesh ref={mastRef} args={[unitCyl, paint, struts.length]} castShadow />
      <group ref={jib} position={[0, H, 0]}>
        <instancedMesh ref={jibRef} args={[unitCyl, paint, jibStruts.length]} castShadow />
        <mesh material={concrete} position={[-10, -0.4, 0]} castShadow><boxGeometry args={[3.6, 2.2, 2.4]} /></mesh>
        <mesh material={cab} position={[1.8, -1.1, 1.3]} castShadow><boxGeometry args={[2.2, 2, 1.8]} /></mesh>
        <group ref={trolley} position={[20, 0, 0]}>
          <mesh material={steelDark} position={[0, -0.2, 0]}><boxGeometry args={[1.2, 0.4, 1.6]} /></mesh>
          <mesh ref={cable} material={steelDark} position={[0, -5, 0]}><boxGeometry args={[0.05, 1, 0.05]} /></mesh>
          <mesh ref={hook} material={paint} position={[0, -10, 0]} castShadow><boxGeometry args={[0.7, 0.9, 0.7]} /></mesh>
        </group>
      </group>
    </group>
  )
}
