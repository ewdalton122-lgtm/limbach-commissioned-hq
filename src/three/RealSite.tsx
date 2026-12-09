import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import { useNavigate } from 'react-router-dom'
import { curtainWall, pbr, solid, videoTex, worldBox, canvasTex, type PBRSet } from './pbr'
import { G } from './materials'
import { useStore } from '../store'
import { asset, media, reelById } from '../content'

const FONT = () => asset('fonts/inter-latin-800-normal.woff')
const FONT_MED = () => asset('fonts/inter-latin-600-normal.woff')
const FONT_MONO = () => asset('fonts/ibm-plex-mono-latin-500-normal.woff')

export const COL = { green: '#00A854', teal: '#00B0BC', lime: '#D0DC14', sf: '#3B9BFF', white: '#F4F6F6', charcoal: '#231F20' }

/* ---------------- primitives ---------------- */
type V3 = [number, number, number]
const center = (min: V3, max: V3): V3 => [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2]

function Slab({ min, max, mat, unit = 4, cast = true, receive = true, onClick, onOver, onOut }: { min: V3; max: V3; mat: THREE.Material | THREE.Material[]; unit?: number; cast?: boolean; receive?: boolean; onClick?: (e: any) => void; onOver?: (e: any) => void; onOut?: (e: any) => void }) {
  const geo = useMemo(() => unit > 0 ? worldBox(max[0] - min[0], max[1] - min[1], max[2] - min[2], unit) : new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]), [min, max, unit])
  return <mesh geometry={geo} material={mat} position={center(min, max)} castShadow={cast} receiveShadow={receive} onClick={onClick} onPointerOver={onOver} onPointerOut={onOut} />
}

function Cyl({ p, r, h, mat, axis = 'y', seg = 24 }: { p: V3; r: number; h: number; mat: THREE.Material; axis?: 'x' | 'y' | 'z'; seg?: number }) {
  const rot: V3 = axis === 'x' ? [0, 0, Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0]
  return <mesh position={p} rotation={rot} material={mat} castShadow receiveShadow><cylinderGeometry args={[r, r, h, seg]} /></mesh>
}

/** In-world lettering: inlaid, painted, vinyl or LED. */
function Sign({ children, p, rot = [0, 0, 0], size = 1, color = '#ffffff', glow = 0, font = 'heavy', anchorX = 'center', anchorY = 'middle', spacing = 0.04, maxWidth, opacity = 1 }: { children: ReactNode; p: V3; rot?: V3; size?: number; color?: string; glow?: number; font?: 'heavy' | 'med' | 'mono'; anchorX?: any; anchorY?: any; spacing?: number; maxWidth?: number; opacity?: number }) {
  const intro = useStore((s) => s.intro)
  const f = font === 'mono' ? FONT_MONO() : font === 'med' ? FONT_MED() : FONT()
  return (
    <Text position={p} rotation={rot} fontSize={size} font={f} anchorX={anchorX} anchorY={anchorY} letterSpacing={spacing} maxWidth={maxWidth} visible={intro === 'done' || intro === 'reveal'}>
      {children}
      {glow > 0
        ? <meshBasicMaterial color={new THREE.Color(color).multiplyScalar(glow)} toneMapped={false} transparent opacity={opacity} />
        : <meshStandardMaterial color={color} roughness={0.45} metalness={0.2} transparent={opacity < 1} opacity={opacity} />}
    </Text>
  )
}

/* ---------------- zone interaction ---------------- */
function useZoneHandlers(zone: string) {
  const nav = useNavigate()
  const setHovered = useStore((s) => s.setHovered)
  return {
    onClick: (e: any) => { e.stopPropagation(); nav(`/${zone}`) },
    onPointerOver: (e: any) => { e.stopPropagation(); setHovered(zone); document.body.style.cursor = 'pointer' },
    onPointerOut: () => { setHovered(null); document.body.style.cursor = '' },
  }
}

