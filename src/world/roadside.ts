import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh'
import type { Assets } from '../core/assets'
import type { Physics } from '../physics/world'
import type { Rover } from '../vehicle/rover'
import { Batch } from './geometry'
import { elevation, roadX } from './land'
import { random } from '../core/math'

// Soft ground contact supplements the sun map under the chassis and parked wrecks.
function carShade(assets: Assets) {
  const scene = assets.scene
  const texture = new DynamicTexture('contact', 128, scene, false)
  const ctx = texture.getContext()
  const gradient = ctx.createRadialGradient(64, 64, 5, 64, 64, 64)
  gradient.addColorStop(0, 'rgba(8,6,5,.88)')
  gradient.addColorStop(0.59, 'rgba(9,7,5,.72)')
  gradient.addColorStop(1, 'rgba(12,9,6,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  texture.hasAlpha = true
  texture.update()
  const material = new StandardMaterial('ambient occlusion', scene)
  material.disableLighting = true
  material.emissiveColor = new Color3(0.024, 0.022, 0.021)
  material.opacityTexture = texture
  material.backFaceCulling = false
  material.zOffset = -1
  const plane = new Batch()
  plane.quad([-1.89, 0, -3.39], [-1.89, 0, 3.39], [1.89, 0, 3.39], [1.89, 0, -3.39])
  return plane.make('undercarriage', material)
}

export function roadside(
  assets: Assets,
  world: Physics,
  car: Rover,
  wreck: AbstractMesh,
  cast: (mesh: AbstractMesh) => void,
) {
  const shade = carShade(assets)
  assets.scene.onBeforeRenderObservable.add(() => {
    const { x, z } = car.position
    const base = world.engine.raycast(car.position, car.position.subtract(new Vector3(0, 2.4, 0)), {
      ignoreBody: car.body,
      collideWith: 1,
    })
    shade.isVisible = base.hasHit
    if (!base.hasHit) return
    const y = base.hitPointWorld.y
    shade.position.set(x, y + 0.051, z)
    shade.rotation.y = car.yaw
    shade.rotation.x = Math.atan2(elevation(z - 1) - elevation(z + 1), 2)
  })
  const spots = [
    [-12.57, 16.3, -0.48],
    [6.79, 31.7, 2.73],
    [-5.57, -26.4, -0.17],
    [23.36, 103, 1.35],
  ]
  for (const [i, [x, z, yaw]] of spots.entries()) {
    const root = i === 0 ? wreck : wreck.clone('wreck ' + i, null)!
    root.position.set(x, elevation(z) - 0.021, z)
    root.rotationQuaternion = null
    root.rotation.set(0.024, Math.PI + yaw, i % 2 === 0 ? 0.054 : -0.062)
    for (const mesh of root.getChildMeshes()) cast(mesh)
    const shadow = shade.clone('contact', null, true)
    shadow.position.set(x, elevation(z) + 0.048, z)
    shadow.rotation.y = yaw
    world.block([x, elevation(z) + 0.724, z], [1.839, 1.43, 4.496], yaw)
  }
  const flakes = new Batch(),
    rails = new Batch(),
    pickets = new Batch(),
    red = new Batch()
  const rnd = random(774)
  for (let i = 0; i < 1650; i++) {
    const z = rnd() * 110 - 39,
      x = (rnd() < 0.5 ? 1 : -1) * (4 - 3.72 * rnd() ** 4)
    if (rnd() > 0.48 + 0.32 * Math.sin(z * 0.56)) continue
    const u = rnd() * 0.086 + 0.019,
      v = rnd() * 0.103
    flakes.quad(
      [x, 0.05, z],
      [x - u, 0.057, z + v],
      [x + 0.035, 0.053, z + v * 1.83],
      [x + u, 0.051, z + v],
      rnd() * 0.91 + 0.139,
    )
  }
  for (const s of [-1, 1])
    for (let z = -220; z < 230; z += 12) {
      if (z > -28 && z < 44) continue
      const x = roadX(z) + s * 4.68,
        y = elevation(z)
      pickets.panel([x, y + 0.382, z], [0.12, 0.816, 0.16])
      red.panel([x, y + 0.672, z], [0.124, 0.126, 0.174])
      if (z > 63 && z < 116 && s === -1) {
        for (let j = 0; j < 12; j += 3) {
          const a = z + j,
            b = a + 3,
            u = roadX(a) - 4.58,
            v = roadX(b) - 4.58
          const heading = Math.atan2(v - u, 3)
          const center: [number, number, number] = [
            (u + v) * 0.5,
            (elevation(a) + elevation(b)) * 0.5 + 0.67,
            (a + b) * 0.5,
          ]
          const size: [number, number, number] = [0.119, 0.294, Math.hypot(3, v - u) + 0.1]
          rails.panel(center, size, 1, 0, Math.atan2(elevation(a) - elevation(b), 3), heading)
          rails.panel([u, elevation(a) + 0.342, a], [0.13, 0.702, 0.173])
          world.block(center, [0.145, 0.73, size[2]], heading)
        }
      }
    }
  flakes.make('leaf litter', assets.surface('fallen leaves', 'ae813a', 'plank'))
  rails.make('barrier', assets.surface('weathered steel', 'a9aba9', 'rust', 0.46, 0.65))
  pickets.make('posts', assets.surface('limestone', 'e2d3ab', 'wall'))
  red.make('reflectors', assets.surface('amber', 'b53419'))
}
