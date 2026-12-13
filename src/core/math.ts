export const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))
export const smooth = (x: number) => {
  const t = clamp(x, 0, 1)
  return t * t * (3 - 2 * t)
}
export const damp = (a: number, b: number, rate: number, dt: number) =>
  a + (b - a) * (1 - Math.exp(-rate * dt))
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
export function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
