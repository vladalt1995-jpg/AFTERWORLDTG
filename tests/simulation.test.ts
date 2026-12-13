import { describe, expect, it } from 'vitest'
import { ground, elevation, roadX } from '../src/world/land'
import { Monitor } from '../src/core/performance'
import { clamp, damp, random, wrap } from '../src/core/math'
import { MASS, REST, SPRING, burn, contactForces, springLoad } from '../src/vehicle/dynamics'

describe('Машина', () => {
  it('четыре сжатые пружины в равновесии компенсируют вес кузова', () => {
    const length = REST - (MASS * 9.81) / (4 * SPRING)
    expect(springLoad(length, 0) * 4).toBeCloseTo(MASS * 9.81)
    expect(springLoad(length, 1)).toBeLessThan(springLoad(length, 0))
    expect(springLoad(REST + 0.05, 0)).toBe(0)
  })
  it('без опоры нет тяги или боковой силы', () => {
    expect(contactForces(5, 2, 1, false, 0, true, 1 / 60)).toEqual({ longitudinal: 0, lateral: 0 })
  })
  it('суммарная тяга ограничена кругом сцепления', () => {
    for (const asphalt of [true, false]) {
      const f = contactForces(8, 24, 1, false, 3000, asphalt, 1 / 60)
      expect(f.lateral).toBeLessThan(0)
      expect(Math.hypot(f.longitudinal, f.lateral)).toBeCloseTo(3000 * (asphalt ? 1.07 : 0.64))
    }
  })
  it('тормозит без перескока через ноль и позволяет задний ход', () => {
    const force = (v: number, brake: boolean) =>
      contactForces(v, 0, -1, brake, 3500, true, 1 / 60).longitudinal
    expect(force(0.005, true) / (MASS / 4) / 60).toBeCloseTo(-0.005, 6)
    expect(force(0, false)).toBeLessThan(0)
    expect(force(-4, true)).toBeGreaterThan(0)
    expect(force(7, false)).toBeLessThan(0)
  })
  it('расход зависит от нагрузки, а интеграл от времени, не количества кадров', () => {
    expect(60 * burn(1, 10, 1 / 60)).toBeCloseTo(30 * burn(1, 10, 1 / 30))
    expect(burn(1, 20, 1)).toBeGreaterThan(burn(0, 0, 1))
  })
})
describe('Мир и управление', () => {
  it('на всей трассе земля на уровне дороги', () => {
    for (let z = -247; z <= 247; z += 0.75) {
      for (const x of [-4, 0, 4]) expect(ground(roadX(z) + x, z)).toBeCloseTo(elevation(z))
      expect(Math.abs(roadX(z + 0.2) - roadX(z))).toBeLessThan(0.08)
    }
  })
  it('детерминированная генерация', () => {
    const a = random(39),
      b = random(39)
    for (let i = 0; i < 100; i++) expect(a()).toEqual(b())
  })
  it('поворот на кратчайший угол и сглаживание по времени', () => {
    expect(wrap(6.28)).toBeCloseTo(0)
    expect(clamp(2, -1, 1)).toBe(1)
    expect(damp(damp(1, 0, 9, 0.01), 0, 9, 0.01)).toBeCloseTo(damp(1, 0, 9, 0.02))
  })
  it('длительная перегрузка понижает профиль только в AUTO', () => {
    const monitor = new Monitor()
    for (let i = 0; i < 79; i++) expect(monitor.sample(50, 'HIGH')).toBe('HIGH')
    expect(monitor.sample(50, 'HIGH')).toBe('LOW')
    monitor.automatic = false
    for (let i = 0; i < 200; i++) expect(monitor.sample(50, 'ULTRA')).toBe('ULTRA')
  })
})
