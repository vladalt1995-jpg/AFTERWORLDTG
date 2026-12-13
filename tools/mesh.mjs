// Geometry authoring in game metres. The glTF loader mirrors X when switching handedness.
import { Document, NodeIO } from '@gltf-transform/core'
export const add = (a, b) => a.map((v, i) => v + b[i])
export const sub = (a, b) => a.map((v, i) => v - b[i])
export const mul = (a, n) => a.map((v) => v * n)
const unit = (a) => mul(a, 1 / Math.hypot(...a))
const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a]
const linear = (hex) => hex.match(/../g).map((s) => (parseInt(s, 16) / 255) ** 2.2)
const flip = ([x, y, z]) => [-x, y, z]
export const TAU = Math.PI * 2
export class Model {
  doc = new Document()
  scene = this.doc.createScene()
  buffer = this.doc.createBuffer()
  materials = {}
  nodes = []
  part(name, p = [0, 0, 0], parent = this.scene) {
    this.node = this.doc.createNode(name).setTranslation(flip(p))
    parent.addChild(this.node)
    this.streams = {}
    this.nodes.push([this.node, this.streams])
    return this.node
  }
  face(mat, color, vs, uv, shade = 1) {
    const stream = (this.streams[mat] ??= { positions: [], colors: [], normals: [], uv: [], indices: [] })
    const base = stream.positions.length / 3,
      n = unit(cross(sub(vs[1], vs[0]), sub(vs[2], vs[0])))
    if (!isFinite(n[0])) throw Error('Degenerate face ' + JSON.stringify(vs))
    const rgb = linear(color)
    vs.forEach((v, i) => {
      stream.positions.push(...flip(v))
      stream.normals.push(...flip(n))
      stream.colors.push(...mul(rgb, Array.isArray(shade) ? shade[i] : shade))
      const [x, y, z] = v
      stream.uv.push(
        ...(uv?.[i] ?? [Math.abs(n[0]) > 0.72 ? z : x, Math.abs(n[1]) > 0.72 ? z : -y]).map((t) => t * 0.58),
      )
      if (i >= 2) stream.indices.push(base, base + i, base + i - 1)
    })
  }
  // Loft through horizontal elliptical or rounded rectangular sections.
  loft(m, c, levels, r = 0, steps = 2) {
    let prev
    levels.forEach(([y, w, d, x = 0, z = 0], j) => {
      const ring = []
      for (let k = 0; k < 4; k++)
        for (let i = 0; i <= steps; i++) {
          const a = ((k + i / steps) * Math.PI) / 2,
            q = Math.min(r, w * 0.49, d * 0.49)
          if (r === 0 && i !== 0) continue
          const dx = k === 0 || k === 3 ? 1 : -1,
            dz = k < 2 ? 1 : -1
          ring.push([x + (w / 2 - q) * dx + Math.cos(a) * q, y, z + (d / 2 - q) * dz + Math.sin(a) * q])
        }
      if (!prev) this.face(m, c, ring)
      else
        ring.forEach((v, i) => {
          const h = (i + 1) % ring.length
          this.face(m, c, [prev[i], v, ring[h], prev[h]], null, [0.83, 1, 1, 0.83])
        })
      if (j === levels.length - 1) this.face(m, c, ring.slice().reverse())
      prev = ring
    })
  }
  panel(m, c, [x, y, z], [w, h, d], r = 0.01) {
    const b = Math.min(r * 0.5, w * 0.19, h * 0.22, d * 0.19)
    const slice = (dy, s = 0) => [y + dy, w - s, d - s, x, z]
    this.loft(
      m,
      c,
      b
        ? [slice(-h / 2, b), slice(-h / 2 + b), slice(h / 2 - b), slice(h / 2, b)]
        : [slice(-h / 2), slice(h / 2)],
      r,
      1,
    )
  }
  // Revolve a profile about the axis a -> b. The first coordinate is distance along it.
  lathe(m, c, a, b, profile, count = 16, closed = false) {
    const axis = unit(sub(b, a)),
      u = unit(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])),
      v = cross(axis, u)
    const rings = profile.map(([t, r]) =>
      Array.from({ length: count }, (_, i) => {
        const q = (TAU * i) / count
        return add(add(a, mul(axis, t)), add(mul(u, Math.cos(q) * r), mul(v, Math.sin(q) * r)))
      }),
    )
    if (!closed) {
      this.face(m, c, rings[0].slice().reverse())
      this.face(m, c, rings.at(-1))
    }
    rings.forEach((ring, k) => {
      if (!k && !closed) return
      const old = rings.at(k - 1)
      ring.forEach((p, i) => {
        const j = (i + 1) % count
        this.face(m, c, [old[i], old[j], ring[j], p])
      })
    })
  }
  rod(m, c, a, b, r, r2 = r, s = 8) {
    this.lathe(
      m,
      c,
      a,
      b,
      [
        [0, r],
        [Math.hypot(...sub(b, a)), r2],
      ],
      s,
    )
  }
  async save(name) {
    for (const [part, streams] of this.nodes) {
      if (!Object.keys(streams).length) continue
      const mesh = this.doc.createMesh(part.getName())
      for (const [key, data] of Object.entries(streams)) {
        const mat = (this.materials[key] ??= this.doc
          .createMaterial(key)
          .setMetallicFactor(key === 'metal' ? 0.75 : 0.08)
          .setRoughnessFactor(0.73))
        const acc = (arr, type, ArrayType = Float32Array) =>
          this.doc.createAccessor().setBuffer(this.buffer).setType(type).setArray(new ArrayType(arr))
        mesh.addPrimitive(
          this.doc
            .createPrimitive()
            .setMaterial(mat)
            .setAttribute('POSITION', acc(data.positions, 'VEC3'))
            .setAttribute('NORMAL', acc(data.normals, 'VEC3'))
            .setAttribute('COLOR_0', acc(data.colors, 'VEC3'))
            .setAttribute('TEXCOORD_0', acc(data.uv, 'VEC2'))
            .setIndices(
              acc(data.indices, 'SCALAR', data.positions.length > 65535 * 3 ? Uint32Array : Uint16Array),
            ),
        )
      }
      part.setMesh(mesh)
    }
    await new NodeIO().write('public/assets/' + name + '.glb', this.doc)
  }
}
