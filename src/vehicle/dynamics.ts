import { clamp } from '../core/math'

export const MASS = 1550
export const RADIUS = 0.44
export const REST = 0.605
export const SPRING = 38500
export const springLoad = (travel: number, rate: number) =>
  clamp((REST - travel) * SPRING - rate * 4300, 0, 16500)

export function contactForces(
  speed: number,
  slip: number,
  input: number,
  brake: boolean,
  load: number,
  road: boolean,
  dt: number,
) {
  if (load <= 0) return { longitudinal: 0, lateral: 0 }
  const limit = load * (road ? 1.07 : 0.64)
  const drag = (road ? 51 : 164) * Math.tanh(speed * 2.7) + speed * Math.abs(speed) * 0.98
  const opposing = speed * input < -0.14
  const thrust = input > 0 ? 2240 * clamp(1 - speed / 32, 0, 1) : 1440 * clamp(1 + speed / 10, 0, 1)
  const stop = clamp((-speed * MASS) / (4 * dt), -limit, limit)
  const f = brake || opposing ? stop : input * thrust - drag
  const longitudinal = clamp(f, -limit, limit)
  const budget = Math.sqrt(Math.max(0, limit * limit - longitudinal * longitudinal))
  const lateral = clamp(-slip * MASS * (road ? 4.05 : 2.55), -budget, budget)
  return { longitudinal, lateral }
}
export const burn = (input: number, speed: number, dt: number) =>
  dt * (0.0012 + Math.abs(input) * 0.007 + Math.abs(speed) * 0.00033)
