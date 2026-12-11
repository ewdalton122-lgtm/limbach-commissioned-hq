import * as THREE from 'three'
import { G, ZU } from './materials'

/**
 * Photoreal material kit. Every material is a physically based MeshStandard/Physical material
 * with real textures, plus an injected overlay layer that keeps the site's signature modes:
 * thermal "where work leaks", the thermal lens, focus dimming and the blueprint build-in scan.
 */

const OVERLAY_COMMON = /* glsl */ `
uniform float uTime, uThermal, uReveal, uLensOn, uLit, uDim, uCommission;
uniform vec3 uLens;
uniform vec4 uLeaks[8];
varying vec3 vWorldT;
float ovHeat(vec3 p){
  float h = 0.04;
  for(int i=0;i<8;i++){ vec4 L = uLeaks[i]; vec3 d = p - L.xyz; h += L.w * exp(-dot(d,d) / 70.0); }
  h += 0.05 * sin(p.x*0.35 + uTime*1.3) * sin(p.z*0.3 - uTime);
  return clamp(h, 0.0, 1.0);
}
vec3 ovIron(float t){
  vec3 c0=vec3(0.03,0.0,0.10), c1=vec3(0.30,0.02,0.52), c2=vec3(0.78,0.08,0.32), c3=vec3(1.0,0.36,0.05), c4=vec3(1.0,0.78,0.16), c5=vec3(1.0,1.0,0.85);
  if(t<0.2) return mix(c0,c1,t/0.2);
  if(t<0.4) return mix(c1,c2,(t-0.2)/0.2);
  if(t<0.6) return mix(c2,c3,(t-0.4)/0.2);
  if(t<0.8) return mix(c3,c4,(t-0.6)/0.2);
  return mix(c4,c5,(t-0.8)/0.2);
}
float ovLens(){ return uLensOn * (1.0 - smoothstep(uLens.z - 2.5, uLens.z, distance(gl_FragCoord.xy, uLens.xy))); }
`
const OVERLAY_APPLY = /* glsl */ `
  if (vWorldT.y > uReveal + 0.02) discard;
  float ovT = max(uThermal, ovLens());
  vec3 ovTh = ovIron(ovHeat(vWorldT));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, ovTh, ovT * 0.92);
  gl_FragColor.rgb *= mix(0.38, 1.0, uDim);
  float ovScan = smoothstep(1.4, 0.0, abs(vWorldT.y - uReveal)) * step(uReveal, 500.0);
  gl_FragColor.rgb += vec3(0.55, 0.95, 1.0) * ovScan * 1.6;
  gl_FragColor.rgb = max(gl_FragColor.rgb, vec3(0.0));
  // blueprint under the build-in: below the scan line the model is solid, near it a cyan wire glow
`

