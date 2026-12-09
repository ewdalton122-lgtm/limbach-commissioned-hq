import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'
import { geoAlbersUsa } from 'd3-geo'
import { mesh } from 'topojson-client'
import usTopo from 'us-atlas/states-albers-10m.json'
import { OFFICES } from '../content'
import { G, ribbonMaterial } from './materials'
import { useStore } from '../store'
import { VIEWS } from './Rig'

const S = 0.26
const proj = geoAlbersUsa().scale(1300).translate([487.5, 305])
const toXZ = (x: number, y: number): [number, number] => [(x - 487.5) * S, (y - 305) * S]

function mapGeometry() {
  const topo: any = usTopo
  const borders: any = mesh(topo, topo.objects.states, (a: any, b: any) => a !== b)
  const nation: any = mesh(topo, topo.objects.nation)
  const seg = (ml: any) => {
    const arr: number[] = []
    for (const line of ml.coordinates) for (let i = 0; i < line.length - 1; i++) {
      const [ax, az] = toXZ(line[i][0], line[i][1]); const [bx, bz] = toXZ(line[i + 1][0], line[i + 1][1])
      arr.push(ax, 0, az, bx, 0, bz)
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); return g
  }
  return { borders: seg(borders), nation: seg(nation) }
}

const RIB = ['#00B0BC', '#00A854', '#D0DC14']

function UsMap({ progress }: { progress: React.MutableRefObject<number> }) {
  const geo = useMemo(mapGeometry, [])
  const pins = useMemo(() => OFFICES.items.map((o) => {
    const p = proj([o.lng, o.lat])!
    const [x, z] = toXZ(p[0], p[1])
    return { ...o, v: new THREE.Vector3(x, 0, z) }
  }), [])
  const tampa = pins.find((p) => p.hq)!.v
  const ribbons = useMemo(() => pins.filter((p) => !p.hq).map((p, i) => {
    const mid = p.v.clone().lerp(tampa, 0.5); mid.y = 6 + p.v.distanceTo(tampa) * 0.18
    const curve = new THREE.QuadraticBezierCurve3(p.v.clone().setY(0.3), mid, tampa.clone().setY(0.3))
    const mat = ribbonMaterial(RIB[i % 3], 1.6)
    return { geo: new THREE.TubeGeometry(curve, 48, 0.16, 6, false), mat, delay: i * 0.035 }
  }), [pins, tampa])
  const nationMat = useMemo(() => new THREE.LineBasicMaterial({ color: new THREE.Color('#7fd0d4').multiplyScalar(1.4), transparent: true, opacity: 0.9 }), [])
  const borderMat = useMemo(() => new THREE.LineBasicMaterial({ color: '#7fd0d4', transparent: true, opacity: 0.32 }), [])
  const pinRefs = useRef<(THREE.Mesh | null)[]>([])
  useFrame(({ clock }) => {
    const p = progress.current
    ribbons.forEach((r) => { r.mat.uniforms.uProgress.value = THREE.MathUtils.clamp((p - 0.25 - r.delay) / 0.45, 0, 1) })
    pinRefs.current.forEach((m, i) => {
      if (!m) return
      const s = THREE.MathUtils.clamp((p - i * 0.012) / 0.15, 0, 1)
      m.scale.set(1, Math.max(0.001, s * (pins[i].hq ? 12 : 6) * (1 + 0.08 * Math.sin(clock.elapsedTime * 3 + i))), 1)
    })
    nationMat.opacity = THREE.MathUtils.clamp(p * 4, 0, 0.9)
    borderMat.opacity = THREE.MathUtils.clamp(p * 3, 0, 0.32)
  })
  // grid
  const grid = useMemo(() => {
    const arr: number[] = []
    for (let x = -150; x <= 150; x += 10) arr.push(x, -0.2, -100, x, -0.2, 100)
    for (let z = -100; z <= 100; z += 10) arr.push(-150, -0.2, z, 150, -0.2, z)
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); return g
  }, [])
  return (
    <group>
      <lineSegments geometry={grid}><lineBasicMaterial color="#7fd0d4" transparent opacity={0.06} /></lineSegments>
      <lineSegments geometry={geo.borders} material={borderMat} />
      <lineSegments geometry={geo.nation} material={nationMat} />
      {ribbons.map((r, i) => <mesh key={i} geometry={r.geo} material={r.mat} />)}
      {pins.map((p, i) => (
        <mesh key={i} ref={(m) => { pinRefs.current[i] = m }} position={[p.v.x, 0, p.v.z]} scale={[1, 0.001, 1]}>
          <cylinderGeometry args={[p.hq ? 0.9 : 0.6, p.hq ? 0.9 : 0.6, 1, 12]} />
          <meshBasicMaterial color={p.hq ? '#D0DC14' : '#00E0A0'} toneMapped={false} />
        </mesh>
      ))}
      <Html position={[tampa.x + 3, 3, tampa.z + 1]} zIndexRange={[15, 10]}>
        <div className="map-label">Tampa branch<span>· a job site in its territory</span></div>
      </Html>
    </group>
  )
}

/** Sequence: map → dive → (scene swap) reveal → done. */
export function IntroMap() {
  const { camera } = useThree()
  const setIntro = useStore((s) => s.setIntro)
  const progress = useRef(0)
  const tampa = useMemo(() => { const p = proj([-82.53, 27.96])!; const [x, z] = toXZ(p[0], p[1]); return new THREE.Vector3(x, 0, z) }, [])
  useEffect(() => {
    camera.position.set(0, 170, 150)
    camera.lookAt(0, 0, 10)
    const look = { x: 0, y: 0, z: 10 }
    const tl = gsap.timeline()
    tl.to(progress, { current: 1, duration: 4.4, ease: 'power1.inOut' }, 0)
    tl.to(camera.position, { x: 30, y: 110, z: 120, duration: 4.6, ease: 'sine.inOut', onUpdate: () => camera.lookAt(look.x, look.y, look.z) }, 0)
    tl.add(() => setIntro('dive'), 4.6)
    tl.to(look, { x: tampa.x, z: tampa.z, duration: 2.0, ease: 'power2.inOut' }, 4.6)
    tl.to(camera.position, { x: tampa.x + 4, y: 6, z: tampa.z + 9, duration: 2.0, ease: 'power3.in', onUpdate: () => camera.lookAt(look.x, look.y, look.z) }, 4.6)
    tl.add(() => setIntro('reveal'), 6.55)
    return () => { tl.kill() }
  }, [camera, setIntro, tampa])
  return <UsMap progress={progress} />
}

/** After the swap: the site builds up out of blueprint lines while the camera descends. */
export function RevealSite() {
  const { camera, controls } = useThree() as any
  const setIntro = useStore((s) => s.setIntro)
  useEffect(() => {
    G.uReveal.value = -16
    const v = VIEWS.home
    camera.position.set(40, 260, 230)
    camera.lookAt(...v.target)
    const tl = gsap.timeline({ onComplete: () => { G.uReveal.value = 999; setIntro('done') } })
    tl.to(G.uReveal, { value: 60, duration: 3.4, ease: 'power2.inOut' }, 0.15)
    tl.to(camera.position, {
      x: v.pos[0], y: v.pos[1], z: v.pos[2], duration: 3.6, ease: 'power3.out',
      onUpdate: () => { camera.lookAt(...v.target); if (controls) { controls.target.set(...v.target) } },
    }, 0)
    return () => { tl.kill() }
  }, [camera, controls, setIntro])
  return null
}
