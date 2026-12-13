import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { random } from '../core/math'
import { elevation, ground, roadX } from './land'
import { Batch, type Point } from './geometry'
import type { Assets } from '../core/assets'
import type { Physics } from '../physics/world'

export function terrain(assets: Assets, physics: Physics) {
  const rand = random(311)
  const mesh = new Mesh('250 km marker', assets.scene)
  const data = new VertexData()
  const p: number[] = [],
    indices: number[] = [],
    uv: number[] = [],
    colors: number[] = []
  const grid: number[] = []
  for (let i = -250; i <= 250; i += 2) grid.push(i)
  for (const z of grid)
    for (const x of grid) {
      const y = ground(x, z),
        i = p.length / 3
      p.push(x, y, z)
      uv.push(x * 0.237, z * 0.237)
      const s = (0.7 + 0.23 * Math.sin(0.28 * x + 0.214 * z) + rand() * 0.21) * Math.max(0.41, 1 - y * 0.009)
      colors.push(s * 0.87, s, s * 0.86, 1)
      if (z < 250 && x < 250)
        indices.push(i, i + 1, i + grid.length, i + 1, i + grid.length + 1, i + grid.length)
    }
  data.positions = p
  data.uvs = uv
  data.indices = indices
  data.colors = colors
  data.normals = []
  VertexData.ComputeNormals(p, indices, data.normals)
  data.applyToMesh(mesh)
  mesh.material = assets.surface('pine needles', 'd6ceae', 'soil')
  mesh.receiveShadows = true
  mesh.isPickable = false
  physics.terrain(mesh)
  for (const side of [-1, 1]) {
    physics.block([side * 249, 24, 0], [2, 142, 500])
    physics.block([0, 24, side * 249], [500, 142, 2])
  }

  const asphalt = new Batch(),
    lines = new Batch(),
    fissures = new Batch(),
    gravel = new Batch()
  const pos = (x: number, z: number, h = 0.037): Point => [x + roadX(z), elevation(z) + h, z]
  const edge = (z: number, s: number) =>
    s * (4.04 + Math.sin(z * 1.76 + s) * 0.052 + Math.sin(z * 4.8 + s) * 0.08 + Math.sin(z * 0.43) * 0.109)
  const stripe = (x: number, z: number, w: number, d: number, t: number) => {
    lines.quad(
      pos(x, z, 0.045),
      pos(x, z + d, 0.045),
      pos(x + w, z + d, 0.045),
      pos(x + w, z, 0.045),
      t,
      [d * 0.45, w * 0.45],
      [z, x],
    )
  }
  for (let z = -250; z < 250; z += 0.5) {
    const n = z + 0.5
    for (const s of [-1, 1]) {
      const x0 = edge(z, s),
        x1 = edge(n, s)
      const band = [0, 1.18, 2.7, 3.54]
      for (let j = 0; j < 4; j++) {
        const a = s * band[j],
          b = s * band[j + 1]
        const shade = [0.89, 0.81, 1, 0.75, 0.2]
        asphalt.quad(
          pos(a, z),
          pos(a, n),
          pos(j < 3 ? b : x1, n),
          pos(j < 3 ? b : x0, z),
          [shade[j], shade[j], shade[j + 1], shade[j + 1]],
          [0.5 / 6, s * 0.19],
          [z / 6, a / 6],
        )
      }
      if (rand() > 0.16)
        stripe(s * 3.47, z, 0.079 + rand() * 0.05, rand() * 0.09 + 0.411, 0.22 + rand() * 0.49)
      if (rand() > 0.47) {
        const x = s * (2.76 + rand() * 1.28),
          d = rand() * 0.125 + 0.009
        gravel.panel(pos(x, z), [d, 0.018 + rand() * 0.024, d * 0.73], 0.33 + rand(), 0.1, 0.14, rand() * 3)
      }
    }
    if ((z + 253) % 8 < 3 && rand() > 0.054)
      stripe(-0.067, z, 0.115 + rand() * 0.056, 0.445 + rand() * 0.054, 0.37 + rand() * 0.57)
    if (rand() < 0.15) {
      let x = -4 + rand() * 5,
        b = z
      for (let i = 0; i < 16 && x < 4; i++) {
        const u = x + 0.04 + rand() * 0.39,
          c = b - 0.21 + rand() * 0.51
        const w = 0.009 + rand() * 0.026
        fissures.quad(
          pos(x, b, 0.042),
          pos(x, b + w, 0.042),
          pos(u, c + w, 0.042),
          pos(u, c, 0.042),
          0.21 + rand() * 0.5,
        )
        x = u
        b = c
      }
    }
  }
  asphalt.make('fractured asphalt', assets.surface('asphalt', 'cfdae0', 'road', 0.73))
  lines.make('worn paint', assets.surface('old ivory', 'f5dfac', 'wall'))
  fissures.make('cracks', assets.surface('tar', '392d24'))
  gravel.make('rubble', assets.surface('aggregate', '786551', 'wall'))
  const lot = new Batch()
  lot.panel([-15, -0.06, 22], [22, 0.159, 28], 0.75)
  lot.make('forecourt', assets.surface('concrete', 'a5a097', 'wall'))
}
