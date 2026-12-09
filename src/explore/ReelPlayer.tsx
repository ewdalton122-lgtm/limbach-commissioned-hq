import { useEffect, useRef, useState } from 'react'
import { media, reelById } from '../content'
import { sfx } from '../ui/sound'

const t2s = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`

/** The reel, with captions on by default, chapters, and the functional-test checklist ticking in time. */
export default function ReelPlayer({ reelId, title, compact, autoPlay, onEnded }: { reelId: string; title?: string; compact?: boolean; autoPlay?: boolean; onEnded?: () => void }) {
  const r = reelById(reelId)
  const v = useRef<HTMLVideoElement>(null)
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(false)
  const ticked = useRef(new Set<number>())
  useEffect(() => {
    const el = v.current
    if (!el) return
    const on = () => {
      setT(el.currentTime)
      ;(r?.checklist || []).forEach((c: any, i: number) => {
        if (el.currentTime >= c.t && !ticked.current.has(i)) { ticked.current.add(i); sfx.tick() }
      })
    }
    el.addEventListener('timeupdate', on)
    return () => el.removeEventListener('timeupdate', on)
  }, [r])
  useEffect(() => {
    const el = v.current
    // captions are burned into the reels; the track stays available from the player menu
    if (el && el.textTracks[0]) el.textTracks[0].mode = 'hidden'
  }, [])
  useEffect(() => {
    const el = v.current
    if (!el || !autoPlay) return
    el.play().catch(() => { el.muted = true; el.play().catch(() => {}) })
  }, [autoPlay])
  if (!r) return null
  const seek = (s: number) => { if (v.current) { v.current.currentTime = s; v.current.play() } }
  return (
    <div className={`reel ${compact ? 'compact' : ''}`}>
      <div className="reel-video">
        <video
          ref={v}
          poster={media(r.files.poster)}
          controls
          playsInline
          preload={autoPlay !== undefined ? "auto" : "none"}
          crossOrigin="anonymous"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={onEnded}
        >
          <source src={media(window.innerWidth < 900 && r.files.small ? r.files.small : r.files.main)} type="video/mp4" />
          <track kind="captions" src={media(r.files.captions)} srcLang="en" label="English" />
        </video>
        {!playing && t < 0.5 && (
          <button className="reel-play" onClick={() => v.current?.play()} aria-label={`Play ${r.title}`}>
            <span>▶</span> Play · {r.system} · <em>{r.title}</em> · {t2s(r.durationSec || 0)}
          </button>
        )}
      </div>
      {!compact && r.checklist?.length > 0 && (
        <div className="reel-check">
          <div className="mono">{r.system} · functional test</div>
          <ul>
            {r.checklist.map((c: any, i: number) => (
              <li key={i} className={t >= c.t ? 'on' : ''}>
                <button onClick={() => seek(c.t - 3)}>
                  <span className="box">{t >= c.t ? '✓' : ''}</span>
                  <span className="lbl">{c.label}</span>
                  <span className="ts">{t2s(c.t)}</span>
                </button>
              </li>
            ))}
          </ul>
          {title && <div className="reel-cap muted">{title}</div>}
        </div>
      )}
      {!compact && r.chapters?.length > 0 && (
        <div className="reel-chapters">
          {r.chapters.map((c: any, i: number) => (
            <button key={i} className={t >= c.t && (!r.chapters[i + 1] || t < r.chapters[i + 1].t) ? 'on' : ''} onClick={() => seek(c.t)}>
              <span className="ts">{t2s(c.t)}</span> {c.title}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
