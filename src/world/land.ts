import { smooth } from '../core/math'
const { abs, sin, cos, max } = Math
export const roadX = (z: number) => Math.sign(z) * 14 * (1 - cos(max(0, abs(z) - 48) * 0.028))
export const elevation = (z: number) => smooth((abs(z) - 55) / 58) * (sin(z * 0.049) * 2 + sin(z * 0.023) * 3)
export function ground(x: number, z: number) {
  const verge = abs(x - roadX(z))
  const district = max(0, abs(z - 10) - 45, abs(x) - 32)
  const weight = smooth((verge - 5.2) / 39) * smooth(district / 26)
  const hills =
    8 +
    6 * sin(x * 0.064 + z * 0.028) +
    3 * sin(z * 0.09 - x * 0.05) +
    5 * cos(x * 0.031 + z * 0.056) +
    sin(x * 0.27 + cos(z * 0.34)) * 0.59
  const ridge = smooth((Math.hypot(x, z) - 130) / 112)
  return (
    elevation(z) +
    weight * (hills + ridge * (27 + sin(z * 0.077 + x * 0.03) * 12 + cos(x * 0.129 - z * 0.042) * 5))
  )
}
export function clearOfBuildings(x: number, z: number) {
  if (x < -4 && x > -29 && z > 7 && z < 40) return false
  if (x > 5 && x < 30 && z > 5 && z < 46) return false
  return !(Math.abs(x) < 25 && z < -9 && z > -32)
}
