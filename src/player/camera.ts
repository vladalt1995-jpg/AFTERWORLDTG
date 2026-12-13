import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import type { Physics } from '../physics/world'
import type { Player } from './controller'
import type { Rover } from '../vehicle/rover'
import { clamp, damp, wrap } from '../core/math'

export class View {
  readonly camera: FreeCamera
  cabin = false
  orbit = 0
  dip = 0.265
  heading = 0
  constructor(
    readonly physics: Physics,
    readonly player: Player,
    readonly car: Rover,
  ) {
    this.camera = new FreeCamera('eyes', new Vector3(0, 1.65, 0), physics.scene)
    this.camera.minZ = 0.043
    this.camera.maxZ = 435
    this.camera.inputs.clear()
  }
  look(dx: number, dy: number) {
    if (this.car.occupied) {
      this.orbit = wrap(this.orbit + dx * 0.003)
      this.dip = clamp(this.dip + dy * 0.0024, -0.54, 1.12)
    } else {
      this.player.yaw = wrap(this.player.yaw + dx * 0.00255)
      this.player.pitch = clamp(this.player.pitch + dy * 0.0022, -1.34, 1.43)
    }
  }
  switch() {
    if (this.car.occupied) {
      this.cabin = !this.cabin
      this.orbit = 0
      this.dip = this.cabin ? 0.137 : 0.266
    } else this.player.third = !this.player.third
  }
  update(dt: number) {
    const { camera, car, player } = this
    const isCar = car.occupied
    const tilt = isCar ? this.dip : player.pitch
    if (isCar && Math.abs(car.speed) > 1.3 && !this.cabin) this.orbit = damp(this.orbit, 0, 2.4, dt)
    this.heading = isCar ? car.yaw + this.orbit : player.yaw
    const s = Math.sin(this.heading),
      c = Math.cos(this.heading)
    const dir = new Vector3(s * Math.cos(tilt), -Math.sin(tilt), c * Math.cos(tilt))
    const third = isCar ? !this.cabin : player.third
    const target = isCar
      ? car.position.add(new Vector3(0, 0.28, 0))
      : player.feet.add(new Vector3(0, player.eye, 0))
    let eye = target
    if (third) {
      const focus = target.add(new Vector3(c, 0, -s).scale(isCar ? 0 : 0.46))
      const follow = isCar ? 7.04 : 3.25
      const hit = this.physics.engine.raycast(focus, focus.subtract(dir.scale(follow)), {
        collideWith: 1,
        ignoreBody: isCar ? car.body : undefined,
      })
      eye = focus.subtract(dir.scale(hit.hasHit ? Math.max(0.16, hit.hitDistance - 0.23) : follow))
    } else if (isCar) {
      eye = car.world(new Vector3(-0.442, 0.639, -0.047))
      dir.y += car.axis(Vector3.Forward()).y
    }
    camera.position.copyFrom(eye)
    camera.setTarget(eye.add(dir))
    camera.fov = (isCar ? 1.075 : 1.08) + Math.min(0.11, Math.abs(car.speed) * 0.006)
  }
}