export function withOverlay<T extends THREE.Material>(mat: T, zone = 'site'): T {
  const z = ZU[zone] || ZU.site
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uTime: G.uTime, uThermal: G.uThermal, uReveal: G.uReveal, uLensOn: G.uLensOn, uLens: G.uLens, uLeaks: G.uLeaks, uCommission: G.uCommission,
      uLit: z.lit, uDim: z.dim,
    })
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorldT;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 ovWp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          ovWp = instanceMatrix * ovWp;
        #endif
        vWorldT = (modelMatrix * ovWp).xyz;`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + OVERLAY_COMMON)
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n' + OVERLAY_APPLY)
  }
  mat.customProgramCacheKey = () => 'ovl-' + zone + '-' + mat.type
  return mat
}

/* ---------------- textures ---------------- */
const loader = new THREE.TextureLoader()
const texCache = new Map<string, THREE.Texture>()
const base = () => `${import.meta.env.BASE_URL}pbr/`
function tex(file: string, srgb: boolean) {
  const key = file + srgb
  if (!texCache.has(key)) {
    const t = loader.load(base() + file)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.anisotropy = 8
    if (srgb) t.colorSpace = THREE.SRGBColorSpace
    texCache.set(key, t)
  }
  return texCache.get(key)!
}

export type PBRSet = 'brushed_concrete_03' | 'concrete_pavement' | 'asphalt_02' | 'sparse_grass' | 'excavated_soil_wall' | 'gravel' | 'metal_plate' | 'box_profile_metal_sheet'

/** Textured PBR material. Geometry should carry world-scale UVs (1 UV unit = `scale` metres). */
export function pbr(set: PBRSet, o: { color?: string; metalness?: number; roughness?: number; zone?: string; normalScale?: number; envMapIntensity?: number } = {}) {
  const m = new THREE.MeshStandardMaterial({
    map: tex(`${set}_diff.jpg`, true),
    normalMap: tex(`${set}_nor.jpg`, false),
    roughnessMap: tex(`${set}_rough.jpg`, false),
    color: new THREE.Color(o.color || '#ffffff'),
    metalness: o.metalness ?? 0,
    roughness: o.roughness ?? 1,
    envMapIntensity: o.envMapIntensity ?? 1,
  })
  m.normalScale.setScalar(o.normalScale ?? 1)
  return withOverlay(m, o.zone)
}

/** Plain PBR material (painted steel, glass, plastics). */
export function solid(o: { color: string; metalness?: number; roughness?: number; zone?: string; emissive?: string; emissiveIntensity?: number; transparent?: boolean; opacity?: number; physical?: boolean; transmission?: number; envMapIntensity?: number; side?: THREE.Side }) {
  const P = o.physical ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial
  const m = new P({
    color: new THREE.Color(o.color), metalness: o.metalness ?? 0, roughness: o.roughness ?? 0.6,
    emissive: new THREE.Color(o.emissive || '#000000'), emissiveIntensity: o.emissiveIntensity ?? 1,
    transparent: !!o.transparent, opacity: o.opacity ?? 1, envMapIntensity: o.envMapIntensity ?? 1, side: o.side ?? THREE.FrontSide,
  } as any)
  if (o.physical && o.transmission) (m as THREE.MeshPhysicalMaterial).transmission = o.transmission
  return withOverlay(m, o.zone)
}

/* ---------------- geometry with world-scale UVs ---------------- */
/** Box whose UVs tile every `unit` metres on each face, so textures keep real-world scale. */
export function worldBox(w: number, h: number, d: number, unit = 4) {
  const g = new THREE.BoxGeometry(w, h, d)
  const uv = g.attributes.uv as THREE.BufferAttribute
  // face order: +x, -x, +y, -y, +z, -z; 4 verts each
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k
    uv.setXY(i, uv.getX(i) * dims[f][0] / unit, uv.getY(i) * dims[f][1] / unit)
  }
  uv.needsUpdate = true
  return g
}

/* ---------------- canvas textures ---------------- */
/** Curtain wall: glass bays, aluminium mullions and floor spandrels, with a lit-window emissive map. */
export function curtainWall(floors = 8, bays = 10, tint = '#7f97a6') {
  const W = 1024, H = 1024
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const e = document.createElement('canvas'); e.width = W; e.height = H
  const x = c.getContext('2d')!, ex = e.getContext('2d')!
  const fh = H / floors, bw = W / bays
  x.fillStyle = tint; x.fillRect(0, 0, W, H)
  ex.fillStyle = '#000'; ex.fillRect(0, 0, W, H)
  for (let f = 0; f < floors; f++) {
    for (let b = 0; b < bays; b++) {
      const gx = b * bw, gy = f * fh
      const g = x.createLinearGradient(gx, gy, gx + bw, gy + fh)
      const t = 0.85 + Math.random() * 0.25
      g.addColorStop(0, `rgba(${Math.round(38 * t)},${Math.round(58 * t)},${Math.round(72 * t)},1)`)
      g.addColorStop(0.55, `rgba(${Math.round(24 * t)},${Math.round(38 * t)},${Math.round(50 * t)},1)`)
      g.addColorStop(1, `rgba(${Math.round(52 * t)},${Math.round(74 * t)},${Math.round(90 * t)},1)`)
      x.fillStyle = g; x.fillRect(gx + 3, gy + fh * 0.22, bw - 6, fh * 0.74)
      if (Math.random() < 0.38) { ex.fillStyle = `rgba(255,${200 + Math.random() * 40},${150 + Math.random() * 60},${0.5 + Math.random() * 0.5})`; ex.fillRect(gx + 5, gy + fh * 0.26, bw - 10, fh * 0.66) }
    }
    // spandrel band
    x.fillStyle = '#dfe3e3'; x.fillRect(0, f * fh, W, fh * 0.2)
    x.fillStyle = '#9aa3a8'; x.fillRect(0, f * fh + fh * 0.2, W, 3)
  }
  for (let b = 0; b <= bays; b++) { x.fillStyle = '#cfd5d7'; x.fillRect(b * bw - 2, 0, 4, H) }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  const emi = new THREE.CanvasTexture(e); emi.colorSpace = THREE.SRGBColorSpace
  return { map, emi }
}

/** A painted/printed graphic as a texture (banners, wraps, stencils). Returns a redraw hook. */
export function canvasTex(w: number, h: number, draw: (x: CanvasRenderingContext2D, W: number, H: number) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const x = c.getContext('2d')!
  draw(x, w, h)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return { tex: t, redraw: (fn = draw) => { x.clearRect(0, 0, w, h); fn(x, w, h); t.needsUpdate = true } }
}

/* ---------------- video textures (the reels, playing on the building) ---------------- */
const videoCache = new Map<string, { video: HTMLVideoElement; tex: THREE.VideoTexture }>()
export function videoTex(src: string) {
  if (!videoCache.has(src)) {
    const v = document.createElement('video')
    v.src = src; v.crossOrigin = 'anonymous'; v.loop = true; v.muted = true; v.playsInline = true; v.preload = 'auto'
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '')
    v.play().catch(() => { const go = () => { v.play(); window.removeEventListener('pointerdown', go) }; window.addEventListener('pointerdown', go) })
    const t = new THREE.VideoTexture(v); t.colorSpace = THREE.SRGBColorSpace
    // mipmapped + anisotropic: a 1280-wide reel shrunk onto a facade would otherwise alias into 'static' as the camera moves
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8
    videoCache.set(src, { video: v, tex: t })
  }
  return videoCache.get(src)!
}
