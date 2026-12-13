import '@babylonjs/core/Meshes/thinInstanceMesh'
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Batch, type Point } from './geometry'
import { clearOfBuildings, ground, roadX } from './land'
import { random } from '../core/math'
import type { Assets } from '../core/assets'
import type { Physics } from '../physics/world'

const rnd = random(711)
function foliage(assets: Assets, name: string, tint: Color3) {
  const material = new StandardMaterial(name, assets.scene)
  const map = assets.texture(name + '.webp')
  map.hasAlpha = true
  material.diffuseTexture = map
  material.useAlphaFromDiffuseTexture = true
  material.diffuseColor = tint
  material.ambientColor = tint.scale(0.38)
  material.specularColor = Color3.Black()
  material.backFaceCulling = false
  material.twoSidedLighting = true
  material.transparencyMode = 1
  material.alphaCutOff = 0.36
  return material
}
function crossed(n: number, wide: number, h: number) {
  const b = new Batch()
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * i) / n,
      x = Math.sin(a) * wide * 0.5,
      z = Math.cos(a) * wide * 0.5
    b.quad([-x, 0, -z], [x, 0, z], [x, h, z], [-x, h, -z], [0.49, 0.49, 1, 1])
  }
  return b
}
function firBranches() {
  const branches = new Batch()
  for (let k = 0; k < 12; k++)
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI * 2 * i) / 6 + k * 2.35 + rnd() * 0.55
      const l = (1 - k / 14) * (1.73 + rnd() * 0.91)
      const y = 3.1 + k * 0.792 + rnd() * 0.53
      const p = (s: number, t: number): Point => [
        l * (Math.cos(angle) * t - Math.sin(angle) * s),
        y + t * (k * 0.135 - 1.11) + Math.abs(s) * 0.48,
        l * (Math.sin(angle) * t + Math.cos(angle) * s),
      ]
      const a = 0.73 + rnd() * 0.79
      branches.quad(p(-0.45, -0.08), p(0.45, -0.08), p(0.45, 1.31), p(-0.45, 1.31), [
        a * 0.51,
        a * 0.51,
        a,
        a,
      ])
      if (i % 2 === 0)
        branches.quad(p(0, 0), p(0, 1.19), [p(0, 1.19)[0], y + 0.65, p(0, 1.19)[2]], [0, y + 1.12, 0], a)
    }
  return branches
}
function transform(x: number, y: number, z: number, w: number, h: number, a: number) {
  return Matrix.Compose(new Vector3(w, h, w), Quaternion.RotationYawPitchRoll(a, 0, 0), new Vector3(x, y, z))
}
function instances(mesh: Mesh, matrices: Matrix[]) {
  const buffer = new Float32Array(matrices.length * 16)
  matrices.forEach((m, i) => m.copyToArray(buffer, i * 16))
  mesh.thinInstanceSetBuffer('matrix', buffer, 16, true)
  mesh.freezeWorldMatrix()
}
export class Forest {
  private clusters: { mesh: Mesh; x: number; z: number }[] = []
  private nearTrees: { x: number; z: number; scale: number; rot: number; y: number; release?: () => void }[] =
    []
  private branches: Mesh
  private trunks: Mesh
  private distant: Mesh
  private grass: Mesh
  private lastX = Infinity
  private lastZ = Infinity
  constructor(
    assets: Assets,
    private physics: Physics,
    cast: (m: AbstractMesh) => void,
  ) {
    const fir = foliage(assets, 'fir', new Color3(1.46, 1.48, 1.35))
    const pine = foliage(assets, 'pine', new Color3(1.33, 1.48, 1.39))
    const weed = foliage(assets, 'grass', new Color3(1, 0.978, 0.872))
    this.branches = firBranches().make('fir crown', fir)
    const trunk = new Batch()
    trunk.pole([0, -0.17, 0], [0, 12.42, 0], 0.246, 0.041, 0.72, 8)
    for (let i = 0; i < 12; i++) {
      const y = 1.36 + rnd() * 3.18
      trunk.pole([0, y, 0], [Math.cos(i) * 0.56, y + 0.36 * rnd(), Math.sin(i) * 0.56], 0.061, 0.014, 0.85, 4)
    }
    this.trunks = trunk.make('trunk', assets.surface('pine bark', 'a09587', 'bark_diff'))
    this.distant = crossed(2, 6.64, 13.16).make('treeline', pine)
    cast(this.branches)
    cast(this.trunks)
    for (let i = 0; i < 4550; i++) {
      const x = rnd() * 480 - 240,
        z = rnd() * 480 - 240
      if (Math.abs(x - roadX(z)) < 7.4 || !clearOfBuildings(x, z)) continue
      const scale = 0.59 + rnd() * 0.915
      const y = ground(x, z) - 0.39
      this.nearTrees.push({ x, y, z, scale, rot: rnd() * 6.28 })
    }
    // Windbreak at both approaches to the station.
    for (const [x, z, scale] of [
      [-11.26, 3.8, 1.1],
      [-13.87, 4, 0.85],
      [8.46, 4.24, 1.17],
      [7.74, -2.16, 0.91],
      [-18.16, 6.51, 1.25],
      [9.125, 24, 0.75],
      [6.847, 19.92, 0.963],
      [-7.45, 39, 0.677],
      [-8.26, 41, 1.04],
      [24, 4, 1.12],
    ]) {
      this.nearTrees.push({ x, y: -0.04, z, scale, rot: rnd() * 6.28 })
    }
    const grass = crossed(3, 1, 0.95)
    this.grass = grass.make('verge', weed)
    this.grass.setEnabled(false)
    // Keep instance buffers local to a stretch of road, so Babylon can frustum-cull the rest.
    for (let j = -10; j < 10; j++) {
      const center = j * 25 + 12.5
      const matrices: Matrix[] = []
      for (let i = 0; i < 3030; i++) {
        const z = center + (rnd() - 0.5) * 25
        const d = 3.692 + rnd() ** 2.25 * 23
        const x = roadX(z) + (rnd() < 0.5 ? -d : d)
        const open = clearOfBuildings(x, z)
        if (!open && ((x < -4.2 && z > 8 && z < 36) || rnd() < 0.74)) continue
        const h =
          (0.13 + rnd() ** 1.45 * 0.72) * (d < 4 ? 0.42 : 1) * (0.78 + 0.36 * Math.sin(x * 2 + z * 0.55))
        matrices.push(transform(x, ground(x, z) - 0.032, z, h * (1.12 + rnd() * 0.92), h, rnd() * 3.14))
      }
      const mesh = this.grass.clone('verge ' + j, null, true)
      mesh.makeGeometryUnique()
      instances(mesh, matrices)
      this.clusters.push({ mesh, x: roadX(center), z: center })
    }
  }
  update(p: Vector3, range: number, force = false) {
    if (!force && Math.hypot(p.x - this.lastX, p.z - this.lastZ) < 5) return
    this.lastX = p.x
    this.lastZ = p.z
    for (const c of this.clusters) c.mesh.setEnabled(Math.hypot(p.x - c.x, p.z - c.z) < range + 22)
    const close: Matrix[] = [],
      far: Matrix[] = []
    for (const tree of this.nearTrees) {
      const { x, y, z, scale, rot } = tree
      const d = (p.x - x) ** 2 + (p.z - z) ** 2
      // Hysteresis prevents reallocating bodies at every change of direction.
      if (d < 27 ** 2 && !tree.release)
        tree.release = this.physics.block([x, y + 3, z], [0.424 * scale, 6, 0.424 * scale])
      if (d > 35 ** 2 && tree.release) {
        tree.release()
        tree.release = undefined
      }
      if (d > 193 ** 2) continue
      const list = d < range ** 2 ? close : far
      list.push(transform(x, y, z, scale, scale, rot))
    }
    for (const mesh of [this.trunks, this.branches]) {
      mesh.setEnabled(close.length > 0)
      if (close.length) instances(mesh, close)
    }
    instances(this.distant, far)
  }
}