const posterLoader = new THREE.TextureLoader()
/** A reel playing on the building: a flush LED media wall with its own lettered rail. Click to go inside. */
function ReelScreen({ reel, zone, p, rot = [0, 0, 0], w, h, label }: { reel: string; zone: string; p: V3; rot?: V3; w: number; h: number; label?: string }) {
  const r = reelById(reel)!
  const vt = useMemo(() => videoTex(media(r.files.loop || r.files.small)), [r])
  const poster = useMemo(() => { const t = posterLoader.load(media(r.files.poster)); t.colorSpace = THREE.SRGBColorSpace; return t }, [r])
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: poster, toneMapped: false }), [poster])
  const bezel = useMemo(() => solid({ color: '#0c0e0f', metalness: 0.55, roughness: 0.38 }), [])
  const sheen = useMemo(() => solid({ color: '#ffffff', metalness: 1, roughness: 0.06, transparent: true, opacity: 0.07, physical: true }), [])
  const glowMat = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(COL.teal).multiplyScalar(1.6), toneMapped: false, transparent: true, opacity: 0 }), [])
  const hovered = useStore((s) => s.hovered)
  const h2 = useZoneHandlers(zone)
  const railH = Math.max(0.6, w * 0.05)
  useFrame((_, dt) => {
    const v = vt.video
    const want = v.readyState >= 2 && v.currentTime > 0.05 ? vt.tex : poster
    if (mat.map !== want) { mat.map = want; mat.needsUpdate = true }
    const target = 0.3 + 0.9 * G.uCommission.value
    mat.color.setScalar(THREE.MathUtils.lerp(mat.color.r, target, Math.min(1, dt * 3)))
    glowMat.opacity += ((hovered === zone ? 0.95 : 0) - glowMat.opacity) * Math.min(1, dt * 6)
  })
  const b = 0.16
  return (
    <group position={p} rotation={rot}>
      <mesh material={glowMat} position={[0, label ? -railH / 2 : 0, -0.13]}><planeGeometry args={[w + 0.9, h + 0.9 + (label ? railH : 0)]} /></mesh>
      <mesh material={bezel} position={[0, label ? -railH / 2 : 0, -0.06]} castShadow receiveShadow><boxGeometry args={[w + b * 2, h + b * 2 + (label ? railH : 0), 0.12]} /></mesh>
      <mesh material={mat} position={[0, 0, 0.004]} {...h2}><planeGeometry args={[w, h]} /></mesh>
      <mesh material={sheen} position={[0, 0, 0.012]} raycast={() => null}><planeGeometry args={[w, h]} /></mesh>
      {label && <>
        <Sign p={[-w / 2 + 0.05, -h / 2 - railH / 2 - b / 2, 0.01]} size={railH * 0.42} font="mono" anchorX="left" color="#bfe9ec" glow={1.1} spacing={0.12}>{label}</Sign>
        <Sign p={[w / 2 - 0.05, -h / 2 - railH / 2 - b / 2, 0.01]} size={railH * 0.42} font="mono" anchorX="right" color={COL.lime} glow={1.3} spacing={0.12}>{'WATCH  \u203a'}</Sign>
      </>}
    </group>
  )
}

/* ---------------- the plinth: a site model cut in section, standing on Viewpoint ---------------- */
function Plinth() {
  const m = useMemo(() => ({
    soil: pbr('excavated_soil_wall', { color: '#b9a48f' }),
    concrete: pbr('brushed_concrete_03', { color: '#c9c6c0' }),
    bedrock: pbr('brushed_concrete_03', { color: '#2b3438', roughness: 0.35, metalness: 0.15, zone: 'foundation' }),
    grass: pbr('sparse_grass', { color: '#e3efc4' }),
    plaza: pbr('concrete_pavement', { color: '#e2ded6' }),
    asphalt: pbr('asphalt_02', { color: '#8a8a8a' }),
    gravel: pbr('gravel', { color: '#cfc6b8' }),
    paint: solid({ color: '#f2f2ec', roughness: 0.8 }),
    yellow: solid({ color: '#e8c33a', roughness: 0.8 }),
  }), [])
  return (
    <group>
      {/* Viewpoint Vista: the foundation every system stands on */}
      <Slab min={[-70, -14, -48]} max={[70, -10, 18]} mat={m.bedrock} unit={8} />
      {/* soil, cut in section, with the basement and the utility tunnel left open */}
      <Slab min={[-70, -10, -48]} max={[-60, 0, 18]} mat={m.soil} unit={6} />
      <Slab min={[-60, -10, 12]} max={[-22, -6, 18]} mat={m.soil} unit={6} />
      <Slab min={[-60, -1.5, 12]} max={[-22, 0, 18]} mat={m.soil} unit={6} />
      <Slab min={[-60, -10, -48]} max={[-22, 0, 12]} mat={m.soil} unit={6} />
      <Slab min={[-22, -10, 4]} max={[4, -8, 18]} mat={m.concrete} />
      <Slab min={[-22, -10, -48]} max={[4, 0, 4]} mat={m.soil} unit={6} />
      <Slab min={[-22, -0.7, 4]} max={[4, 0, 18]} mat={m.concrete} />
      <Slab min={[4, -10, 12]} max={[44, -6, 18]} mat={m.soil} unit={6} />
      <Slab min={[4, -1.5, 12]} max={[44, 0, 18]} mat={m.soil} unit={6} />
      <Slab min={[4, -10, -48]} max={[70, 0, 12]} mat={m.soil} unit={6} />
      <Slab min={[44, -10, 12]} max={[70, 0, 18]} mat={m.soil} unit={6} />
      {/* ground finishes */}
      <Slab min={[-70, 0, -48]} max={[70, 0.05, 18]} mat={m.grass} unit={6} cast={false} />
      <Slab min={[-26, 0.05, -10]} max={[26, 0.09, 15]} mat={m.plaza} unit={3} cast={false} />
      <Slab min={[-70, 0.05, 15]} max={[70, 0.09, 18]} mat={m.asphalt} unit={5} cast={false} />
      <Slab min={[-42, 0.05, -46]} max={[-10, 0.09, -20]} mat={m.asphalt} unit={5} cast={false} />
      <Slab min={[-14, 0.05, -20]} max={[-9, 0.09, 15]} mat={m.asphalt} unit={5} cast={false} />
      <Slab min={[19, 0.05, -17]} max={[57, 0.1, 11]} mat={m.gravel} unit={3} cast={false} />
      <Slab min={[-60, 0.05, -18]} max={[-34, 0.1, 9]} mat={m.gravel} unit={3} cast={false} />
      {/* road markings + parking bays */}
      {Array.from({ length: 18 }, (_, i) => <Slab key={'d' + i} min={[-68 + i * 8, 0.09, 16.4]} max={[-65 + i * 8, 0.1, 16.6]} mat={m.yellow} cast={false} />)}
      {Array.from({ length: 10 }, (_, i) => -40 + i * 3.2).flatMap((x) => [
        <Slab key={'p1' + x} min={[x, 0.09, -45]} max={[x + 0.12, 0.1, -39.5]} mat={m.paint} cast={false} />,
        <Slab key={'p2' + x} min={[x, 0.09, -27]} max={[x + 0.12, 0.1, -21.5]} mat={m.paint} cast={false} />,
      ])}
      {/* basement lining */}
      <Slab min={[-21.9, -8, 4]} max={[-21.6, -0.7, 18]} mat={m.concrete} />
      <Slab min={[3.6, -8, 4]} max={[3.9, -0.7, 12]} mat={m.concrete} />
      <Slab min={[-21.9, -8, 4]} max={[3.9, -0.7, 4.3]} mat={m.concrete} />
      {/* tunnel lining */}
      {([[-60, -22], [4, 44]] as [number, number][]).map(([a, b]) => <group key={a}>
        <Slab min={[a, -6, 12]} max={[b, -5.85, 18]} mat={m.concrete} />
        <Slab min={[a, -1.65, 12]} max={[b, -1.5, 18]} mat={m.concrete} />
        <Slab min={[a, -6, 12]} max={[b, -1.5, 12.2]} mat={m.concrete} />
      </group>)}
      <ViewpointLettering />
    </group>
  )
}

