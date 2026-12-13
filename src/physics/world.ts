import Havok from '@babylonjs/havok'
import wasm from '@babylonjs/havok/lib/esm/HavokPhysics.wasm?url'
import '@babylonjs/core/Physics/joinedPhysicsEngineComponent'
import '@babylonjs/core/Physics/v2/physicsEngineComponent'
import { HavokPlugin } from '@babylonjs/core/Physics/v2/Plugins/havokPlugin'
import { PhysicsBody } from '@babylonjs/core/Physics/v2/physicsBody'
import { PhysicsMotionType } from '@babylonjs/core/Physics/v2/IPhysicsEnginePlugin'
import { PhysicsShapeBox, PhysicsShapeMesh } from '@babylonjs/core/Physics/v2/physicsShape'
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { PhysicsEngine } from '@babylonjs/core/Physics/v2/physicsEngine'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import type { Scene } from '@babylonjs/core/scene'
import type { Point } from '../world/geometry'

export const STEP = 1 / 60
export const GRAVITY = new Vector3(0, -9.81, 0)
export async function physics(scene: Scene) {
  const hk = await Havok({ locateFile: () => wasm })
  scene.enablePhysics(GRAVITY, new HavokPlugin(true, hk))
  const engine = scene.getPhysicsEngine() as PhysicsEngine
  engine.setTimeStep(STEP)
  engine.setSubTimeStep(STEP * 1000)
  return new Physics(scene, engine)
}
export class Physics {
  constructor(
    readonly scene: Scene,
    readonly engine: PhysicsEngine,
  ) {}
  terrain(mesh: Mesh) {
    const body = new PhysicsBody(mesh, PhysicsMotionType.STATIC, false, this.scene)
    body.shape = new PhysicsShapeMesh(mesh, this.scene)
  }
  block(center: Point, size: Point, yaw = 0) {
    const node = new TransformNode('collider', this.scene)
    node.position.set(...center)
    node.rotationQuaternion = Quaternion.RotationYawPitchRoll(yaw, 0, 0)
    const body = new PhysicsBody(node, PhysicsMotionType.STATIC, false, this.scene)
    body.shape = new PhysicsShapeBox(
      Vector3.Zero(),
      Quaternion.Identity(),
      Vector3.FromArray(size),
      this.scene,
    )
    node.freezeWorldMatrix()
    const shape = body.shape
    return () => {
      body.dispose()
      shape.dispose()
      node.dispose()
    }
  }
}
