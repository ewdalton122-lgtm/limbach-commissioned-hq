import { Suspense, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { DEMOS, DEMO_TITLE } from './index'
import { ZONES, zoneById, type FloorId } from '../content'

export default function DemoModal({ zone, onClose }: { zone: FloorId; onClose: () => void }) {
  const Demo = DEMOS[zone]
  const nav = useNavigate()
  const z = zoneById(zone)
  const idx = ZONES.findIndex((x) => x.id === zone)
  const next = ZONES[idx + 1]
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [onClose])
  return createPortal(
    <div className="demo-modal" role="dialog" aria-label={`${DEMO_TITLE[zone]} demo`}>
      <div className="demo-modal-h">
        <span className="eyebrow" style={{ color: z.accent }}>{z.place} · Try it</span>
        <b>{DEMO_TITLE[zone]}</b>
        <span className="muted small">Clickable mock-up with made-up records. Press Play to watch it, or click through.</span>
        <button className="btn icon" onClick={onClose} aria-label="Close demo">✕</button>
      </div>
      <Suspense fallback={<div className="boot"><span className="mono">Loading demo…</span></div>}>
        {Demo ? <Demo onNext={next ? () => { onClose(); nav(`/${next.id}`) } : undefined} /> : null}
      </Suspense>
    </div>,
    document.body,
  )
}
