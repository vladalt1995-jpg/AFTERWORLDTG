import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Player } from './controller'
import type { View } from './camera'
import type { Rover } from '../vehicle/rover'

export class Interactions {
  driven = false
  stash = 2
  pack = 1
  constructor(
    readonly player: Player,
    readonly car: Rover,
    readonly view: View,
  ) {}
  get distance() {
    const a = this.player.feet,
      b = this.car.position
    return Math.hypot(a.x - b.x, a.z - b.z)
  }
  get close() {
    const p = this.player.feet.subtract(this.car.position)
    const x = Vector3.Dot(p, this.car.axis(Vector3.Right()))
    const z = Vector3.Dot(p, this.car.axis(Vector3.Forward()))
    return (
      this.trunk || (Math.abs(x) < 2.58 && Math.abs(z) < 3.74 && this.distance < 3.86 && Math.abs(p.y) < 2.22)
    )
  }
  get trunk() {
    return (
      !this.car.occupied &&
      Vector3.Distance(this.player.feet, this.car.world(new Vector3(0, -0.856, -2.671))) < 1.6
    )
  }
  transfer(take: boolean) {
    if (!this.trunk) return
    if (take && this.stash > 0) {
      this.stash--
      this.pack++
    }
    if (!take && this.pack > 0) {
      this.pack--
      this.stash++
    }
  }
  refuel() {
    if ((!this.close && !this.car.occupied) || this.pack === 0 || this.car.fuel > 50) return
    this.pack--
    this.car.fuel += 10
  }
  interact() {
    const { car, player, view } = this
    if (!car.occupied) {
      if (!this.close) return 'Подойдите ближе к машине'
      const eye = player.feet.add(new Vector3(0, 1.14, 0))
      if (car.physics.engine.raycast(eye, car.position, { ignoreBody: car.body, collideWith: 1 }).hasHit)
        return 'Путь к двери закрыт'
      player.board()
      car.occupied = true
      view.orbit = 0
      view.dip = view.cabin ? 0.137 : 0.263
      return ''
    }
    if (car.body.getLinearVelocity().length() > 1.35) return 'Сначала остановитесь'
    for (const [x, z] of [
      [-1.85, 0.38],
      [1.85, 0.38],
      [0, -3.35],
    ]) {
      const test = car.world(new Vector3(x, 0, z))
      const from = new Vector3(test.x, car.position.y + 1.65, test.z)
      const floor = car.physics.engine.raycast(from, from.subtract(new Vector3(0, 4.23, 0)))
      if (!floor.hasHit || floor.hitNormalWorld.y < 0.7 || floor.hitDistance < 1.96) continue
      const side = car.physics.engine.raycast(car.position, test, { ignoreBody: car.body })
      if (side.hasHit) continue
      player.spawn(floor.hitPointWorld.add(new Vector3(0, 0.014, 0)))
      player.yaw = car.yaw
      player.pitch = 0.046
      car.occupied = false
      this.driven = true
      return ''
    }
    return 'У дверей нет места'
  }
}
