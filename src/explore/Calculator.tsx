import { useMemo, useState } from 'react'
import { Badge } from '../ui/Badge'

const fmtV = (v: number, f?: string) => {
  if (f === 'usd') return v >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : `$${Math.round(v).toLocaleString()}`
  if (f === 'percent') return `${(v * 100).toFixed(v < 0.1 ? 1 : 1).replace(/\.0$/, '')}%`
  if (f === 'per100') return `${v} per 100`
  return Math.round(v).toLocaleString()
}

/** "Try the math": the live site's worked calculators. Rule: signed refs sum; otherwise multiply (with scale). */
export function compute(inputs: any[], values: Record<string, number>, result: any) {
  const map: Record<string, number> = {}
  const get = (ref: string) => {
    const neg = ref.startsWith('-'); const id = neg ? ref.slice(1) : ref
    return { neg, v: map[id] }
  }
  for (const inp of inputs) {
    if (inp.of) {
      const refs = inp.of.map(get)
      map[inp.id] = inp.of.some((r: string) => r.startsWith('-')) ? refs.reduce((a: number, r: any) => a + (r.neg ? -r.v : r.v), 0) : refs.reduce((a: number, r: any) => a * r.v, 1)
    } else {
      map[inp.id] = (values[inp.id] ?? inp.value) * (inp.scale ?? 1)
    }
  }
  const total = result.of.reduce((a: number, r: string) => a * map[r], 1)
  return { map, total }
}

export default function Calculator({ driver }: { driver: any }) {
  const calc = driver.calculator
  const [vals, setVals] = useState<Record<string, number>>({})
  const { map, total } = useMemo(() => compute(calc.inputs, vals, calc.result), [calc, vals])
  return (
    <div className="calc">
      <div className="calc-q">{driver.whatIf}</div>
      <table>
        <tbody>
          {calc.inputs.map((inp: any) => (
            <tr key={inp.id} className={inp.formula ? 'derived' : ''}>
              <td className="calc-id">{inp.id}</td>
              <td>
                <div>{inp.label}</div>
                {inp.note && <div className="calc-note">{inp.note}</div>}
                {inp.range && (
                  <input
                    type="range" min={inp.range.min} max={inp.range.max} step={inp.range.step}
                    value={vals[inp.id] ?? inp.value}
                    onChange={(e) => setVals({ ...vals, [inp.id]: parseFloat(e.target.value) })}
                    aria-label={inp.label}
                  />
                )}
              </td>
              <td className="calc-v">
                <b>{fmtV(inp.formula ? map[inp.id] : (vals[inp.id] ?? inp.value), inp.format)}</b>
                {inp.formula ? <span className="calc-f">{inp.formula}</span> : <Badge type={inp.type} source={inp.source} />}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="calc-r">
        <span>{calc.result.label} <span className="calc-f">{calc.result.formula}</span></span>
        <b>{fmtV(total, 'usd')}</b>
        <Badge type="ourMath" />
      </div>
      {Object.keys(vals).length > 0 && <button className="btn small" onClick={() => setVals({})}>Reset to the starting values</button>}
    </div>
  )
}
