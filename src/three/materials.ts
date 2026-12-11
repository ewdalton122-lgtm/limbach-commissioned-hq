import * as THREE from 'three'

/** Global uniforms shared (by reference) by every site material. Driven each frame by <Driver/>. */
export const G = {
  uTime: { value: 0 },
  uThermal: { value: 0 }, // 0..1 whole-site thermal
  uCommission: { value: 1 }, // 0 today .. 1 commissioned
  uReveal: { value: 999 }, // world-Y reveal height for the blueprint build-in
  uXray: { value: 0 },
  uLensOn: { value: 0 },
  uLens: { value: new THREE.Vector3(-999, -999, 150) }, // buffer px x,y,r
  uLeaks: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -999, 0, 0)) },
  uDay: { value: 0.5 },
  uStartup: { value: 0 },
}

/** Per-zone uniforms: lit (0..1) and focus dim (0..1). */
export const ZU: Record<string, { lit: { value: number }; dim: { value: number } }> = {}
for (const z of ['marketing', 'sales', 'service', 'integration', 'plant', 'site', 'riser', 'foundation']) ZU[z] = { lit: { value: 1 }, dim: { value: 1 } }

const COMMON = /* glsl */ `
uniform float uTime, uThermal, uCommission, uReveal, uXray, uLensOn, uDay, uStartup;
uniform vec3 uLens;
uniform vec4 uLeaks[8];
uniform float uLit, uDim;
varying vec3 vW;
float hash(float n){ return fract(sin(n)*43758.5453); }
float heat(vec3 p){
  float h = 0.05;
  for(int i=0;i<8;i++){ vec4 L = uLeaks[i]; vec3 d = p - L.xyz; h += L.w * exp(-dot(d,d) / 70.0); }
  h += 0.05 * sin(p.x*0.35 + uTime*1.3) * sin(p.z*0.3 - uTime);
  return clamp(h, 0.0, 1.0);
}
vec3 iron(float t){
  vec3 c0=vec3(0.03,0.0,0.10), c1=vec3(0.30,0.02,0.52), c2=vec3(0.78,0.08,0.32), c3=vec3(1.0,0.36,0.05), c4=vec3(1.0,0.78,0.16), c5=vec3(1.0,1.0,0.85);
  if(t<0.2) return mix(c0,c1,t/0.2);
  if(t<0.4) return mix(c1,c2,(t-0.2)/0.2);
  if(t<0.6) return mix(c2,c3,(t-0.4)/0.2);
  if(t<0.8) return mix(c3,c4,(t-0.6)/0.2);
  return mix(c4,c5,(t-0.8)/0.2);
}
float lensMask(){ return uLensOn * (1.0 - smoothstep(uLens.z - 2.5, uLens.z, distance(gl_FragCoord.xy, uLens.xy))); }
float scanLine(){ return smoothstep(1.6, 0.0, abs(vW.y - uReveal)) * step(uReveal, 500.0); }
`

const VERT = /* glsl */ `
varying vec3 vW; varying vec3 vN; varying vec3 vV;
void main(){
  vec4 w = modelMatrix * vec4(position,1.0);
  vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`

