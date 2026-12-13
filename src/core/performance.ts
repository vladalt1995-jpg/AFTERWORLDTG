import type { Quality } from './graphics'

export class Monitor {
  automatic = true
  fps = 0
  private count = 0
  private time = 0
  private slow = 0
  private fast = 0
  sample(delta: number, quality: Quality): Quality {
    if (delta <= 0 || delta > 500) return quality
    this.count++
    this.time += delta
    if (this.time < 1000) return quality
    this.fps = Math.round((this.count * 1000) / this.time)
    this.time = this.count = 0
    this.slow = this.automatic && this.fps < 29 ? this.slow + 1 : 0
    this.fast = this.automatic && this.fps >= 56 ? this.fast + 1 : 0
    if (this.slow > 3) {
      this.slow = 0
      return quality === 'ULTRA' ? 'HIGH' : 'LOW'
    }
    if (this.fast >= 15 && quality === 'LOW') {
      this.fast = 0
      return 'HIGH'
    }
    return quality
  }
}
