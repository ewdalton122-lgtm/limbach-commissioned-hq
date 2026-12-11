import { useMemo } from 'react'
import * as THREE from 'three'
import { G } from './materials'

const VS = /* glsl */ `
varying vec2 vUv; varying vec3 vW;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`
const FS = /* glsl */ `
uniform vec3 uCol; uniform float uTime, uOn, uPhase; varying vec2 vUv; varying vec3 vW;
void main(){
  float edge = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
  float flow = pow(clamp(0.5 + 0.5 * sin(vUv.x * 0.9 - uTime * 1.6 + uPhase), 0.0, 1.0), 8.0);
  float fade = smoothstep(420.0, 240.0, length(vW.xz));
  vec3 c = uCol * (0.55 + 0.35 * uOn + flow * (0.4 + 1.1 * uOn));
  gl_FragColor = vec4(max(c, vec3(0.0)), clamp(edge * fade * (0.55 + 0.4 * uOn), 0.0, 1.0));
  #include <colorspace_fragment>
}`

/** The Limbach ribbon (teal, green, lime) sweeping across the floor the site stands on, flowing when commissioned. */
export function Ribbon() {
  const strands = useMemo(() => {
    const pts = [[-420, -30], [-250, 10], [-120, 30], [-10, 34], [92, 28], [150, -14], [240, -96], [380, -170]].map(([x, z]) => new THREE.Vector3(x, 0, z))
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal')
    const N = 360, W = 2.8, GAP = 0.7
    const L = curve.getLength()
    return ['#00B0BC', '#00A854', '#D0DC14'].map((col, k) => {
      const off = (k - 1) * (W + GAP)
      const pos: number[] = [], uv: number[] = [], idx: number[] = []
      for (let i = 0; i <= N; i++) {
        const u = i / N
        const p = curve.getPointAt(u), t = curve.getTangentAt(u)
        const n = new THREE.Vector3(-t.z, 0, t.x).normalize()
        const a = p.clone().addScaledVector(n, off - W / 2), b = p.clone().addScaledVector(n, off + W / 2)
        const y = -15.47 + k * 0.004
        pos.push(a.x, y, a.z, b.x, y, b.z)
        uv.push(u * L / 10, 0, u * L / 10, 1)
        if (i < N) { const j = i * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2) }
      }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
      g.setIndex(idx)
      const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
        uniforms: { uCol: { value: new THREE.Color(col) }, uTime: G.uTime, uOn: G.uCommission, uPhase: { value: k * 0.9 } } })
      return { g, m }
    })
  }, [])
  return <group>{strands.map((s, i) => <mesh key={i} geometry={s.g} material={s.m} renderOrder={2} />)}</group>
}
