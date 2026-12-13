export class Sound {
  private ctx?: AudioContext
  private master?: GainNode
  private motor?: GainNode
  private sources: OscillatorNode[] = []
  private foot = 0
  enabled = true
  unlock() {
    if (!window.AudioContext || !this.enabled) return
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext())
      this.master = ctx.createGain()
      this.master.gain.value = 0.5
      this.master.connect(ctx.destination)
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 310
      filter.Q.value = 1.5
      this.motor = ctx.createGain()
      this.motor.gain.value = 0
      this.motor.connect(filter).connect(this.master)
      for (const type of ['triangle', 'sawtooth', 'sine'] as const) {
        const source = ctx.createOscillator()
        source.type = type
        source.connect(this.motor)
        source.start()
        this.sources.push(source)
      }
      const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      const breeze = ctx.createBufferSource(),
        low = ctx.createBiquadFilter(),
        wind = ctx.createGain()
      low.type = 'lowpass'
      low.frequency.value = 595
      wind.gain.value = 0.072
      breeze.buffer = noise
      breeze.loop = true
      breeze.connect(low).connect(wind).connect(this.master)
      breeze.start()
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }
  pause(paused: boolean) {
    if (this.ctx)
      this.master?.gain.setTargetAtTime(paused || !this.enabled ? 0 : 0.5, this.ctx.currentTime, 0.034)
  }
  update(speed: number, gas: number, running: boolean, step: number) {
    const c = this.ctx
    if (!c || !this.enabled) return
    const time = c.currentTime
    this.motor?.gain.setTargetAtTime(running ? 0.072 + 0.059 * Math.abs(gas) : 0, time, 0.088)
    if (running) {
      const hz = 27 + Math.abs(speed) * 2.1 + Math.abs(gas) * 13
      this.sources.forEach((s, i) => s.frequency.setTargetAtTime(hz * [1, 2.025, 3.98][i], time, 0.137))
    }
    if (step > 1 && time > this.foot) {
      this.foot = time + 1.52 / step
      const thud = c.createOscillator(),
        gain = c.createGain()
      thud.frequency.value = 133
      thud.frequency.exponentialRampToValueAtTime(36, time + 0.107)
      gain.gain.value = 0.093
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.12)
      thud.connect(gain).connect(this.master!)
      thud.start()
      thud.stop(time + 0.125)
    }
  }
  dispose() {
    void this.ctx?.close()
  }
}
