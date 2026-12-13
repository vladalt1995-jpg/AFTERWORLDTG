import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Material } from '@babylonjs/core/Materials/material'
export type Point = [number, number, number]
type UV = [number, number]
const v = (p: Point) => Vector3.FromArray(p)
export const point = (vec: Vector3): Point => [vec.x, vec.y, vec.z]

// Static geometry is batched per surface and district. UVs are given in metres.
export class Batch {
  pos: number[] = []
  uv: number[] = []
  indices: number[] = []
  colors: number[] = []
  quad(
    a: Point,
    b: Point,
    c: Point,
    d: Point,
    shade: number | number[] = 1,
    repeat: UV = [1, 1],
    offset: UV = [0, 0],
  ) {
    const i = this.pos.length / 3
    this.pos.push(...a, ...b, ...c, ...d)
    const [u, v] = offset,
      [w, h] = repeat
    this.uv.push(u, v, u + w, v, u + w, v + h, u, v + h)
    this.indices.push(i, i + 2, i + 1, i, i + 3, i + 2)
    for (let k = 0; k < 4; k++) {
      const s = typeof shade === 'number' ? shade : shade[k]
      this.colors.push(s, s, s, 1)
    }
  }

  // Local X, Y, Z axes permit sloping cladding, braces and pitched roofs.
  panel(center: Point, size: Point, shade = 1, roll = 0, pitch = 0, yaw = 0) {
    const [w, h, d] = size
    const vertex = (i: number, j: number, k: number): Point => {
      const x = i * w * 0.5,
        y = j * h * 0.5,
        z = k * d * 0.5
      const t = y * Math.cos(pitch) - z * Math.sin(pitch),
        p = z * Math.cos(pitch) + y * Math.sin(pitch)
      const u = x * Math.cos(roll) - t * Math.sin(roll)
      return [
        center[0] + u * Math.cos(yaw) + p * Math.sin(yaw),
        center[1] + x * Math.sin(roll) + t * Math.cos(roll),
        center[2] + p * Math.cos(yaw) - u * Math.sin(yaw),
      ]
    }
    const a = vertex(-1, -1, -1),
      b = vertex(1, -1, -1),
      c = vertex(1, 1, -1),
      d0 = vertex(-1, 1, -1)
    const e = vertex(-1, -1, 1),
      f = vertex(1, -1, 1),
      g = vertex(1, 1, 1),
      k = vertex(-1, 1, 1)
    const s = [shade * 0.66, shade * 0.66, shade, shade],
      off: UV = [center[0] * 0.27, center[2] * 0.23]
    this.quad(b, a, d0, c, s, [w / 3, h / 3], off)
    this.quad(e, f, g, k, s, [w / 3, h / 3], off)
    this.quad(a, e, k, d0, s, [d / 3, h / 3], off)
    this.quad(f, b, c, g, s, [d / 3, h / 3], off)
    this.quad(d0, k, g, c, shade, [d / 3, w / 3], off)
    this.quad(a, b, f, e, shade * 0.52, [w / 3, d / 3], off)
  }
  pole(a: Point, b: Point, r: number, top = r, shade = 1, n = 7) {
    const from = v(a),
      to = v(b),
      axis = to.subtract(from).normalize()
    const right = Vector3.Cross(axis, Math.abs(axis.y) > 0.9 ? Vector3.Right() : Vector3.Up()).normalize()
    const side = Vector3.Cross(axis, right)
    const delta = (i: number) =>
      right.scale(Math.cos((2 * Math.PI * i) / n)).add(side.scale(Math.sin((2 * Math.PI * i) / n)))
    for (let i = 0; i < n; i++) {
      const p = delta(i),
        q = delta(i + 1)
      this.quad(
        point(from.add(p.scale(r))),
        point(from.add(q.scale(r))),
        point(to.add(q.scale(top))),
        point(to.add(p.scale(top))),
        [shade * 0.63, shade * 0.63, shade, shade],
        [Math.max(0.09, r * 0.8), Vector3.Distance(from, to) * 0.4],
        [i / n, 0],
      )
    }
  }
  make(name: string, mat: Material) {
    const mesh = new Mesh(name, mat.getScene())
    const data = new VertexData()
    data.positions = this.pos
    data.indices = this.indices
    data.uvs = this.uv
    data.colors = this.colors
    data.normals = []
    VertexData.ComputeNormals(this.pos, this.indices, data.normals)
    data.applyToMesh(mesh)
    mesh.material = mat
    mesh.receiveShadows = true
    mesh.isPickable = false
    return mesh
  }
}
