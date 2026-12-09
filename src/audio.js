export class AudioEngine {
  constructor() {
    this.context = null
    this.master = null
    this.ambient = null
    this.muted = false
  }

  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume()
      return this.context
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!AudioContext) return null
    this.context = new AudioContext()
    this.master = this.context.createGain()
    this.master.gain.value = this.muted ? 0 : 0.7
    this.master.connect(this.context.destination)
    return this.context
  }

  setMuted(muted) {
    this.muted = muted
    if (this.master) {
      this.master.gain.cancelScheduledValues(this.context.currentTime)
      this.master.gain.linearRampToValueAtTime(
        muted ? 0 : 0.7,
        this.context.currentTime + 0.15,
      )
    }
  }

  tone({ freq = 440, duration = 0.12, type = 'sine', volume = 0.08, delay = 0, slide = 0 }) {
    const ctx = this.ensure()
    if (!ctx || this.muted) return
    const now = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, now)
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), now + duration)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    osc.connect(gain)
    gain.connect(this.master)
    osc.start(now)
    osc.stop(now + duration + 0.03)
  }

  startAmbient() {
    const ctx = this.ensure()
    if (!ctx || this.ambient) return
    const bus = ctx.createGain()
    bus.gain.value = 0.018
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 780
    filter.Q.value = 0.7
    bus.connect(filter)
    filter.connect(this.master)

    const oscillators = []
    ;[146.83, 220, 293.66, 369.99].forEach((freq, index) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = index % 2 ? 'triangle' : 'sine'
      osc.frequency.value = freq
      osc.detune.value = (index - 1.5) * 5
      gain.gain.value = 0.24 / (index + 1)
      osc.connect(gain)
      gain.connect(bus)
      osc.start()
      oscillators.push(osc)
    })

    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    lfo.frequency.value = 0.06
    lfoGain.gain.value = 220
    lfo.connect(lfoGain)
    lfoGain.connect(filter.frequency)
    lfo.start()

    this.ambient = { bus, oscillators, lfo }
  }

  click() {
    this.tone({ freq: 620, duration: 0.06, type: 'sine', volume: 0.045, slide: -100 })
  }

  countdown(final = false) {
    this.tone({
      freq: final ? 880 : 440,
      duration: final ? 0.28 : 0.12,
      type: 'triangle',
      volume: final ? 0.11 : 0.07,
    })
    if (final) {
      this.tone({ freq: 1320, duration: 0.3, delay: 0.04, type: 'sine', volume: 0.07 })
    }
  }

  type() {
    this.tone({ freq: 530 + Math.random() * 140, duration: 0.035, type: 'square', volume: 0.02 })
  }

  error() {
    this.tone({ freq: 180, duration: 0.2, type: 'sawtooth', volume: 0.085, slide: -60 })
    this.tone({ freq: 135, duration: 0.24, delay: 0.08, type: 'square', volume: 0.05, slide: -30 })
  }

  delete() {
    this.tone({ freq: 240, duration: 0.06, type: 'square', volume: 0.035, slide: -80 })
  }

  tile(index) {
    this.tone({
      freq: 340 + index * 30,
      duration: 0.09,
      type: 'triangle',
      volume: 0.045,
      slide: 35,
    })
  }

  valid(length) {
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.slice(0, Math.min(4, Math.max(2, Math.round(length / 2)))).forEach((note, i) => {
      this.tone({ freq: note, duration: 0.18, type: 'sine', volume: 0.07, delay: i * 0.055 })
    })
  }

  stage() {
    ;[523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this.tone({ freq, duration: 0.5, type: 'triangle', volume: 0.07, delay: i * 0.075 })
    })
  }

  win() {
    const melody = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1046.5, 1318.5]
    melody.forEach((freq, i) => {
      this.tone({ freq, duration: 0.36, type: i > 2 ? 'triangle' : 'sine', volume: 0.09, delay: i * 0.12 })
    })
  }

  lose() {
    ;[392, 349.23, 293.66, 220].forEach((freq, i) => {
      this.tone({ freq, duration: 0.4, type: 'triangle', volume: 0.08, delay: i * 0.14, slide: -12 })
    })
  }
}