/** "VIEWPOINT VISTA" inlaid into the foundation slab: it IS the foundation. */
function ViewpointLettering() {
  const seam = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(COL.teal).multiplyScalar(2.2), toneMapped: false }), [])
  const flow = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (flow.current) { const t = clock.elapsedTime; flow.current.position.x = -70 + ((t * 14) % 140) }
    seam.color.set(COL.teal).multiplyScalar(0.6 + 1.8 * G.uCommission.value)
  })
  return (
    <group>
      <Sign p={[-58, -11.95, 18.02]} size={2.6} color={COL.teal} glow={1.6} anchorX="left" spacing={0.18}>VIEWPOINT VISTA</Sign>
      <Sign p={[-17.5, -11.95, 18.02]} size={0.62} color="#bfe9ec" glow={1.1} anchorX="left" font="mono" spacing={0.16} maxWidth={40}>SYSTEM OF RECORD · VIEWPOINT STAYS · EVERY SYSTEM STANDS ON IT</Sign>
      <Sign p={[70.02, -11.95, -15]} rot={[0, Math.PI / 2, 0]} size={2.2} color={COL.teal} glow={1.4} spacing={0.18}>VIEWPOINT VISTA</Sign>
      {/* inlaid seams: data running through the foundation */}
      <mesh material={seam} position={[0, -10.02, 18.03]}><boxGeometry args={[140, 0.07, 0.02]} /></mesh>
      <mesh material={seam} position={[0, -13.98, 18.03]}><boxGeometry args={[140, 0.07, 0.02]} /></mesh>
      <mesh ref={flow} material={seam} position={[0, -10.02, 18.05]}><boxGeometry args={[6, 0.16, 0.03]} /></mesh>
    </group>
  )
}

