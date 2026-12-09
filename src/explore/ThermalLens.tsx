import { useEffect, useRef } from 'react'
import { useStore } from '../store'

/** A heat-camera viewfinder that follows the pointer. The 3D shaders paint thermal inside it. */
export default function ThermalLens() {
  const on = useStore((s) => s.lensOn)
  const lens = useStore((s) => s.lens)
  const setLens = useStore((s) => s.setLens)
  const setOn = useStore((s) => s.setLensOn)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!on) return
    if (lens.x < 0) setLens({ x: window.innerWidth * 0.45, y: window.innerHeight * 0.45 })
    const move = (e: PointerEvent) => {
      if ((e.target as HTMLElement)?.closest('.glass,.header,.panel,.modal')) return
      setLens({ x: e.clientX, y: e.clientY })
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on])
  if (!on) return null
  return (
    <div ref={ref} className="lens" style={{ left: lens.x, top: lens.y, width: lens.r * 2, height: lens.r * 2 }} aria-hidden="true">
      <span className="lens-cross" />
      <span className="lens-label mono">Thermal · where work leaks</span>
      <span className="lens-scale"><i /><em>cold</em><em>hot</em></span>
      <button className="lens-close" onClick={() => setOn(false)} aria-label="Close thermal lens">✕</button>
    </div>
  )
}
