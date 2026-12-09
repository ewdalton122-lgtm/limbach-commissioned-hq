import type { ReactNode } from 'react'
import { asset } from '../content'

/** Recreated SLDS 2 / Cosmos building blocks (Inter type, unmodified SLDS icons, invented data). */
const STD_BG: Record<string, string> = {
  opportunity: '#ff5d2d', quotes: '#5867e8', account: '#5867e8', contact: '#a094ed', lead: '#ff5d2d', product: '#06a59a', pricebook: '#06a59a',
  approval: '#06a59a', document: '#5867e8', campaign: '#ff5d2d', dashboard: '#ff538a', report: '#06a59a', work_order: '#3ba755', service_appointment: '#7f8ced',
  service_resource: '#7f8ced', asset_object: '#0176d3', user: '#5867e8', email: '#939393', sms: '#3ba755', segments: '#ff5d2d', insights: '#ec94ed',
  timesheet_entry: '#7f8ced', maintenance_plan: '#3ba755', photo: '#939393', home: '#ff538a', flow: '#0b827c', task: '#3ba755', event: '#cb65ff', agent_astro: '#0176d3',
  marketing_actions: '#ff5d2d', form: '#0176d3', omni_supervisor: '#8a76f0', survey: '#3ba755', service_report: '#7f8ced', work_order_item: '#3ba755', product_consumed: '#06a59a',
}

export function Std({ name, size = 32 }: { name: string; size?: number }) {
  return (
    <span className="s-std" style={{ width: size, height: size, background: STD_BG[name] || '#0176d3' }}>
      <img src={asset(`slds/standard/${name}.svg`)} alt="" width={size * 0.72} height={size * 0.72} />
    </span>
  )
}

export function Util({ name, size = 16, color }: { name: string; size?: number; color?: string }) {
  const url = asset(`slds/utility/${name}.svg`)
  return <span className="s-util" style={{ width: size, height: size, background: color || 'currentColor', WebkitMaskImage: `url(${url})`, maskImage: `url(${url})` }} aria-hidden="true" />
}

export function GlobalHeader({ app = 'Sales', tabs = [], active, tabT }: { app?: string; tabs?: string[]; active?: string; tabT?: { tab: string; t: string; onClick: () => void } }) {
  return (
    <div className="s-global">
      <div className="s-gh-row">
        <img src={asset('brand/salesforce/salesforce-logo-full-color.png')} alt="Salesforce" className="s-gh-logo" />
        <div className="s-search"><Util name="search" size={14} color="#747474" /> <span>Search...</span></div>
        <div className="s-gh-icons">
          <Util name="favorite" size={16} color="#747474" />
          <Util name="add" size={16} color="#747474" />
          <Util name="setup" size={16} color="#747474" />
          <Util name="notification" size={16} color="#747474" />
          <span className="s-avatar">AC</span>
        </div>
      </div>
      <div className="s-nav">
        <span className="s-waffle"><Util name="apps" size={18} color="#444" /></span>
        <span className="s-app">{app}</span>
        {tabs.map((t) => <span key={t} className={`s-tab ${t === active ? 'on' : ''}`} data-t={tabT?.tab === t ? tabT.t : undefined} onClick={tabT?.tab === t ? tabT.onClick : undefined} style={tabT?.tab === t ? { cursor: 'pointer' } : undefined}>{t}<Util name="chevrondown" size={10} color="#747474" /></span>)}
      </div>
    </div>
  )
}

export function RecordHeader({ icon, object, title, fields, actions }: { icon: string; object: string; title: string; fields?: [string, ReactNode][]; actions?: ReactNode }) {
  return (
    <div className="s-card s-rh">
      <div className="s-rh-top">
        <Std name={icon} size={36} />
        <div className="s-rh-t"><span className="s-eyebrow">{object}</span><h3>{title}</h3></div>
        <div className="s-rh-a">{actions}</div>
      </div>
      {fields && (
        <div className="s-rh-f">
          {fields.map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}
        </div>
      )}
    </div>
  )
}

export function Path({ stages, current, won }: { stages: string[]; current: number; won?: boolean }) {
  return (
    <div className="s-path">
      {stages.map((s, i) => (
        <span key={s} className={`s-path-i ${i < current ? 'done' : ''} ${i === current ? 'cur' : ''} ${won && i === stages.length - 1 ? 'won' : ''}`}>
          {i < current ? <Util name="check" size={12} color="#fff" /> : s}
        </span>
      ))}
    </div>
  )
}

export function Card({ title, icon, children, actions, className }: { title?: ReactNode; icon?: string; children?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <div className={`s-card ${className || ''}`}>
      {title && <div className="s-card-h">{icon && <Std name={icon} size={24} />}<b>{title}</b><div className="s-card-a">{actions}</div></div>}
      <div className="s-card-b">{children}</div>
    </div>
  )
}

export function Btn({ children, brand, t, onClick, small, disabled, icon }: { children: ReactNode; brand?: boolean; t?: string; onClick?: () => void; small?: boolean; disabled?: boolean; icon?: string }) {
  return (
    <button className={`s-btn ${brand ? 'brand' : ''} ${small ? 'small' : ''}`} data-t={t} onClick={onClick} disabled={disabled}>
      {icon && <Util name={icon} size={12} />}{children}
    </button>
  )
}

export function Toast({ children, kind = 'success' }: { children: ReactNode; kind?: 'success' | 'info' | 'warning' }) {
  return (
    <div className={`s-toast ${kind}`} role="status">
      <Util name={kind === 'success' ? 'success' : kind === 'warning' ? 'warning' : 'info'} size={18} color="#fff" />
      <div>{children}</div>
    </div>
  )
}

export function Modal({ title, children, footer, wide }: { title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  return (
    <div className="s-modal-back">
      <div className={`s-modal ${wide ? 'wide' : ''}`}>
        <div className="s-modal-h">{title}</div>
        <div className="s-modal-b">{children}</div>
        {footer && <div className="s-modal-f">{footer}</div>}
      </div>
    </div>
  )
}

export function Field({ label, value, t, onClick, focus, warn }: { label: string; value: ReactNode; t?: string; onClick?: () => void; focus?: boolean; warn?: string }) {
  return (
    <div className="s-field">
      <label>{label}</label>
      <div className={`s-input ${focus ? 'focus' : ''} ${warn ? 'warn' : ''}`} data-t={t} onClick={onClick}>{value}</div>
      {warn && <div className="s-warn">{warn}</div>}
    </div>
  )
}

export function Phone({ children, time = '8:42' }: { children: ReactNode; time?: string }) {
  return (
    <div className="s-phone">
      <div className="s-phone-in">
        <div className="s-phone-bar"><b>{time}</b><span className="notch" /><span className="s-phone-ico"><Util name="wifi" size={12} color="#111" /> ▮▮▮</span></div>
        <div className="s-phone-body">{children}</div>
      </div>
    </div>
  )
}

export function SlackCard({ children, channel }: { children: ReactNode; channel?: string }) {
  return (
    <div className="s-slack">
      <div className="s-slack-h"><img src={asset('brand/misc/slack.svg')} alt="" width={16} height={16} /> <b>Slack</b>{channel && <span>{channel}</span>}</div>
      <div className="s-slack-b">{children}</div>
    </div>
  )
}

export const usd = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
