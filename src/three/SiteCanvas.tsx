import { Suspense, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette, N8AO, HueSaturation, ToneMapping, BrightnessContrast } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { RealSite } from './RealSite'
import { Plant } from './Plant'
import { Riser } from './Flows'
import { Rig, Driver, ViewOffset } from './Rig'
import { IntroMap, RevealSite } from './Intro'
import { G } from './materials'
import { useStore } from '../store'
import { asset } from '../content'

/** Sun + sky fill, following the "one day at Westmere" slider. */
function Lights() {
  const sun = useRef<THREE.DirectionalLight>(null)
  const { scene } = useThree()
  const warm = new THREE.Color('#ffc58a'), noon = new THREE.Color('#fff6ea')
  useFrame(() => {
    const s = useStore.getState()
    const t = THREE.MathUtils.clamp((s.hour - 6.3) / 5.7, 0, 1)
    const elev = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(9, 58, t))
    const az = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(105, 150, t))
    const r = 220
    if (sun.current) {
      sun.current.position.set(Math.cos(az) * Math.cos(elev) * r, Math.sin(elev) * r, Math.sin(az) * Math.cos(elev) * r)
      sun.current.color.copy(warm).lerp(noon, t)
      sun.current.intensity = (2.6 + 2.2 * t) * (0.72 + 0.28 * G.uCommission.value)
    }
    ;(scene as any).environmentIntensity = (0.46 + 0.34 * t) * (0.8 + 0.2 * G.uCommission.value)
      })
  return (
    <>
      <directionalLight
        ref={sun} castShadow intensity={2.6}
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.05}
        shadow-camera-left={-120} shadow-camera-right={120} shadow-camera-top={120} shadow-camera-bottom={-120} shadow-camera-near={10} shadow-camera-far={520}
      />
      <hemisphereLight args={['#dceaff', '#6b5a48', 0.35]} />
    </>
  )
}

function Post() {
  const mode = useStore((s) => s.mode)
  const quality = useStore((s) => s.quality)
  if (quality !== 'high') return null
  return (
    <EffectComposer multisampling={4}>
      <N8AO aoRadius={2.4} intensity={2.2} distanceFalloff={1.2} quality="medium" halfRes />
      <Bloom mipmapBlur intensity={0.75} luminanceThreshold={1.05} luminanceSmoothing={0.15} radius={0.6} />
      <HueSaturation saturation={mode === 'today' ? -0.62 : mode === 'leaks' ? 0 : 0.06} />
      <BrightnessContrast brightness={mode === 'today' ? -0.04 : 0} contrast={mode === 'today' ? -0.06 : 0.04} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette eskil={false} offset={0.25} darkness={0.6} />
    </EffectComposer>
  )
}

export default function SiteCanvas() {
  const intro = useStore((s) => s.intro)
  const quality = useStore((s) => s.quality)
  const showSite = intro === 'reveal' || intro === 'done'
  return (
    <div className="stage3d" aria-hidden="true">
      <Canvas
        shadows={{ type: THREE.PCFSoftShadowMap }}
        dpr={[1, quality === 'high' ? 1.75 : 1]}
        camera={{ fov: 34, near: 0.5, far: 2400, position: [118, 66, 152] }}
        gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: quality === 'high' ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping }}
        onCreated={({ gl }) => gl.setClearColor('#0b0d0f')}
      >
        <Suspense fallback={null}>
          <Driver />
          <Rig />
          <ViewOffset />
          {showSite ? (
            <>
              <Environment files={asset('pbr/sky_2k.hdr')} />
              <fog attach="fog" args={['#0b0d0f', 330, 820]} />
              <Lights />
              <RealSite />
              <Plant />
              <Riser />
              {intro === 'reveal' && <RevealSite />}
            </>
          ) : (
            <IntroMap />
          )}
          <Post />
        </Suspense>
      </Canvas>
    </div>
  )
}