export function glassMaterial(opts: { base?: string; accent: string; opacity?: number; windows?: number; zone?: string; solid?: boolean }) {
  const z = ZU[opts.zone || 'site']
  return new THREE.ShaderMaterial({
    uniforms: {
      ...G,
      uLit: z.lit, uDim: z.dim,
      uBase: { value: new THREE.Color(opts.base || '#3a4247') },
      uAccent: { value: new THREE.Color(opts.accent) },
      uOpacity: { value: opts.opacity ?? 0.22 },
      uWindows: { value: opts.windows ?? 0 },
    },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      ${COMMON}
      varying vec3 vN; varying vec3 vV;
      uniform vec3 uBase, uAccent; uniform float uOpacity, uWindows;
      void main(){
        if (vW.y > uReveal) discard;
        vec3 n = normalize(vN); vec3 v = normalize(vV);
        float ndl = 0.55 + 0.45 * max(dot(n, normalize(vec3(0.45, 0.85, 0.35))), 0.0);
        float fres = pow(clamp(1.0 - abs(dot(n, v)), 0.0, 1.0), 2.2);
        float lit = uCommission * uLit;
        vec3 fill = mix(uBase, uAccent, lit * 0.55);
        vec3 col = fill * ndl * 0.6 + mix(uBase*1.4, uAccent, lit) * fres * 0.7;
        float a = uOpacity + fres * 0.25;
        if (uWindows > 0.0 && abs(n.y) < 0.5) {
          float fy = fract(vW.y / 4.0); float u = (abs(n.x) > 0.5 ? vW.z : vW.x);
          float fx = fract(u / 2.4);
          float win = step(0.32, fy) * step(fy, 0.78) * step(0.18, fx) * step(fx, 0.82);
          float cell = hash(floor(vW.y/4.0)*17.0 + floor(u/2.4)*3.1 + floor(vW.x*0.01));
          float on = step(0.42 - uStartup*0.5, cell);
          vec3 warm = mix(vec3(0.42,0.46,0.48), mix(vec3(1.0,0.86,0.6), uAccent*1.3 + 0.15, 0.35), lit);
          col += win * uWindows * warm * (0.25 + 0.75 * on) * (0.55 + 0.45*uDay);
          a += win * uWindows * 0.35 * on;
        }
        a *= (1.0 - uXray * 0.72);
        float tm = max(uThermal, lensMask());
        col = mix(col, iron(heat(vW)) * 0.95, tm);
        a = mix(a, max(a, 0.82), tm);
        col *= mix(0.32, 1.0, uDim); a *= mix(0.45, 1.0, uDim);
        col += vec3(0.55, 0.95, 1.0) * scanLine() * 1.6;
        gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: !opts.solid,
    depthWrite: !!opts.solid,
    side: THREE.DoubleSide,
  })
}

export function edgeMaterial(opts: { base?: string; accent: string; zone?: string; boost?: number }) {
  const z = ZU[opts.zone || 'site']
  return new THREE.ShaderMaterial({
    uniforms: {
      ...G,
      uLit: z.lit, uDim: z.dim,
      uBase: { value: new THREE.Color(opts.base || '#7fd0d4') },
      uAccent: { value: new THREE.Color(opts.accent) },
      uBoost: { value: opts.boost ?? 1.6 },
    },
    vertexShader: /* glsl */ `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform vec3 uBase, uAccent; uniform float uBoost;
      void main(){
        if (vW.y > uReveal) discard;
        float lit = uCommission * uLit;
        vec3 today = uBase * 0.55;
        vec3 col = mix(today, uAccent * uBoost, lit);
        float tm = max(uThermal, lensMask());
        col = mix(col, iron(min(1.0, heat(vW) + 0.15)) * 1.5, tm);
        col *= mix(0.3, 1.0, uDim);
        col += vec3(0.6, 1.0, 1.0) * scanLine() * 2.5;
        gl_FragColor = vec4(col, mix(0.35, 1.0, uDim));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
  })
}

/** Plinth: top = site ground with blueprint grid; sides = soil hatch (architectural section). */
export function groundMaterial(kind: 'soil' | 'concrete' = 'soil') {
  return new THREE.ShaderMaterial({
    uniforms: { ...G, uLit: ZU.site.lit, uDim: ZU.site.dim, uKind: { value: kind === 'soil' ? 0 : 1 } },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      ${COMMON}
      varying vec3 vN; varying vec3 vV; uniform float uKind;
      float grid(vec2 p, float s, float w){ vec2 g = abs(fract(p/s - 0.5) - 0.5) * s; return 1.0 - smoothstep(0.0, w, min(g.x, g.y)); }
      void main(){
        if (vW.y > uReveal + 0.01) discard;
        vec3 n = normalize(vN);
        vec3 col;
        if (n.y > 0.5) {
          col = vec3(0.075, 0.085, 0.09);
          float g1 = grid(vW.xz, 4.0, 0.06), g2 = grid(vW.xz, 20.0, 0.12);
          col += vec3(0.5, 0.82, 0.83) * (g1 * 0.07 + g2 * 0.16) * (0.5 + 0.5 * uCommission);
        } else if (n.y < -0.5) {
          col = vec3(0.05);
        } else {
          float u = abs(n.x) > 0.5 ? vW.z : vW.x;
          float h = fract((u + vW.y) / 1.4);
          float line = 1.0 - smoothstep(0.0, 0.12, abs(h - 0.5) - 0.38);
          vec3 soil = uKind < 0.5 ? vec3(0.16, 0.13, 0.11) : vec3(0.2, 0.21, 0.22);
          col = soil * 0.6 + vec3(0.36, 0.3, 0.25) * line * 0.25;
          col += vec3(0.5, 0.82, 0.83) * smoothstep(0.08, 0.0, abs(vW.y)) * 0.6;
        }
        float tm = max(uThermal, lensMask());
        col = mix(col, iron(heat(vW) * 0.85) * 0.75, tm * 0.9);
        col += vec3(0.55, 0.95, 1.0) * scanLine() * 1.2;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

/** Viewpoint Vista bedrock: a slow, glowing data stratum. */
export function bedrockMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...G, uLit: ZU.foundation.lit, uDim: ZU.foundation.dim },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      ${COMMON}
      varying vec3 vN; varying vec3 vV;
      void main(){
        if (vW.y > uReveal + 0.01) discard;
        vec3 n = normalize(vN);
        float u = abs(n.x) > 0.5 ? vW.z : vW.x;
        float bands = 0.5 + 0.5 * sin(vW.y * 3.2 + u * 0.15 - uTime * 0.9);
        float flow = smoothstep(0.92, 1.0, sin(u * 0.08 - uTime * 2.0) * 0.5 + 0.5);
        vec3 base = mix(vec3(0.02, 0.12, 0.18), vec3(0.0, 0.45, 0.55), bands * 0.45);
        vec3 col = base * (0.6 + 0.6 * uCommission) + vec3(0.4, 0.95, 1.0) * flow * 0.8 * uCommission;
        if (n.y > 0.5) col *= 0.5;
        col *= mix(0.4, 1.0, uDim);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

/** Line material for the U.S. blueprint map and ribbons (progress reveal along uv.x). */
export function ribbonMaterial(color: string, glow = 1.8) {
  return new THREE.ShaderMaterial({
    uniforms: { uProgress: { value: 0 }, uColor: { value: new THREE.Color(color) }, uGlow: { value: glow }, uTime: G.uTime },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform float uProgress, uGlow, uTime; uniform vec3 uColor;
      void main(){
        if (vUv.x > uProgress) discard;
        float head = smoothstep(0.08, 0.0, uProgress - vUv.x);
        float pulse = smoothstep(0.97, 1.0, fract(vUv.x * 3.0 - uTime * 0.5));
        gl_FragColor = vec4(uColor * (uGlow + head * 2.0 + pulse * 1.2), 0.95);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
  })
}
