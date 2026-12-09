import { Suspense, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing'
import * as THREE from 'three'
import { Westmere } from './Westmere'
import { Plant } from './Plant'
import { Riser } from './Flows'
import { Hotspots } from './Hotspots'
import { Rig, Driver, ViewOffset } from './Rig'
import { IntroMap, RevealSite } from './Intro'
import { G } from './materials'
import { useStore } from '../store'

function Sky() {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uDay: G.uDay, uCommission: G.uCommission, uThermal: G.uThermal },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec3 vP; uniform float uDay, uCommission, uThermal;
      void main(){
        float h = clamp(vP.y * 1.4 + 0.15, 0.0, 1.0);
        vec3 dawnLow = vec3(0.32, 0.17, 0.12), dawnHigh = vec3(0.05, 0.06, 0.12);
        vec3 dayLow = vec3(0.06, 0.16, 0.18), dayHigh = vec3(0.02, 0.05, 0.07);
        vec3 low = mix(dawnLow, dayLow, smoothstep(0.0, 0.6, uDay));
        vec3 high = mix(dawnHigh, dayHigh, uDay);
        vec3 col = mix(low, high, pow(h, 0.7));
        col = mix(col, vec3(0.03, 0.0, 0.06), uThermal * 0.7);
        gl_FragColor = vec4(col, 1.0);
      }`,
    side: THREE.BackSide, depthWrite: false,
  }), [])
  return <mesh material={mat} scale={900} renderOrder={-10}><sphereGeometry args={[1, 32, 16]} /></mesh>
}

function StartupDriver() {
  // When all checks are done, the plant start-up plays once (driven by store.startup in the overlay)
  useFrame(() => {})
  return null
}

export default function SiteCanvas() {
  const intro = useStore((s) => s.intro)
  const quality = useStore((s) => s.quality)
  const showSite = intro === 'reveal' || intro === 'done'
  return (
    <div className="stage3d" aria-hidden="true">
      <Canvas
        flat
        linear
        dpr={[1, quality === 'high' ? 1.75 : 1]}
        camera={{ fov: 34, near: 0.5, far: 2000, position: [92, 56, 118] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => gl.setClearColor('#0b0d0f')}
      >
        <Suspense fallback={null}>
          <Driver />
          <Rig />
          <ViewOffset />
          <StartupDriver />
          {showSite ? (
            <>
              <Sky />
              <Westmere />
              <Plant />
              <Riser />
              <Hotspots />
              {intro === 'reveal' && <RevealSite />}
            </>
          ) : (
            <IntroMap />
          )}
          {quality === 'high' && (
            <EffectComposer multisampling={0}>
              <Bloom mipmapBlur intensity={1.05} luminanceThreshold={0.62} luminanceSmoothing={0.2} radius={0.7} />
              <Noise opacity={0.035} />
              <Vignette eskil={false} offset={0.2} darkness={0.75} />
            </EffectComposer>
          )}
        </Suspense>
      </Canvas>
    </div>
  )
}
