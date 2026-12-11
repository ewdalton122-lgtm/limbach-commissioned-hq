import { BlendFunction, Effect, EffectAttribute } from 'postprocessing'
import * as THREE from 'three'

/**
 * Keeps every pixel a real, in-range colour.
 *
 * Some GPUs (notably Apple silicon under Chrome/Metal) return NaN for maths that other GPUs quietly
 * tolerate: pow() of a value a hair below zero, a colour grade pushing a channel negative, or a very
 * bright HDR value overflowing the half-float buffer. A NaN pixel draws black, and bloom smears it
 * further, which is what turned the bright cyan/yellow signage, crane and ribbons black.
 *
 * NaN fails every comparison, so `v > 0.0 ? min(v, uMax) : 0.0` maps NaN and negatives to 0 and caps
 * Inf/huge values, and it survives fast-math compilers (unlike isnan()). SRC blend, because NORMAL
 * blending would multiply the NaN back in.
 */
const FRAG = /* glsl */ `
uniform float uMax;
float safeC(float v) { return v > 0.0 ? min(v, uMax) : 0.0; }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  float a = inputColor.a > 0.0 ? min(inputColor.a, 1.0) : 0.0;
  outputColor = vec4(safeC(inputColor.r), safeC(inputColor.g), safeC(inputColor.b), a);
}`

export class SafeColorEffect extends Effect {
  /** @param max  highest channel value allowed through
   *  @param ownPass  true to run in its own pass (needed before bloom, which reads the raw input buffer) */
  constructor(max = 48, ownPass = false) {
    super('SafeColorEffect', FRAG, {
      blendFunction: BlendFunction.SRC,
      attributes: ownPass ? EffectAttribute.CONVOLUTION : EffectAttribute.NONE,
      uniforms: new Map([['uMax', new THREE.Uniform(max)]]),
    })
  }
}