/* ---------------- the hospital ---------------- */
function Hospital() {
  const day = useStore((s) => s.hour)
  const mats = useMemo(() => {
    const front = curtainWall(8, 12), side = curtainWall(8, 8), pod = curtainWall(2, 18), podSide = curtainWall(2, 10)
    const glass = (cw: { map: THREE.Texture; emi: THREE.Texture }) => withEmi(solid({ color: '#ffffff', metalness: 0.05, roughness: 0.07, physical: true, envMapIntensity: 1.25 }) as THREE.MeshPhysicalMaterial, cw)
    const roof = pbr('brushed_concrete_03', { color: '#b8b6b0' })
    const fin = solid({ color: '#eceeed', roughness: 0.55, metalness: 0.05 })
    const ballast = pbr('gravel', { color: '#8f8b85' })
    return { fin, ballast, tower: [glass(side), glass(side), roof, roof, glass(front), glass(front)], podium: [glass(podSide), glass(podSide), roof, roof, glass(pod), glass(pod)], roof, metal: solid({ color: '#d9dcde', metalness: 0.8, roughness: 0.32 }), white: solid({ color: '#f1f1ef', roughness: 0.5, metalness: 0.1 }), dark: solid({ color: '#2a2f33', roughness: 0.6 }) }
  }, [])
  useEffect(() => {
    const night = THREE.MathUtils.clamp((8 - day) / 2, 0, 1)
    for (const m of [...mats.tower, ...mats.podium]) if ((m as any).emissiveMap) (m as any).emissiveIntensity = 0.35 + night * 1.4
  }, [day, mats])
  return (
    <group>
      <Slab min={[-13, 0, -22]} max={[13, 34, -6]} mat={mats.tower} unit={0} />
      {[[-13.25, -6.25], [12.75, -6.25], [-13.25, -22.25], [12.75, -22.25]].map(([x, z]) => <Slab key={x + ':' + z} min={[x, 0, z]} max={[x + 0.5, 35.2, z + 0.5]} mat={mats.fin} unit={2} />)}
      {Array.from({ length: 9 }, (_, i) => <Slab key={'b' + i} min={[-13.15, 3.9 + i * 4, -6.15]} max={[13.15, 4.15 + i * 4, -5.85]} mat={mats.fin} unit={2} />)}
      <Slab min={[-22, 0, -6]} max={[22, 8, 14]} mat={mats.podium} unit={0} />
      {/* podium parapet + ballast roof */}
      <Slab min={[-22.4, 7.6, 13.6]} max={[22.4, 8.6, 14.4]} mat={mats.fin} unit={2} />
      <Slab min={[-22.4, 7.6, -6.4]} max={[22.4, 8.6, -5.6]} mat={mats.fin} unit={2} />
      <Slab min={[-22.4, 7.6, -6.4]} max={[-21.6, 8.6, 14.4]} mat={mats.fin} unit={2} />
      <Slab min={[21.6, 7.6, -6.4]} max={[22.4, 8.6, 14.4]} mat={mats.fin} unit={2} />
      <Slab min={[-21.6, 8.0, -5.6]} max={[21.6, 8.1, 13.6]} mat={mats.ballast} unit={3} cast={false} />
      <Slab min={[-12.8, 34.0, -21.8]} max={[12.8, 34.1, -6.2]} mat={mats.ballast} unit={3} cast={false} />
      {([[-17, 2], [-17, -3], [-3, 9], [3, 9]] as [number, number][]).map(([x, z]) => <Slab key={'ru' + x + z} min={[x - 1.6, 8.1, z - 1.1]} max={[x + 1.6, 9.5, z + 1.1]} mat={mats.metal} unit={2} />)}
      <Slab min={[-22.2, 3.8, 13.85]} max={[22.2, 4.15, 14.2]} mat={mats.fin} unit={2} />
      {/* parapets + penthouse */}
      <Slab min={[-13.2, 34, -22.2]} max={[13.2, 35, -21.8]} mat={mats.roof} />
      <Slab min={[-13.2, 34, -6.2]} max={[13.2, 35, -5.8]} mat={mats.roof} />
      <Slab min={[-13.2, 34, -22.2]} max={[-12.8, 35, -5.8]} mat={mats.roof} />
      <Slab min={[12.8, 34, -22.2]} max={[13.2, 35, -5.8]} mat={mats.roof} />
      <Slab min={[-2, 34, -21]} max={[5, 38, -16]} mat={mats.metal} unit={2} />
      {/* entrance canopy */}
      <Slab min={[-7.5, 4.2, 14]} max={[7.5, 4.9, 17.4]} mat={mats.white} />
      {[-6.8, 6.8].map((x) => <Cyl key={x} p={[x, 2.1, 17]} r={0.18} h={4.2} mat={mats.metal} />)}
      <Sign p={[0, 4.55, 17.42]} size={0.38} color="#20262a" font="med" spacing={0.14}>WESTMERE REGIONAL MEDICAL CENTER · MAIN ENTRANCE</Sign>
      {/* emergency bay */}
      <Slab min={[12, 0, 14]} max={[21, 3.6, 17.6]} mat={mats.white} />
      <Sign p={[16.5, 3.0, 17.62]} size={0.55} color="#c8102e" font="heavy" spacing={0.16}>EMERGENCY</Sign>
      {/* building name on the tower crown */}
      <Sign p={[0, 33.3, -5.78]} size={1.05} color="#f4f6f6" font="heavy" spacing={0.3}>WESTMERE</Sign>
      <Helipad />
    </group>
  )
}
function withEmi(m: THREE.MeshPhysicalMaterial, cw: { map: THREE.Texture; emi: THREE.Texture }) {
  m.map = cw.map; m.emissiveMap = cw.emi; m.emissive = new THREE.Color('#ffd8a0'); m.emissiveIntensity = 0.4; m.needsUpdate = true
  return m
}

