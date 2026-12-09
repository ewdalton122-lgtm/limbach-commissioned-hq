import { useMemo } from 'react'
import * as THREE from 'three'
import { FontLoader, type Font } from 'three/examples/jsm/loaders/FontLoader.js'
import fontJson from './inter-black.typeface.json'

let font: Font | null = null
const getFont = () => (font ||= new FontLoader().parse(fontJson as any))

/**
 * Solid extruded letters cut from the brand typeface (Inter Black). Back face sits at z = 0,
 * the letters stand out along +z by `depth`. Groups: 0 = letter faces, 1 = returns (sides).
 */
export function letterGeometry(text: string, size: number, depth: number, o: { anchorX?: 'left' | 'center' | 'right'; spacing?: number; bevel?: number } = {}) {
  const f = getFont()
  const res = (fontJson as any).resolution as number
  const glyphs = (fontJson as any).glyphs as Record<string, { ha: number }>
  const shapes: THREE.Shape[] = []
  let x = 0
  for (const ch of text) {
    const off = new THREE.Vector2(x, 0)
    for (const sh of f.generateShapes(ch, size)) {
      const { shape, holes } = sh.extractPoints(8)
      const ns = new THREE.Shape(shape.map((p) => p.clone().add(off)))
      ns.holes = holes.map((h) => new THREE.Path(h.map((p) => p.clone().add(off))))
      shapes.push(ns)
    }
    x += ((glyphs[ch]?.ha ?? res * 0.3) / res) * size + (o.spacing ?? 0) * size
  }
  const bevel = o.bevel ?? Math.min(depth * 0.12, size * 0.02)
  const g = new THREE.ExtrudeGeometry(shapes, { depth: Math.max(0.01, depth - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 2, curveSegments: 4 })
  g.computeBoundingBox()
  const b = g.boundingBox!
  const ax = o.anchorX ?? 'center'
  const tx = ax === 'left' ? -b.min.x : ax === 'right' ? -b.max.x : -(b.min.x + b.max.x) / 2
  // vertically centre on the cap height, so caps sit on the line we place them on
  g.translate(tx, -(b.min.y + b.max.y) / 2, bevel)
  g.computeVertexNormals()
  return g
}

export function Letters({ text, size, depth, p, rot = [0, 0, 0], face, side, anchorX, spacing, castShadow = true }: { text: string; size: number; depth: number; p: [number, number, number]; rot?: [number, number, number]; face: THREE.Material; side: THREE.Material; anchorX?: 'left' | 'center' | 'right'; spacing?: number; castShadow?: boolean }) {
  const geo = useMemo(() => letterGeometry(text, size, depth, { anchorX, spacing }), [text, size, depth, anchorX, spacing])
  const mats = useMemo(() => [face, side], [face, side])
  return <mesh geometry={geo} material={mats} position={p} rotation={rot} castShadow={castShadow} receiveShadow />
}
