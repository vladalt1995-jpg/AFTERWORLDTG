import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { SpotLight } from '@babylonjs/core/Lights/spotLight'
import { PhysicsBody } from '@babylonjs/core/Physics/v2/physicsBody'
import { PhysicsMotionType } from '@babylonjs/core/Physics/v2/IPhysicsEnginePlugin'
import { PhysicsShapeBox } from '@babylonjs/core/Physics/v2/physicsShape'
import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial'
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh'
import type { Physics } from '../physics/world'
import { STEP } from '../physics/world'
import { roadX } from '../world/land'
import { clamp, damp } from '../core/math'
import { burn, contactForces, MASS, RADIUS, springLoad } from './dynamics'

const clearance = 0.94
interface Wheel {
  mount: Vector3
  mesh: TransformNode
  roll: number
}
export class Rover {
  readonly node: TransformNode
  readonly body: PhysicsBody
  private wheels: Wheel[] = []
  private steering: TransformNode
  private speedNeedle: TransformNode
  private fuelNeedle: TransformNode
  private lamps: SpotLight[] = []
  private bulb: PBRMaterial
  private tail: PBRMaterial
  angle = 0
  speed = 0
  contacts = 0
  occupied = false
  fuel = 38
  lights = false
  get position() {
    return this.node.position
  }
  get orientation() {
    return this.node.rotationQuaternion!
  }
  get yaw() {
    const f = this.axis(Vector3.Forward())
    return Math.atan2(f.x, f.z)
  }
  constructor(
    readonly physics: Physics,
    root: AbstractMesh,
    cast: (m: AbstractMesh) => void,
  ) {
    const scene = physics.scene
    this.node = new TransformNode('chassis', scene)
    this.node.position.set(0.349, 0.965, 0)
    this.node.rotationQuaternion = Quaternion.RotationYawPitchRoll(-0.044, 0, 0)
    root.parent = this.node
    root.position.y = -clearance
    const template = root.getChildTransformNodes().find((n) => n.name === 'wheel')!
    this.steering = root.getChildTransformNodes().find((n) => n.name === 'steering')!
    this.speedNeedle = root.getChildTransformNodes().find((n) => n.name === 'speedNeedle')!
    this.fuelNeedle = root.getChildTransformNodes().find((n) => n.name === 'fuelNeedle')!
    // Only the root of the imported model converts handedness. Wheel geometry is axially symmetric.
    for (const z of [-1.32, 1.32])
      for (const x of [-0.896, 0.896]) {
        const mount = new Vector3(x, 0, z)
        const mesh = template.clone('tire', this.node)!
        mesh.rotationQuaternion = null
        mesh.position.set(x, -0.5, z)
        this.wheels.push({ mesh, mount, roll: 0 })
      }
    template.position.set(-0.04, 1.118, -2.445)
    template.rotationQuaternion = Quaternion.RotationYawPitchRoll(Math.PI / 2, 0, 0)
    this.bulb = scene.getMaterialByName('beam') as PBRMaterial
    this.tail = scene.getMaterialByName('rear') as PBRMaterial
    this.body = new PhysicsBody(this.node, PhysicsMotionType.DYNAMIC, false, scene)
    this.body.shape = new PhysicsShapeBox(
      new Vector3(0, 0.224, 0),
      Quaternion.Identity(),
      new Vector3(1.937, 1.447, 4.527),
      scene,
    )
    this.body.shape.material = { friction: 0.45, restitution: 0.08 }
    // Havok expects principal moments for unit mass (m²). The design values are in kg·m².
    this.body.setMassProperties({
      mass: MASS,
      centerOfMass: new Vector3(0, -0.224, 0.013),
      inertia: new Vector3(3110, 3350, 933).scale(1 / MASS),
    })
    this.body.setLinearDamping(0.013)
    this.body.setAngularDamping(0.64)
    for (const mesh of this.node.getChildMeshes()) if (mesh.material?.name !== 'glass') cast(mesh)
    for (const x of [-0.67, 0.67]) {
      const light = new SpotLight(
        'dipped',
        new Vector3(x, 0.067, 2.371),
        new Vector3(0, -0.139, 1),
        0.967,
        2,
        scene,
      )
      light.parent = this.node
      light.diffuse = new Color3(1, 0.828, 0.588)
      light.range = 36
      light.intensity = 450
      light.setEnabled(false)
      this.lamps.push(light)
    }
  }
  toggleLights() {
    this.lights = !this.lights
    this.lamps.forEach((l) => l.setEnabled(this.lights))
    this.bulb.emissiveColor.set(this.lights ? 2 : 0, this.lights ? 1.67 : 0, this.lights ? 1.24 : 0)
  }
  axis(local: Vector3) {
    return local.applyRotationQuaternion(this.orientation)
  }
  world(local: Vector3) {
    return this.axis(local).add(this.position)
  }
  step(throttle: number, steer: number, handbrake: boolean) {
    const linear = this.body.getLinearVelocity(),
      angular = this.body.getAngularVelocity()
    const forward = this.axis(Vector3.Forward()),
      up = this.axis(Vector3.Up())
    this.speed = Vector3.Dot(linear, forward)
    this.contacts = 0
    const input = this.occupied && this.fuel > 0 ? throttle : 0
    const brake = handbrake || !this.occupied
    this.angle = damp(
      this.angle,
      ((this.occupied ? steer : 0) * 0.558) / (1 + Math.abs(this.speed) * 0.081),
      7.4,
      STEP,
    )
    this.steering.rotationQuaternion = Quaternion.RotationYawPitchRoll(0, 0, this.angle * 2.6)
    this.speedNeedle.rotationQuaternion = Quaternion.RotationYawPitchRoll(0, 0, Math.abs(this.speed) * 0.132)
    this.fuelNeedle.rotationQuaternion = Quaternion.RotationYawPitchRoll(0, 0, (this.fuel / 60) * 4.74)
    if (this.occupied) this.fuel = Math.max(0, this.fuel - burn(input, this.speed, STEP))
    this.tail.emissiveColor.r = (brake && this.occupied) || this.speed * input < -0.17 ? 1.7 : 0.17
    const center = this.world(new Vector3(0, -0.224, 0.013))
    for (const wheel of this.wheels) {
      const start = this.world(wheel.mount)
      const hit = this.physics.engine.raycast(start, start.subtract(up.scale(1.18)), {
        ignoreBody: this.body,
      })
      const steerAngle = wheel.mount.z > 0 ? this.angle : 0
      const length = hit.hasHit ? clamp(hit.hitDistance - RADIUS, 0.225, 0.737) : 0.737
      wheel.mesh.position.y = -length
      wheel.mesh.rotation.set(wheel.roll, steerAngle, 0)
      if (!hit.hasHit || Vector3.Dot(hit.hitNormalWorld, up) < 0.36) continue
      this.contacts++
      const n = hit.hitNormalWorld
      const contact = hit.hitPointWorld
      const velocity = linear.add(Vector3.Cross(angular, contact.subtract(center)))
      const rawForward = this.axis(new Vector3(Math.sin(steerAngle), 0, Math.cos(steerAngle)))
      const lateral = Vector3.Cross(n, rawForward).normalize(),
        along = Vector3.Cross(lateral, n).normalize()
      const load = springLoad(length, Vector3.Dot(velocity, n))
      const speed = Vector3.Dot(velocity, along),
        slip = Vector3.Dot(velocity, lateral)
      const road = Math.abs(contact.x - roadX(contact.z)) < 4
      const locked = brake && (wheel.mount.z < 0 || !this.occupied)
      const f = contactForces(speed, slip, input, locked, load, road, STEP)
      this.body.applyImpulse(n.scale(load * STEP), contact)
      const traction = along.scale(f.longitudinal).add(lateral.scale(f.lateral))
      this.body.applyImpulse(traction.scale(STEP), contact.add(up.scale(0.25)))
      if (!locked) wheel.roll = (wheel.roll + (speed / RADIUS) * STEP) % (2 * Math.PI)
    }
  }
}
