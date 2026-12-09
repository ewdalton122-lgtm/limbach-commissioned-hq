import { company, OFFICES } from '../content'
import { useStore } from '../store'
import { Badge } from '../ui/Badge'

export default function IntroOverlay() {
  const intro = useStore((s) => s.intro)
  const setIntro = useStore((s) => s.setIntro)
  if (intro === 'done') return null
  const c: any = company
  return (
    <div className={`intro intro-${intro}`}>
      {intro === 'map' && (
        <div className="intro-copy">
          <div className="eyebrow">Commissioned · prepared for Limbach by Salesforce</div>
          <h1>{c.line}</h1>
          <p>
            {c.region}. <Badge type="public" source={`${c.facts[1].source}; map: ${OFFICES.source}`} />
          </p>
          <div className="intro-markets">{c.markets.map((m: string) => <span key={m}>{m}</span>)}</div>
        </div>
      )}
      {intro === 'dive' && (
        <div className="intro-copy dive">
          <div className="eyebrow">Tampa branch territory</div>
          <h1>One job site. Every team.</h1>
        </div>
      )}
      {intro === 'reveal' && (
        <div className="intro-copy reveal">
          <div className="eyebrow">Westmere Regional Medical Center · fictional job site</div>
          <h1>Limbach, Commissioned.</h1>
        </div>
      )}
      <div className="intro-flash" />
      <button className="btn intro-skip" onClick={() => setIntro('done')}>Skip intro →</button>
    </div>
  )
}
