// Small ringtones made with the browser Audio API. No audio file is needed.
// Browsers allow sound only after one tap/click/key press. Call unlockSound() on first input.

let ctx: AudioContext | null = null
let ringTimer: number | null = null
let ringStopAt = 0
let ringOsc: OscillatorNode[] = []

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ctx = new Ctor()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(
  freq: number,
  at: number,
  len: number,
  type: OscillatorType = 'sine',
  vol = 0.2,
  track = false,
) {
  const c = audio()
  if (!c) return
  try {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = type
    o.frequency.value = freq
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(vol, at + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, at + len)
    o.connect(g)
    g.connect(c.destination)
    o.start(at)
    o.stop(at + len + 0.03)
    if (track) ringOsc.push(o)
  } catch {
    // Sound is optional. The alert still shows on screen.
  }
}

export function unlockSound() {
  const c = audio()
  if (!c) return
  tone(440, c.currentTime, 0.02, 'sine', 0.0001)
}

export function playChime() {
  const c = audio()
  if (!c) return
  const t = c.currentTime
  tone(660, t, 0.18, 'sine', 0.22)
  tone(880, t + 0.16, 0.22, 'sine', 0.22)
  tone(1100, t + 0.34, 0.3, 'sine', 0.2)
}

export function playSuccess() {
  const c = audio()
  if (!c) return
  const t = c.currentTime
  tone(523, t, 0.14, 'triangle', 0.25)
  tone(659, t + 0.12, 0.14, 'triangle', 0.25)
  tone(784, t + 0.24, 0.18, 'triangle', 0.25)
  tone(1047, t + 0.4, 0.4, 'triangle', 0.22)
}

function ringPattern() {
  const c = audio()
  if (!c) return
  const t = c.currentTime + 0.02
  ;[0, 0.22, 0.44].forEach((o) => tone(880, t + o, 0.16, 'square', 0.14, true))
  tone(1175, t + 0.7, 0.28, 'square', 0.12, true)
  try {
    navigator.vibrate?.([250, 120, 250, 120, 450])
  } catch {
    // Vibration is not supported on desktop.
  }
}

// Repeat the ringtone while the full-screen incoming request is open.
export function startRing() {
  stopRing()
  ringPattern()
  ringStopAt = Date.now() + 20000
  ringTimer = window.setInterval(() => {
    if (Date.now() > ringStopAt) {
      stopRing()
      return
    }
    ringPattern()
  }, 1800)
}

export function stopRing() {
  if (ringTimer !== null) {
    window.clearInterval(ringTimer)
    ringTimer = null
  }
  // Stop tones already queued, so the ring does not continue after Accept/Reject.
  for (const o of ringOsc) {
    try {
      o.stop()
    } catch {
      // Already stopped.
    }
  }
  ringOsc = []
  try {
    navigator.vibrate?.(0)
  } catch {
    // Ignore unsupported vibration.
  }
}
