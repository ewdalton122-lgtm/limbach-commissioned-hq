import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import { useNavigate } from 'react-router-dom'
import { curtainWall, pbr, solid, videoTex, worldBox, canvasTex, withOverlay, type PBRSet } from './pbr'
import { G } from './materials'
import { useStore } from '../store'
import { asset, media, reelById } from '../content'
import { SCREENS, type ScreenDef } from './screens'
import { Ribbon } from './Ribbon'

const FONT = () => asset('fonts/inter-latin-800-normal.woff')
const FONT_MED = () => asset('fonts/inter-latin-600-normal.woff')
const FONT_MONO = () => asset('fonts/ibm-plex-mono-latin-500-normal.woff')

/** Flat, unlit sign colour: reads the same from every angle (no reflections, no shimmer). */
const flat = (color: string, zone = 'site') => withOverlay(new THREE.MeshBasicMaterial({ color }), zone)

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
function Sign({ children, p, rot = [0, 0, 0], size = 1, color = '#ffffff', glow = 0, font = 'heavy', anchorX = 'center', anchorY = 'middle', spacing = 0.04, maxWidth, opacity = 1, outline }: { children: ReactNode; p: V3; rot?: V3; size?: number; color?: string; glow?: number; font?: 'heavy' | 'med' | 'mono'; anchorX?: any; anchorY?: any; spacing?: number; maxWidth?: number; opacity?: number; outline?: string }) {
  const intro = useStore((s) => s.intro)
  const f = font === 'mono' ? FONT_MONO() : font === 'med' ? FONT_MED() : FONT()
  return (
    <Text position={p} rotation={rot} fontSize={size} font={f} anchorX={anchorX} anchorY={anchorY} letterSpacing={spacing} maxWidth={maxWidth} visible={intro === 'done' || intro === 'reveal'} outlineWidth={outline ? size * 0.06 : 0} outlineColor={outline || '#000'}>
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
const SCREEN_VS = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const SCREEN_FS = /* glsl */ `
uniform sampler2D map; uniform float uTime, uBright, uHover, uSeed; varying vec2 vUv;
void main(){
  vec3 c = texture2D(map, vUv).rgb;
  c = clamp((c - 0.5) * 1.1 + 0.5, 0.0, 1.0);
  float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, 1.15);
  // a light sweep crosses the glass every few seconds
  float ph = fract(uTime / 6.5 + uSeed);
  float sx = vUv.x * 0.8 + vUv.y * 0.35 - (ph * 2.6 - 0.8);
  c += vec3(0.30, 0.42, 0.45) * exp(-sx * sx * 90.0) * 0.55;
  vec2 e = min(vUv, 1.0 - vUv);
  c *= uBright * mix(0.82, 1.0, smoothstep(0.0, 0.04, min(e.x, e.y)));
  c += vec3(0.0, 0.69, 0.74) * uHover * 0.16;
  gl_FragColor = vec4(max(c, vec3(0.0)), 1.0);
  #include <colorspace_fragment>
}`
const CHASE_FS = /* glsl */ `
uniform float uTime, uHover; uniform vec3 uCol; uniform vec2 uSize, uInner; varying vec2 vUv;
void main(){
  vec2 p = (vUv - 0.5) * uSize;
  vec2 q = abs(p) - uInner * 0.5;
  if (max(q.x, q.y) < 0.0) discard;
  float a = atan(p.y, p.x) / 6.2831853;
  // antialiased dashes; when they get too small on screen they settle into a steady glow instead of crawling
  float k = a * 30.0 - uTime * 0.5;
  float w = clamp(fwidth(k), 0.0001, 1.0);
  float f = fract(k);
  float dash = smoothstep(0.25 - w, 0.25 + w, f) * smoothstep(0.75 + w, 0.75 - w, f);
  dash = mix(dash, 0.5, smoothstep(0.15, 0.45, w));
  vec3 c = uCol * clamp(0.25 + 1.9 * dash, 0.0, 2.2) * (1.0 + uHover * 1.4);
  gl_FragColor = vec4(max(c, vec3(0.0)), 1.0);
  #include <colorspace_fragment>
}`

/** A reel playing on the building: an LED media wall with chase lights and a lettered rail. Click to go inside. */
function ReelScreen({ def }: { def: ScreenDef }) {
  const { reel, zone, p, rotY, w, h, label } = def
  const r = reelById(reel)!
  const vt = useMemo(() => videoTex(media((r.files as any).wall || r.files.loop || r.files.small)), [r])
  const poster = useMemo(() => { const t = posterLoader.load(media(r.files.poster)); t.colorSpace = THREE.SRGBColorSpace; return t }, [r])
  const seed = useMemo(() => Math.random(), [])
  const mat = useMemo(() => new THREE.ShaderMaterial({ vertexShader: SCREEN_VS, fragmentShader: SCREEN_FS, toneMapped: false, uniforms: { map: { value: poster }, uTime: G.uTime, uBright: { value: 1 }, uHover: { value: 0 }, uSeed: { value: seed } } }), [poster, seed])
  const accent = useMemo(() => new THREE.Color(zone === 'sales' ? COL.green : zone === 'marketing' ? COL.lime : zone === 'service' ? COL.teal : COL.sf), [zone])
  const railH = Math.max(0.9, w * 0.07)
  const b = Math.max(0.16, w * 0.012)
  const outerW = w + b * 2, outerH = h + b * 2 + railH
  const chaseW = outerW + 0.36, chaseH = outerH + 0.36
  const chase = useMemo(() => new THREE.ShaderMaterial({ vertexShader: SCREEN_VS, fragmentShader: CHASE_FS, toneMapped: false, uniforms: { uTime: G.uTime, uHover: { value: 0 }, uCol: { value: accent }, uSize: { value: new THREE.Vector2(chaseW, chaseH) }, uInner: { value: new THREE.Vector2(outerW - 0.02, outerH - 0.02) } } }), [accent, chaseW, chaseH, outerW, outerH])
  const bezel = useMemo(() => solid({ color: '#0c0e0f', metalness: 0.55, roughness: 0.38 }), [])
  const sheen = useMemo(() => solid({ color: '#ffffff', metalness: 1, roughness: 0.06, transparent: true, opacity: 0.06, physical: true }), [])
  const dot = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3b30').multiplyScalar(2), toneMapped: false, transparent: true }), [])
  const live = useRef(false)
  const hovered = useStore((s) => s.hovered)
  const h2 = useZoneHandlers(zone)
  useFrame(({ clock }, dt) => {
    const v = vt.video
    // latch on the video once it is really playing, so the wall never flickers back to the poster on loop
    if (!live.current && v.readyState >= 2 && v.currentTime > 0.05) { live.current = true; mat.uniforms.map.value = vt.tex }
    const target = 0.6 + 0.6 * G.uCommission.value
    mat.uniforms.uBright.value += (target - mat.uniforms.uBright.value) * Math.min(1, dt * 3)
    const hv = hovered === zone ? 1 : 0
    mat.uniforms.uHover.value += (hv - mat.uniforms.uHover.value) * Math.min(1, dt * 6)
    chase.uniforms.uHover.value = mat.uniforms.uHover.value
    dot.opacity = 0.35 + 0.65 * (Math.sin(clock.elapsedTime * 4 + seed * 6) > 0 ? 1 : 0)
  })
  const railY = -h / 2 - railH / 2
  // rail lettering as big as the rail allows, without the label running into GO INSIDE
  const ls = Math.min(railH * 0.48, (w * 0.94) / ((label.length + 13) * 0.74))
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <mesh material={chase} position={[0, -railH / 2, -0.1]} raycast={() => null}><planeGeometry args={[chaseW, chaseH]} /></mesh>
      <mesh material={bezel} position={[0, -railH / 2, -0.06]} castShadow receiveShadow {...h2}><boxGeometry args={[outerW, outerH, 0.12]} /></mesh>
      <mesh material={mat} position={[0, 0, 0.004]} {...h2}><planeGeometry args={[w, h]} /></mesh>
      <mesh material={sheen} position={[0, 0, 0.012]} raycast={() => null}><planeGeometry args={[w, h]} /></mesh>
      <mesh material={dot} position={[-w / 2 + ls * 0.45, railY, 0.012]}><circleGeometry args={[ls * 0.28, 20]} /></mesh>
      <Sign p={[-w / 2 + ls * 1.05, railY, 0.012]} size={ls} font="heavy" anchorX="left" color="#ffffff" glow={1.05} spacing={0.08}>{label}</Sign>
      <Sign p={[w / 2 - 0.05, railY, 0.012]} size={ls} font="heavy" anchorX="right" color={COL.lime} glow={1.3} spacing={0.08}>{'GO INSIDE  ›'}</Sign>
    </group>
  )
}

/** A brand mark printed on the building, from the real logo artwork. With `h`, it is drawn on an opaque white panel (optionally captioned). */
function LogoSign({ src, p, w, h, rot = [0, 0, 0], pad = 0.1, caption }: { src: string; p: V3; w: number; h?: number; rot?: V3; pad?: number; caption?: string }) {
  const [t, setT] = useState<{ tex: THREE.Texture; a: number } | null>(null)
  useEffect(() => {
    const img = new Image(); img.crossOrigin = 'anonymous'
    img.onload = () => {
      const ia = img.height / img.width || 0.19
      const c = document.createElement('canvas'); c.width = 2048; c.height = Math.round(2048 * (h ? h / w : ia))
      const x = c.getContext('2d')!
      if (h) {
        x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height)
        const capH = caption ? c.height * 0.28 : 0
        const boxW = c.width * (1 - pad * 2), boxH = (c.height - capH) * (1 - pad * 2)
        const lw = Math.min(boxW, boxH / ia), lh = lw * ia
        x.drawImage(img, (c.width - lw) / 2, (c.height - capH - lh) / 2 + (c.height - capH) * pad * 0.4, lw, lh)
        if (caption) { x.fillStyle = '#16181a'; x.font = `800 ${Math.round(capH * 0.74)}px Inter, Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(caption, c.width / 2, c.height - capH * 0.62) }
      } else x.drawImage(img, 0, 0, c.width, c.height)
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
      setT({ tex, a: c.height / c.width })
    }
    img.src = src
  }, [src, w, h, pad, caption])
  if (!t) return null
  return <mesh position={p} rotation={rot}><planeGeometry args={[w, h ?? w * t.a]} /><meshBasicMaterial map={t.tex} transparent={!h} toneMapped={false} /></mesh>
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
      <Slab min={[-70, -15.5, -48]} max={[70, -10, 18]} mat={m.bedrock} unit={8} />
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
  const vp = useMemo(() => ({
    face: flat('#ffffff', 'foundation'),
    side: solid({ color: '#5d6a6e', roughness: 0.85, metalness: 0, zone: 'foundation' }),
    sub: flat(COL.lime, 'foundation'),
    subSide: solid({ color: '#5f6420', roughness: 0.85, metalness: 0, zone: 'foundation' }),
  }), [])
  const flow = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (flow.current) { const t = clock.elapsedTime; flow.current.position.x = -70 + ((t * 14) % 140) }
    seam.color.set(COL.teal).multiplyScalar(0.6 + 1.8 * G.uCommission.value)
  })
  return (
    <group>
      {/* the name stands proud of the slab in solid letters: Viewpoint is the foundation */}
      <Sign p={[-66.5, -12.75, 18.04]} size={4.4} color="#ffffff" glow={1} font="heavy" anchorX="left" spacing={0.02}>VIEWPOINT VISTA</Sign>
      <Sign p={[-14.5, -12.75, 18.04]} size={1.8} color={COL.lime} glow={1} font="heavy" anchorX="left" spacing={0.03}>SYSTEM OF RECORD · VIEWPOINT STAYS · EVERY SYSTEM STANDS ON IT</Sign>
      <Sign p={[70.04, -11.9, -15]} rot={[0, Math.PI / 2, 0]} size={3.6} color="#ffffff" glow={1} font="heavy" spacing={0.02}>VIEWPOINT VISTA</Sign>
      <Sign p={[70.04, -14.45, -15]} rot={[0, Math.PI / 2, 0]} size={1.15} color={COL.lime} glow={1} font="heavy" spacing={0.03}>SYSTEM OF RECORD · VIEWPOINT STAYS</Sign>
      {/* inlaid seams: data running through the foundation */}
      <mesh material={seam} position={[0, -10.02, 18.03]}><boxGeometry args={[140, 0.07, 0.02]} /></mesh>
      <mesh material={seam} position={[0, -15.45, 18.03]}><boxGeometry args={[140, 0.07, 0.02]} /></mesh>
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
      <Slab min={[-13.2, 34, -6.2]} max={[13.2, 36.0, -5.8]} mat={mats.dark} unit={2} />
      <Slab min={[-13.2, 34, -22.2]} max={[-12.8, 35, -5.8]} mat={mats.roof} />
      <Slab min={[12.8, 34, -22.2]} max={[13.2, 35, -5.8]} mat={mats.roof} />
      <Slab min={[-2, 34, -21]} max={[5, 38, -16]} mat={mats.metal} unit={2} />
      {/* entrance canopy */}
      <Slab min={[-7.5, 4.2, 14]} max={[7.5, 4.9, 17.4]} mat={mats.white} />
      {[-6.8, 6.8].map((x) => <Cyl key={x} p={[x, 2.1, 17]} r={0.18} h={4.2} mat={mats.metal} />)}
      <Sign p={[0, 4.55, 17.42]} size={0.56} color="#1a1f22" font="heavy" spacing={0.08}>WESTMERE REGIONAL MEDICAL CENTER</Sign>
      {/* emergency bay */}
      <Slab min={[12, 0, 14]} max={[21, 3.6, 17.6]} mat={mats.white} />
      <Sign p={[16.5, 2.85, 17.62]} size={0.95} color="#c8102e" font="heavy" spacing={0.1}>EMERGENCY</Sign>
      {/* building name on the tower crown */}
      <Sign p={[0, 35.0, -5.76]} size={1.5} color="#f4f6f6" glow={1.15} font="heavy" spacing={0.32}>WESTMERE</Sign>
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
      <ReelScreen def={SCREENS.marketing} />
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
        <Sign p={[5, 36.3, -8.86]} size={0.85} color="#1a1f22" font="heavy" spacing={0.06}>RTU-4</Sign>
      </group>
      <mesh ref={shimmer} position={[5, 37.9, -11]}>
        <cylinderGeometry args={[2.6, 1.7, 2.2, 24, 1, true]} />
        <meshBasicMaterial color="#ff6a2b" transparent opacity={0.25} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      {/* rooftop media frame on steel legs */}
      <ReelScreen def={SCREENS.sales} />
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
        <Sign p={[-16.5, -6.2, 15.52]} size={0.75} color="#ffffff" font="heavy">CH-2</Sign>
        <Sign p={[-16.5, -6.2, 10.52]} size={0.75} color="#ffffff" font="heavy">CH-1</Sign>
      </group>
      {[-4, -1].map((x) => <group key={x}><Cyl p={[x, -7.1, 9.5]} r={0.75} h={1.6} mat={m.chiller} /><Cyl p={[x, -7.1, 14]} r={0.75} h={1.6} mat={m.chiller} /></group>)}
      <Cyl p={[-9, -1.25, 5.0]} r={0.42} h={25} axis="x" mat={m.pipeCHW} />
      <Cyl p={[-9, -1.25, 6.2]} r={0.42} h={25} axis="x" mat={m.pipeINS} />
      <Slab min={[1.2, -8, 5]} max={[3.4, -4.6, 6.4]} mat={m.panel} unit={1} />
      {[-18, -12, -6, 0].map((x) => <mesh key={x} material={m.led} position={[x, -0.85, 11]}><boxGeometry args={[3.2, 0.08, 0.3]} /></mesh>)}
      <pointLight position={[-9, -2.2, 12]} intensity={60} distance={18} color="#ffe7c4" />
      {/* the reel on the back wall, and stencilled wall paint */}
      {/* the reel stands in the cut-away, facing out of the section, so it reads from the street */}
      <ReelScreen def={SCREENS.service} />
      {[-8.9, -0.7].map((x) => <Slab key={'leg' + x} min={[x - 0.1, -8, 16.55]} max={[x + 0.1, -7.4, 16.75]} mat={m.skid} unit={1} />)}
      <Sign p={[-21.2, -1.75, 4.36]} size={0.95} color="#f0c400" font="heavy" anchorX="left" spacing={0.05}>B · MECHANICAL ROOM</Sign>
      <Sign p={[-21.2, -2.75, 4.36]} size={0.6} color="#ffffff" font="heavy" anchorX="left" spacing={0.06}>NO SIGNAL ZONE · FIELD SERVICE</Sign>
    </group>
  )
}

/* ---------------- the riser + utility tunnel ---------------- */
const BLADES = [
  { word: 'SALESFORCE', color: COL.teal, dark: true },
  { word: 'MULESOFT', color: COL.green, dark: true },
  { word: 'DATA 360', color: COL.lime, dark: true },
]
function RiserAndTunnel() {
  const m = useMemo(() => ({
    glass: solid({ color: '#7fa59d', metalness: 0.3, roughness: 0.06, transparent: true, opacity: 0.5, physical: true, envMapIntensity: 1.4, zone: 'riser' }),
    frame: solid({ color: '#c9ced1', metalness: 0.8, roughness: 0.3, zone: 'riser' }),
    conduit: new THREE.MeshBasicMaterial({ color: new THREE.Color(COL.lime).multiplyScalar(1.6), toneMapped: false }),
    ins: solid({ color: '#eceae4', roughness: 0.7, zone: 'riser' }),
    chw: solid({ color: '#2f7fb0', roughness: 0.45, metalness: 0.2, zone: 'riser' }),
  }), [])
  const bladeMats = useMemo(() => BLADES.map((b) => solid({ color: b.color, metalness: 0, roughness: 0.8, emissive: b.color, emissiveIntensity: 0.4, zone: 'riser' })), [])
  const letterMats = useMemo(() => ({
    white: flat('#ffffff', 'riser'),
    whiteSide: solid({ color: '#c9cfd1', roughness: 0.85, zone: 'riser' }),
    charcoal: flat('#16181a', 'riser'),
    charcoalSide: solid({ color: '#3b3f42', roughness: 0.85, zone: 'riser' }),
    crown: solid({ color: '#f4f5f3', roughness: 0.7, metalness: 0, zone: 'riser' }),
    crownEdge: solid({ color: COL.charcoal, roughness: 0.6, metalness: 0.2, zone: 'riser' }),
  }), [])
  useFrame(() => {
    const c = G.uCommission.value
    m.conduit.color.set(COL.lime).multiplyScalar(0.45 + 1.4 * c)
    // the blades carry their own colour, so they never fall into shadow and lose the lettering
    bladeMats.forEach((mm) => { (mm as THREE.MeshStandardMaterial).emissiveIntensity = 0.22 + 0.33 * c })
  })
  return (
    <group>
      {/* the riser IS the platform: three structural blades in the Limbach ribbon colours, each one a product in solid letters */}
      <group position={[17.1, 0, -7.6]} rotation={[0, 0.66, 0]}>
        <mesh material={m.glass} position={[0, 19.3, -1.45]}><boxGeometry args={[10.2, 43.4, 2.3]} /></mesh>
        {BLADES.map((b, i) => (
          <group key={b.word} position={[(i - 1) * 3.3, 0, 0]}>
            <mesh material={bladeMats[i]} position={[0, 19.3, 0]} castShadow receiveShadow><boxGeometry args={[2.95, 43.4, 1.4]} /></mesh>
            <Sign p={[0, 17.2, 0.72]} rot={[0, 0, Math.PI / 2]} size={2.85} color="#16181a" glow={1} font="heavy" anchorX="left" spacing={0.02}>{b.word}</Sign>
          </group>
        ))}
        {/* crown */}
        {/* crown: the Salesforce mark over ONE PLATFORM, on a white panel so it reads from anywhere */}
        <mesh material={letterMats.crownEdge} position={[0, 44.4, -0.3]} castShadow><boxGeometry args={[12.6, 7.4, 3.4]} /></mesh>
        <LogoSign src={asset('brand/salesforce/salesforce-logo-full-color.png')} p={[0, 44.4, 1.45]} w={12.0} h={6.8} pad={0.12} caption="ONE PLATFORM" />
      </group>
      {/* tunnel: chilled water + the data trunk in one gallery */}
      {/* the tunnel stops at the basement walls; the basement stays open in section */}
      {([[-41, 38], [24, 40]] as [number, number][]).map(([cx, len]) => <group key={cx}>
        <Cyl p={[cx, -4.9, 16.5]} r={0.55} h={len} axis="x" mat={m.chw} />
        <Cyl p={[cx, -3.6, 16.5]} r={0.55} h={len} axis="x" mat={m.ins} />
        <mesh material={m.conduit} position={[cx, -2.3, 14.3]}><boxGeometry args={[len, 0.24, 0.24]} /></mesh>
      </group>)}
      <Sign p={[24, -3.6, 12.25]} size={1.05} color="#ffffff" font="heavy" spacing={0.06}>UTILITY TUNNEL · CHILLED WATER + DATA</Sign>
      <Sign p={[-41, -3.6, 12.25]} size={1.05} color={COL.lime} glow={1.3} font="heavy" spacing={0.06}>ONE PLATFORM UNDER THE WHOLE SITE</Sign>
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
      {/* two-storey Limbach site office: the Controls Room */}
      <group onClick={h.onClick} onPointerOver={h.onPointerOver} onPointerOut={h.onPointerOut}>
        <Slab min={[-57.5, 0.1, 0.2]} max={[-38.5, 0.8, 4.8]} mat={m.skirt} unit={2} />
        <Slab min={[-57.5, 0.8, 0]} max={[-38.5, 4.6, 5]} mat={m.siding} unit={7} />
        <Slab min={[-57.55, 4.55, -0.05]} max={[-38.45, 4.72, 5.05]} mat={m.skirt} unit={2} />
        <Slab min={[-57.5, 4.72, 0]} max={[-38.5, 11.0, 5]} mat={m.siding} unit={7} />
        <Slab min={[-57.6, 10.9, -0.1]} max={[-38.4, 11.2, 5.1]} mat={m.skirt} unit={2} />
        {/* brand band on the ground floor */}
        <Slab min={[-57.52, 1.05, 5.0]} max={[-38.48, 1.3, 5.04]} mat={m.stripeT} cast={false} />
        <Slab min={[-57.52, 1.34, 5.0]} max={[-38.48, 1.59, 5.04]} mat={m.stripeG} cast={false} />
        {[-46.6, -43.9].map((x) => <Slab key={x} min={[x, 1.95, 5.0]} max={[x + 2.2, 3.55, 5.05]} mat={m.glass} cast={false} />)}
        <Slab min={[-41.1, 0.8, 5.0]} max={[-39.5, 3.75, 5.06]} mat={m.glass} cast={false} />
        {[-45.2, -42.4].map((x) => <Slab key={'u' + x} min={[x, 6.6, 5.0]} max={[x + 2.2, 8.4, 5.05]} mat={m.glass} cast={false} />)}
        <Slab min={[-45.4, 9.6, 5.0]} max={[-38.6, 9.85, 5.04]} mat={m.stripeG} cast={false} />
        {/* side lettering facing the street */}
        <Sign p={[-38.44, 9.3, 2.5]} rot={[0, Math.PI / 2, 0]} size={1.05} color={COL.charcoal} font="heavy" spacing={0.02}>LIMBACH</Sign>
        <Sign p={[-38.44, 8.1, 2.5]} rot={[0, Math.PI / 2, 0]} size={0.48} color={COL.green} font="heavy" spacing={0.04}>CONTROLS ROOM</Sign>
      </group>
      {/* rooftop channel letters, lit, so the name reads from across the site */}
      <group position={[-48, 11.2, 2.6]} rotation={[0, 0.32, 0]}>
        {[-4.6, 4.6].map((x) => <mesh key={x} position={[x, 0.7, -0.2]} castShadow><boxGeometry args={[0.14, 1.4, 0.14]} /><meshStandardMaterial color="#3a4044" metalness={0.7} roughness={0.4} /></mesh>)}
        <mesh position={[0, 0.5, -0.2]}><boxGeometry args={[9.6, 0.14, 0.14]} /><meshStandardMaterial color="#3a4044" metalness={0.7} roughness={0.4} /></mesh>
        <Sign p={[0, 1.55, 0]} size={2.3} color="#ffffff" glow={1.15} font="heavy" spacing={0.03} outline={COL.green}>LIMBACH</Sign>
      </group>
      <LogoSign src={asset('brand/limbach/limbach-logo-black.svg')} p={[-52.2, 3.05, 5.04]} w={9.6} />
      {/* steps */}
      {[0, 1, 2].map((s) => <Slab key={s} min={[-41.3, 0.1, 5 + s * 0.4]} max={[-39.3, 0.8 - s * 0.25, 5.4 + s * 0.4]} mat={m.steel} unit={1} />)}
      <ReelScreen def={SCREENS.integration} />
      {/* Limbach site containers */}
      <Slab min={[-58, 0.1, -10]} max={[-46, 2.7, -7.6]} mat={m.container} unit={2.4} />
      <Sign p={[-52, 1.45, -7.55]} size={1.35} color="#ffffff" font="heavy" spacing={0.04}>LIMBACH</Sign>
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
  return <mesh material={m} rotation={[-Math.PI / 2, 0, 0]} position={[0, -15.52, -15]} receiveShadow><planeGeometry args={[2400, 2400]} /></mesh>
}

export function RealSite() {
  return (
    <group>
      <StudioFloor />
      <Ribbon />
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