function Helipad() {
  const t = useMemo(() => canvasTex(512, 512, (x, W, H) => {
    x.fillStyle = '#3f4a46'; x.beginPath(); x.arc(W / 2, H / 2, W / 2 - 4, 0, Math.PI * 2); x.fill()
    x.strokeStyle = '#f2f2ee'; x.lineWidth = 14; x.beginPath(); x.arc(W / 2, H / 2, W / 2 - 40, 0, Math.PI * 2); x.stroke()
    x.fillStyle = '#f2f2ee'; x.font = 'bold 260px Inter, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('H', W / 2, H / 2 + 10)
  }), [])
  const m = useMemo(() => solid({ color: '#ffffff', roughness: 0.8 }), [])
  useEffect(() => { (m as any).map = t.tex; m.transparent = true; m.needsUpdate = true }, [m, t])
  return <mesh material={m} position={[14, 8.12, 4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[5, 48]} /></mesh>
}

/* ---------------- L · The Lobby ---------------- */
function Lobby() {
    return (
    <group>
      <ReelScreen reel="r1" zone="marketing" p={[-15.1, 4.35, 14.34]} w={10.4} h={5.85} label="L · THE LOBBY · MARKETING" />
    </group>
  )
}

/* ---------------- 2 · The Roof ---------------- */
function Roof() {
  const shimmer = useRef<THREE.Mesh>(null)
  const m = useMemo(() => ({ unit: solid({ color: '#d4d7d6', metalness: 0.55, roughness: 0.4, zone: 'sales' }), fan: solid({ color: '#2f3437', metalness: 0.7, roughness: 0.35, zone: 'sales' }), }), [])
  const h = useZoneHandlers('sales')
  useFrame(({ clock }) => {
    if (!shimmer.current) return
    const t = clock.elapsedTime
    shimmer.current.position.y = 37.9 + Math.sin(t * 2) * 0.15
    ;(shimmer.current.material as THREE.MeshBasicMaterial).opacity = (0.22 + 0.12 * Math.sin(t * 5)) * (1 - G.uCommission.value * 0.85)
  })
  return (
    <group>
      {([[-9, -18.5], [-2.5, -11.5], [-9, -11.5]] as [number, number][]).map(([x, z], i) => (
        <group key={i}>
          <Slab min={[x - 2.5, 35, z - 1.8]} max={[x + 2.5, 37.2, z + 1.8]} mat={m.unit} unit={2} />
          <Cyl p={[x - 1.2, 37.25, z]} r={0.85} h={0.1} mat={m.fan} />
          <Cyl p={[x + 1.2, 37.25, z]} r={0.85} h={0.1} mat={m.fan} />
        </group>
      ))}
      {/* RTU-4: the failing unit */}
      <group onClick={h.onClick} onPointerOver={h.onPointerOver} onPointerOut={h.onPointerOut}>
        <Slab min={[2, 35, -13.1]} max={[8, 37.6, -8.9]} mat={m.unit} unit={2} />
        <Cyl p={[3.6, 37.65, -11]} r={1.0} h={0.1} mat={m.fan} />
        <Cyl p={[6.4, 37.65, -11]} r={1.0} h={0.1} mat={m.fan} />
        <Sign p={[5, 36.3, -8.86]} size={0.5} color="#20262a" font="mono" spacing={0.1}>RTU-4</Sign>
      </group>
      <mesh ref={shimmer} position={[5, 37.9, -11]}>
        <cylinderGeometry args={[2.6, 1.7, 2.2, 24, 1, true]} />
        <meshBasicMaterial color="#ff6a2b" transparent opacity={0.25} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      {/* rooftop media frame on steel legs */}
      <ReelScreen reel="r2" zone="sales" p={[0, 26.7, -5.66]} w={20.4} h={11.475} label="2 · THE ROOF · SALES & QUOTING" />
    </group>
  )
}

/* ---------------- B · The Mechanical Room ---------------- */
function Basement() {
  const m = useMemo(() => ({
    chiller: solid({ color: '#5d7f8b', metalness: 0.55, roughness: 0.35, zone: 'service' }),
    skid: solid({ color: '#3b4246', metalness: 0.6, roughness: 0.5, zone: 'service' }),
    pipeCHW: solid({ color: '#2f7fb0', metalness: 0.2, roughness: 0.45, zone: 'service' }),
    pipeINS: solid({ color: '#e8e6df', roughness: 0.7, zone: 'service' }),
    panel: solid({ color: '#c8cccd', metalness: 0.4, roughness: 0.4, zone: 'service' }),
    led: new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff3d6').multiplyScalar(1.6), toneMapped: false }),
  }), [])
  const h = useZoneHandlers('service')
  return (
    <group>
      <group onClick={h.onClick} onPointerOver={h.onPointerOver} onPointerOut={h.onPointerOut}>
        <Cyl p={[-16.5, -6.2, 9]} r={1.5} h={8} axis="x" mat={m.chiller} />
        <Cyl p={[-16.5, -6.2, 14]} r={1.5} h={8} axis="x" mat={m.chiller} />
        <Slab min={[-20.9, -8, 7.3]} max={[-12.1, -7.5, 10.7]} mat={m.skid} unit={2} />
        <Slab min={[-20.9, -8, 12.3]} max={[-12.1, -7.5, 15.7]} mat={m.skid} unit={2} />
        <Sign p={[-16.5, -6.2, 15.52]} size={0.42} color="#f2f5f5" font="mono">CH-2</Sign>
        <Sign p={[-16.5, -6.2, 10.52]} size={0.42} color="#f2f5f5" font="mono">CH-1</Sign>
      </group>
      {[-4, -1].map((x) => <group key={x}><Cyl p={[x, -7.1, 9.5]} r={0.75} h={1.6} mat={m.chiller} /><Cyl p={[x, -7.1, 14]} r={0.75} h={1.6} mat={m.chiller} /></group>)}
      <Cyl p={[-9, -1.25, 5.0]} r={0.42} h={25} axis="x" mat={m.pipeCHW} />
      <Cyl p={[-9, -1.25, 6.2]} r={0.42} h={25} axis="x" mat={m.pipeINS} />
      <Slab min={[1.2, -8, 5]} max={[3.4, -4.6, 6.4]} mat={m.panel} unit={1} />
      {[-18, -12, -6, 0].map((x) => <mesh key={x} material={m.led} position={[x, -0.85, 11]}><boxGeometry args={[3.2, 0.08, 0.3]} /></mesh>)}
      <pointLight position={[-9, -2.2, 12]} intensity={60} distance={18} color="#ffe7c4" />
      {/* the reel on the back wall, and stencilled wall paint */}
      <ReelScreen reel="r3" zone="service" p={[-6.2, -3.95, 4.46]} w={8.6} h={4.84} label="B · MECHANICAL ROOM · SERVICE" />
      <Sign p={[-21.2, -2.55, 4.36]} size={0.5} color="#f0c400" font="heavy" anchorX="left" spacing={0.08}>NO SIGNAL ZONE</Sign>
      <Sign p={[-21.2, -3.15, 4.36]} size={0.3} color="#e9eef0" font="mono" anchorX="left" spacing={0.12}>FIELD SERVICE · OFFLINE FIRST</Sign>
    </group>
  )
}

/* ---------------- the riser + utility tunnel ---------------- */
function RiserAndTunnel() {
  const m = useMemo(() => ({
    glass: solid({ color: '#cfe8e2', metalness: 0.2, roughness: 0.08, transparent: true, opacity: 0.34, physical: true, envMapIntensity: 1.4, zone: 'riser' }),
    frame: solid({ color: '#c9ced1', metalness: 0.8, roughness: 0.3, zone: 'riser' }),
    conduit: new THREE.MeshBasicMaterial({ color: new THREE.Color(COL.lime).multiplyScalar(1.6), toneMapped: false }),
    ins: solid({ color: '#eceae4', roughness: 0.7, zone: 'riser' }),
    chw: solid({ color: '#2f7fb0', roughness: 0.45, metalness: 0.2, zone: 'riser' }),
  }), [])
  useFrame(() => { m.conduit.color.set(COL.lime).multiplyScalar(0.45 + 1.4 * G.uCommission.value) })
  return (
    <group>
      <Slab min={[13, -2.4, -8]} max={[15.4, 36, -5.4]} mat={m.glass} cast={false} />
      {[-8, -5.4].map((z) => [13, 15.4].map((x) => <Slab key={x + ':' + z} min={[x - 0.08, -2.4, z - 0.08]} max={[x + 0.08, 36, z + 0.08]} mat={m.frame} unit={1} />))}
      <mesh material={m.conduit} position={[14.2, 16.8, -6.7]}><boxGeometry args={[0.26, 38.4, 0.26]} /></mesh>
      <Sign p={[15.43, 17.5, -6.7]} rot={[0, Math.PI / 2, Math.PI / 2]} size={0.82} color={COL.lime} glow={1.5} spacing={0.18}>SALESFORCE PLATFORM · MULESOFT · DATA 360</Sign>
      <Sign p={[14.2, 17.5, -5.37]} rot={[0, 0, Math.PI / 2]} size={0.82} color={COL.lime} glow={1.5} spacing={0.18}>SALESFORCE PLATFORM · MULESOFT · DATA 360</Sign>
      {/* tunnel: chilled water + the data trunk in one gallery */}
      {/* the tunnel stops at the basement walls; the basement stays open in section */}
      {([[-41, 38], [24, 40]] as [number, number][]).map(([cx, len]) => <group key={cx}>
        <Cyl p={[cx, -4.9, 16.5]} r={0.55} h={len} axis="x" mat={m.chw} />
        <Cyl p={[cx, -3.6, 16.5]} r={0.55} h={len} axis="x" mat={m.ins} />
        <mesh material={m.conduit} position={[cx, -2.3, 14.3]}><boxGeometry args={[len, 0.24, 0.24]} /></mesh>
      </group>)}
      <Sign p={[24, -3.4, 12.25]} size={0.62} color="#e9eef0" font="mono" spacing={0.16}>UTILITY TUNNEL · CHILLED WATER + DATA</Sign>
      <Sign p={[-40, -3.4, 12.25]} size={0.62} color={COL.lime} glow={1.2} font="mono" spacing={0.16}>THE RISER · ONE PLATFORM UNDER THE WHOLE SITE</Sign>
    </group>
  )
}

/* ---------------- C · The Controls Room (Limbach job trailer) ---------------- */
function Trailer() {
  const nav = useNavigate()
  const focus = useStore((s) => s.focus)
  const m = useMemo(() => ({
    siding: pbr('box_profile_metal_sheet', { color: '#f2f3f1', metalness: 0.5, roughness: 0.5, zone: 'integration' }),
    container: pbr('box_profile_metal_sheet', { color: '#1d7a46', metalness: 0.45, roughness: 0.55 }),
    container2: pbr('box_profile_metal_sheet', { color: '#3a4146', metalness: 0.45, roughness: 0.55 }),
    glass: solid({ color: '#26353e', metalness: 0.4, roughness: 0.1, physical: true, zone: 'integration' }),
    skirt: solid({ color: '#5a6064', roughness: 0.8, zone: 'integration' }),
    stripeG: solid({ color: COL.green, roughness: 0.5, zone: 'integration' }),
    stripeT: solid({ color: COL.teal, roughness: 0.5, zone: 'integration' }),
    steel: solid({ color: '#3a4044', metalness: 0.7, roughness: 0.4 }),
    door: new THREE.MeshBasicMaterial({ color: new THREE.Color(COL.lime).multiplyScalar(1.4), toneMapped: false, transparent: true, opacity: 0.85 }),
  }), [])
  const h = useZoneHandlers('integration')
  return (
    <group>
      <group onClick={h.onClick} onPointerOver={h.onPointerOver} onPointerOut={h.onPointerOut}>
        <Slab min={[-53, 0.1, 0.2]} max={[-39, 0.8, 4.8]} mat={m.skirt} unit={2} />
        <Slab min={[-53, 0.8, 0]} max={[-39, 4.6, 5]} mat={m.siding} unit={7} />
        <Slab min={[-53.02, 3.15, 5.0]} max={[-38.98, 3.45, 5.04]} mat={m.stripeG} cast={false} />
        <Slab min={[-53.02, 2.85, 5.0]} max={[-38.98, 3.1, 5.04]} mat={m.stripeT} cast={false} />
        {[-51.5, -48.7, -45.9].map((x) => <Slab key={x} min={[x, 1.6, 5.0]} max={[x + 2.2, 2.7, 5.05]} mat={m.glass} cast={false} />)}
        <Slab min={[-42.2, 0.8, 5.0]} max={[-40.8, 3.5, 5.06]} mat={m.glass} cast={false} />
        <Sign p={[-52.6, 4.05, 5.06]} size={0.62} color={COL.charcoal} font="heavy" anchorX="left" spacing={0.06}>LIMBACH</Sign>
        {/* upper module */}
        <Slab min={[-53, 4.6, 0]} max={[-39, 9.0, 5]} mat={m.siding} unit={7} />
        <Slab min={[-53.05, 4.55, -0.05]} max={[-38.95, 4.7, 5.05]} mat={m.skirt} unit={2} />
        {[-43.6, -41.4].map((x) => <Slab key={'u' + x} min={[x, 6.3, 5.0]} max={[x + 1.8, 7.6, 5.05]} mat={m.glass} cast={false} />)}
        <Slab min={[-53.02, 8.25, 5.0]} max={[-38.98, 8.5, 5.04]} mat={m.stripeG} cast={false} />
      </group>
      {/* steps */}
      {[0, 1, 2].map((s) => <Slab key={s} min={[-42.4, 0.1, 5 + s * 0.4]} max={[-40.6, 0.8 - s * 0.25, 5.4 + s * 0.4]} mat={m.steel} unit={1} />)}
      {/* the reel on a site screen beside the trailer */}
      <ReelScreen reel="r4" zone="integration" p={[-48.4, 7.15, 5.16]} w={6.4} h={3.6} label="C · CONTROLS ROOM" />
      {/* Limbach site containers */}
      <Slab min={[-58, 0.1, -10]} max={[-46, 2.7, -7.6]} mat={m.container} unit={2.4} />
      <Sign p={[-52, 1.7, -7.55]} size={0.9} color="#ffffff" font="heavy" spacing={0.08}>LIMBACH</Sign>
      <Slab min={[-58, 0.1, -16]} max={[-46, 2.7, -13.6]} mat={m.container2} unit={2.4} />
      {/* a door that isn't on the drawings (CTO room) */}
      {focus === 'integration' && (
        <mesh material={m.door} position={[-46, 2.2, -0.03]} onClick={(e) => { e.stopPropagation(); nav('/cto') }} onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}>
          <planeGeometry args={[1.0, 2.1]} />
        </mesh>
      )}
    </group>
  )
}

