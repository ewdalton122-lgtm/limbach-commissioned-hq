import { lazy, type ComponentType } from 'react'
import type { FloorId } from '../content'

type DemoProps = { autopilot?: boolean; onNext?: () => void }
export const DEMOS: Partial<Record<FloorId, ComponentType<DemoProps>>> = {
  marketing: lazy(() => import('./LeadDemo')),
  sales: lazy(() => import('./QuoteDemo')),
  service: lazy(() => import('./NoSignalDemo')),
  integration: lazy(() => import('./ControlsDemo')),
}
export const DEMO_TITLE: Record<FloorId, string> = {
  marketing: 'Follow the lead', sales: 'Quote by lunch', service: 'No signal', integration: 'Keep it running',
}
