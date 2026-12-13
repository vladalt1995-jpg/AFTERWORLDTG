import {
  CharacterSupportedState,
  PhysicsCharacterController,
} from '@babylonjs/core/Physics/v2/characterController'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Rover } from '../vehicle/rover'
import { GRAVITY, STEP, type Physics } from '../physics/world'
import { clamp, damp } from '../core/math'

const down = Vector3.Down()
const shape = (short: boolean) => ({ capsuleHeight: short ? 1.19 : 1.79, capsuleRadius: 0.321 })
export class Player {
  controller?: PhysicsCharacterController
  private joints: Record<string, TransformNode> = {}
  private phase = 0
  private stride = 0
  private lean = 0
  private tired = false
  private jumpTime = 0
  feet = new Vector3(-2.68, 0.012, -7.68)
  grounded = false
  stamina = 100
  crouch = false
  yaw = 0.14
  pitch = 0.052
  eye = 1.644
  third = false
  constructor(
    readonly physics: Physics,
    readonly model: AbstractMesh,
  ) {
    for (const n of model.getChildTransformNodes()) this.joints[n.name] = n
    this.spawn(this.feet)
    model.setEnabled(false)
  }
  spawn(p: Vector3) {
    this.feet.copyFrom(p)
    this.crouch = false
    this.controller = new PhysicsCharacterController(
      p.add(new Vector3(0, 0.914, 0)),
      shape(false),
      this.physics.scene,
    )
    this.controller.maxStepHeight = 0.25
    this.controller.keepDistance = 0.025
    this.controller.shape.filterMembershipMask = 2
  }
  board() {
    this.jumpTime = 0
    this.grounded = false
    this.controller?.dispose()
    this.controller = undefined
    this.model.setEnabled(false)
  }
  jump() {
    this.jumpTime = 0.16
  }
  step(strafe: number, ahead: number, run: boolean, duck: boolean) {
    const cc = this.controller
    if (!cc) return
    if (duck !== this.crouch) {
      const top = this.feet.add(new Vector3(0, 1.825, 0))
      if (
        duck ||
        !this.physics.engine.raycast(top.subtract(new Vector3(0, 0.84, 0)), top, { collideWith: 1 }).hasHit
      ) {
        cc.setShapeOptions(shape(duck))
        cc.shape.filterMembershipMask = 2
        this.crouch = duck
      }
    }
    const surface = cc.checkSupport(STEP, down)
    this.grounded = surface.supportedState === CharacterSupportedState.SUPPORTED
    const input = Math.hypot(strafe, ahead),
      length = Math.max(1, input)
    if (this.stamina < 1) this.tired = true
    if (this.stamina > 21) this.tired = false
    const sprint = run && !this.crouch && !this.tired && input > 0.1
    this.stamina = clamp(this.stamina + (sprint ? -9 : 5) * STEP, 0, 100)
    const pace = (this.crouch ? 1.66 : sprint ? 6.6 : 3.64) / length
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw)
    const velocity = cc.getVelocity().clone()
    const rate = this.grounded ? 17 : 4
    velocity.x = damp(velocity.x, (s * ahead + c * strafe) * pace, rate, STEP)
    velocity.z = damp(velocity.z, (c * ahead - s * strafe) * pace, rate, STEP)
    if (this.grounded && velocity.y < 0.3) velocity.y = -0.36
    else velocity.y -= 9.81 * STEP
    if (this.jumpTime > 0 && this.grounded && !this.crouch) {
      velocity.y = 4.64
      this.jumpTime = 0
    }
    this.jumpTime -= STEP
    cc.setVelocity(velocity)
    cc.integrate(STEP, surface, GRAVITY)
    this.feet.copyFrom(cc.getPosition()).y -= cc.footOffset
    this.stride = damp(this.stride, this.grounded ? Math.min(1, input) : 0, 11, STEP)
    this.phase += STEP * (sprint ? 12.3 : 8.1) * this.stride
    this.lean = damp(this.lean, this.crouch ? 1 : 0, 11, STEP)
    this.eye = 1.635 - 0.58 * this.lean + Math.sin(this.phase * 2) * 0.027 * this.stride
  }
  seated(car: Rover, cabin: boolean) {
    this.model.setEnabled(!cabin)
    if (cabin) return
    this.model.parent = car.node
    const root = this.joints.traveler
    root.position.set(0.435, -0.852, 0.134)
    root.rotationQuaternion = null
    root.rotation.set(0.013, 0, 0)
    for (const s of [-1, 1]) {
      for (const [joint, angle] of [
        ['arm', -0.95 + s * car.angle * 0.4],
        ['elbow', -0.79],
        ['thigh', -1.42],
        ['shin', 1.31],
      ] as const) {
        const n = this.joints[joint + s]
        n.rotationQuaternion = null
        n.rotation.x = angle
      }
    }
  }
  animate() {
    this.model.parent = null
    this.model.setEnabled(this.third)
    if (!this.third) return
    const root = this.joints.traveler
    root.position.copyFrom(this.feet)
    // Parent node supplied by glTF mirrors X.
    root.position.x = -root.position.x
    root.position.y += Math.sin(this.phase * 2) * 0.028 * this.stride - 0.363 * this.lean
    root.rotationQuaternion = null
    root.rotation.set(0.274 * this.lean, -this.yaw, 0)
    for (const side of [-1, 1]) {
      const swing = Math.sin(this.phase) * side * this.stride
      for (const [name, angle] of [
        ['thigh', -0.531 * swing - 1.11 * this.lean],
        ['shin', Math.max(0, -swing) * 0.86 + 1.57 * this.lean],
        ['arm', 0.417 * swing - 0.13],
        ['elbow', -0.25 - this.stride * 0.48],
      ] as const) {
        const node = this.joints[name + side]
        node.rotationQuaternion = null
        node.rotation.x = angle
      }
    }
  }
}