/* ---------------- site dressing: trees, cars, lamps ---------------- */
function Dressing() {
  const trees = useMemo(() => {
    const t: [number, number, number][] = []
    let s = 7
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280 }
    for (let i = 0; i < 14; i++) t.push([-67 + i * 3.4, 13 + rnd() * 1.2, 0.8 + rnd() * 0.5])
    for (let i = 0; i < 9; i++) t.push([22 + i * 3.9, 13.6, 0.8 + rnd() * 0.4])
    for (let i = 0; i < 8; i++) t.push([-67, -44 + i * 5.5, 0.9 + rnd() * 0.5])
    for (let i = 0; i < 6; i++) t.push([62 + rnd() * 4, -40 + i * 8, 1 + rnd() * 0.5])
    for (let i = 0; i < 5; i++) t.push([-30 + i * 9, -16, 0.7 + rnd() * 0.3])
    return t
  }, [])
  const fol = useRef<THREE.InstancedMesh>(null), trunk = useRef<THREE.InstancedMesh>(null)
  const foliage = useMemo(() => solid({ color: '#4f7a3c', roughness: 0.9 }), [])
  const bark = useMemo(() => solid({ color: '#5a4636', roughness: 0.95 }), [])
  useEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color()
    let k = 0
    trees.forEach(([x, z, s], i) => {
      for (let j = 0; j < 5; j++) {
        const a = j * 2.4 + i
        const rr = j === 0 ? 0 : 0.75
        o.position.set(x + Math.cos(a) * rr * s, (2.9 + (j === 0 ? 0.5 : (j % 2) * 0.45)) * s, z + Math.sin(a) * rr * s)
        o.scale.set((j === 0 ? 1.25 : 0.95) * s, (j === 0 ? 1.15 : 0.85) * s, (j === 0 ? 1.25 : 0.95) * s); o.rotation.set(j, i, j * 0.7); o.updateMatrix()
        fol.current?.setMatrixAt(k, o.matrix)
        c.setHSL(0.24 + ((i * 13 + j * 7) % 10) / 160, 0.42, 0.26 + ((i + j) % 4) * 0.025); fol.current?.setColorAt(k, c)
        k++
      }
      o.position.set(x, 1.2 * s, z); o.scale.set(0.22 * s, 2.4 * s, 0.22 * s); o.rotation.set(0, 0, 0); o.updateMatrix(); trunk.current?.setMatrixAt(i, o.matrix)
    })
    if (fol.current) { fol.current.instanceMatrix.needsUpdate = true; if (fol.current.instanceColor) fol.current.instanceColor.needsUpdate = true }
    if (trunk.current) trunk.current.instanceMatrix.needsUpdate = true
  }, [trees])
  const cars = useMemo(() => {
    const c: { x: number; z: number; col: string }[] = []
    const cols = ['#e8e8e6', '#1c1f22', '#8b9196', '#7c1d24', '#25406b', '#d7d7d2', '#4a4f53']
    let k = 0
    for (const row of [-42.2, -24.2]) for (let i = 0; i < 9; i++) if ((i * 5 + row) % 3 !== 0) { c.push({ x: -38.4 + i * 3.2, z: row, col: cols[k++ % cols.length] }) }
    return c
  }, [])
  const carMats = useMemo(() => Object.fromEntries(['#e8e8e6', '#1c1f22', '#8b9196', '#7c1d24', '#25406b', '#d7d7d2', '#4a4f53'].map((col) => [col, solid({ color: col, metalness: 0.65, roughness: 0.3 })])), [])
  const glass = useMemo(() => solid({ color: '#1a2228', metalness: 0.4, roughness: 0.1 }), [])
  const lamp = useMemo(() => solid({ color: '#3c4246', metalness: 0.7, roughness: 0.4 }), [])
  return (
    <group>
      <instancedMesh ref={trunk} args={[undefined, bark, trees.length]} castShadow><cylinderGeometry args={[1, 1.3, 1, 7]} /></instancedMesh>
      <instancedMesh ref={fol} args={[undefined, foliage, trees.length * 5]} castShadow receiveShadow><icosahedronGeometry args={[1, 2]} /></instancedMesh>
      {cars.map((c, i) => (
        <group key={i} position={[c.x + 1.5, 0.1, c.z]}>
          <mesh material={carMats[c.col]} position={[0, 0.55, 0]} castShadow><boxGeometry args={[1.8, 0.8, 4.2]} /></mesh>
          <mesh material={glass} position={[0, 1.1, -0.1]} castShadow><boxGeometry args={[1.6, 0.55, 2.2]} /></mesh>
        </group>
      ))}
      {[-60, -40, -20, 0, 20, 40, 60].map((x) => (
        <group key={x} position={[x, 0, 15.3]}>
          <mesh material={lamp} position={[0, 2.5, 0]} castShadow><cylinderGeometry args={[0.07, 0.1, 5, 8]} /></mesh>
          <mesh material={lamp} position={[0, 5, 0.5]}><boxGeometry args={[0.3, 0.12, 1.1]} /></mesh>
        </group>
      ))}
    </group>
  )
}

/** A dark studio table the model stands on: catches the soft shadow, fades into fog. */
function StudioFloor() {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1a1e21', roughness: 0.82, metalness: 0.05 }), [])
  return <mesh material={m} rotation={[-Math.PI / 2, 0, 0]} position={[0, -14.02, -15]} receiveShadow><planeGeometry args={[2400, 2400]} /></mesh>
}

export function RealSite() {
  return (
    <group>
      <StudioFloor />
      <Plinth />
      <Hospital />
      <Lobby />
      <Roof />
      <Basement />
      <RiserAndTunnel />
      <Trailer />
      <Dressing />
    </group>
  )
}

export type { PBRSet }
