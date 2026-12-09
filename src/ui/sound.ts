import { useStore } from '../store'

/** Small procedural sound kit (no files). Off by default; follows the header Sound toggle. */
class Sfx {
  ctx: AudioContext | null = null
  unlock() {
    if (!this.ctx) this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
    if (this.ctx.state === 'suspended') this.ctx.resume()
  }
  private on() { return useStore.getState().sound && !!this.ctx }
  private tone(freq: number, dur: number, delay = 0, type: OscillatorType = 'sine', vol = 0.12) {
    if (!this.on()) return
    const c = this.ctx!, t = c.currentTime + delay
    const o = c.createOscillator(), g = c.createGain()
    o.type = type; o.frequency.setValueAtTime(freq, t)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05)
  }
  click() { this.tone(1800, 0.05, 0, 'square', 0.03) }
  tick() { this.tone(1318.5, 0.12, 0, 'sine', 0.1); this.tone(1975.5, 0.18, 0.06, 'sine', 0.07) }
  pass() { this.tone(523.25, 0.25, 0, 'sine', 0.14); this.tone(659.25, 0.25, 0.09, 'sine', 0.14); this.tone(783.99, 0.45, 0.18, 'sine', 0.16) }
  whoosh() {
    if (!this.on()) return
    const c = this.ctx!, len = 0.5, buf = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / d.length) * Math.PI)
    const s = c.createBufferSource(); s.buffer = buf
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(400, c.currentTime); f.frequency.exponentialRampToValueAtTime(3000, c.currentTime + len)
    const g = c.createGain(); g.gain.value = 0.08
    s.connect(f).connect(g).connect(c.destination); s.start()
  }
  startup() { [261.6, 329.6, 392, 523.25, 659.25].forEach((f, i) => this.tone(f, 1.2, i * 0.18, 'triangle', 0.08)) }
}
export const sfx = new Sfx()
