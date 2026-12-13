import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh'
import type { Assets } from '../core/assets'
import type { Physics } from '../physics/world'
import { random } from '../core/math'
import { Batch, type Point } from './geometry'
import { sign } from './signs'
import { elevation, roadX } from './land'

export function district(assets: Assets, physics: Physics, cast: (mesh: AbstractMesh) => void) {
  const r = random(71)
  const timber = new Batch(),
    red = new Batch(),
    steel = new Batch(),
    roof = new Batch(),
    concrete = new Batch()
  const detail = new Batch(),
    white = new Batch(),
    window = new Batch(),
    wire = new Batch(),
    amber = new Batch()
  const block = (batch: Batch, center: Point, size: Point, shade = 1) => {
    batch.panel(center, size, shade)
    physics.block(center, size)
  }
  // An open front, raised lintel, glazed bays and work surfaces.
  function building(x: number, z: number, kind: 'house' | 'shop' | 'garage') {
    const barn = kind === 'garage',
      shop = kind === 'shop'
    const w = shop ? 12 : 9,
      d = shop ? 7 : 8,
      h = barn ? 4 : 3.18,
      open = barn ? 5 : 1.55
    const facade = kind === 'house' ? timber : concrete
    const front = z - d / 2
    for (const s of [-1, 1]) {
      const bay = (w - open) / 2,
        m = x + (s * (open + bay)) / 2
      block(facade, [x + (s * w) / 2, h * 0.5, z], [0.2, h, d])
      if (barn) block(facade, [m, h * 0.5, front], [bay, h, 0.22])
      else {
        for (const [y, height] of [
          [0.47, 0.94],
          [2.748, 0.865],
        ])
          block(facade, [m, y, front], [bay, height, 0.18])
        for (const side of [-1, 1])
          block(facade, [m + side * bay * 0.415, 1.63, front], [bay * 0.17, 1.4, 0.175])
        block(window, [m, 1.63, front], [bay * 0.67, 1.38, 0.047])
        for (let i = -1; i <= 1; i++)
          white.panel([m + i * bay * 0.32, 1.63, front - 0.064], [0.073, 1.41, 0.08])
        white.panel([m, 1.94, front - 0.069], [bay * 0.7, 0.067, 0.09])
        white.panel([m, 0.94, front - 0.1], [bay * 0.74, 0.08, 0.28])
        if (!shop || s < 0)
          for (let k = 0; k < 3; k++)
            timber.panel(
              [m, 1.16 + k * 0.38, front - 0.158 - k * 0.018],
              [bay * 0.84, 0.187, 0.055],
              r() * 0.5 + 0.6,
              r() * 0.51 - 0.255,
            )
      }
      timber.panel([x + (s * open) / 2, h * 0.45, front - 0.05], [0.16, h * 0.9, 0.27])
      steel.pole([x + (s * w) / 2, 0.08, front - 0.16], [x + (s * w) / 2, h + 0.2, front - 0.16], 0.077)
      // Sheet seams and gables
      const pitch = barn ? 0.239 : 0.44,
        dy = (w / 2) * Math.tan(pitch),
        length = (w * 0.5 + 0.55) / Math.cos(pitch)
      const roofY = h + dy * 0.5 - 0.04
      roof.panel([x + s * w * 0.25, roofY, z], [length, 0.155, d + 1.12], 0.77, -s * pitch)
      for (let j = 0; j <= 22; j++)
        steel.panel(
          [x + s * w * 0.25, roofY + 0.085, z + (j / 22 - 0.5) * (d + 1.05)],
          [length, 0.061, 0.041],
          0.71,
          -s * pitch,
        )
      const faceZ = z + (s * d) / 2
      facade.quad(
        [x - w / 2, h - 0.05, faceZ],
        [x + w / 2, h - 0.05, faceZ],
        [x + 0.01, h + dy, faceZ],
        [x - 0.01, h + dy, faceZ],
        0.79,
        [w / 3, dy / 3],
      )
      timber.panel([x + s * w * 0.25, roofY, front - 0.57], [length, 0.286, 0.149], 0.63, -s * pitch)
      steel.panel([x + s * (w / 2 + 0.5), h - 0.23, z], [0.16, 0.116, d + 1.32])
      steel.panel([x + s * (w / 2 - 0.62), 1.12, z + 1], [0.89, 2, 2.1], 0.54)
      for (let i = 0; i < 4; i++)
        timber.panel([x + s * (w / 2 - 0.83), 0.54 + i * 0.52, z + 1], [0.95, 0.067, 2.21])
      physics.block([x + s * (w / 2 - 0.62), 1.1, z + 1], [0.95, 2, 2.14])
    }
    block(facade, [x, h / 2, z + d / 2], [w, h, 0.22])
    block(facade, [x, h - 0.38, front], [open, 0.76, 0.207])
    block(timber, [x, h - 0.03, z], [w, 0.152, d], 0.41)
    timber.panel([x, 0.014, z], [w, 0.044, d], 0.51)
    for (let i = 0; i < 6; i++) timber.panel([x, h - 0.156, z - d / 2 + (i * d) / 5], [w, 0.19, 0.167], 0.47)
    block(timber, [x, 0.42, z + 2], [3, 0.83, 0.95], 0.73)
    concrete.panel([x - 2, h + 1.11, z + 1], [0.71, 2.66, 0.68])
    steel.panel([x - 2, h + 2.42, z + 1], [0.885, 0.13, 0.89])
    if (kind === 'house') {
      for (const s of [-1, 1]) {
        block(timber, [x + s * 1.72, 1.25, front - 1.42], [0.156, 2.52, 0.17])
        timber.panel([x + s * 1.72, 2.024, front - 1.121], [0.152, 0.934, 0.102], 1, 0, 0.652)
      }
      roof.panel([x, 2.557, front - 0.87], [4.15, 0.152, 2.19], 1, 0, -0.214)
      timber.panel([x + open / 2 + 0.522, 1.15, front - 0.53], [1.432, 2.27, 0.1], 0.88, 0, 0, 0.784)
      physics.block([x + open / 2 + 0.522, 1.15, front - 0.53], [1.432, 2.27, 0.1], 0.784)
    } else if (barn) {
      for (let j = 0; j < 7; j++)
        steel.panel([x, h - 0.72 - j * 0.083, front - 0.12], [open + 0.22, 0.076, 0.059], 1.3)
      sign(assets, [x, h - 0.32, front - 0.177], 3.05, 0.517, 'Г А Р А Ж', '#363834', '#f0dfb8')
    } else {
      sign(assets, [x, h - 0.417, front - 0.133], 5.141, 0.732, 'М А Р К Е Т', '#93361c', '#ebd8b5')
    }
  }
  building(-14, 30, 'shop')
  building(13, 16, 'house')
  building(17, 34, 'garage')
  building(-15, -21, 'house')
  building(13, -22, 'house')
  // Forecourt with a faded enamel canopy and two islands
  for (const x of [-16.3, -9.6]) {
    block(concrete, [x, 0.136, 15.59], [1.456, 0.227, 6.42])
    block(white, [x, 2.4, 15.6], [0.397, 4.76, 0.39])
    red.panel([x, 0.799, 15.6], [0.45, 1.36, 0.453])
    for (const s of [-1, 1]) {
      steel.panel([x + s * 0.691, 4.1, 15.612], [0.159, 2.03, 0.15], 1, -s * 0.78)
      const z = 15.6 + s * 1.769
      block(red, [x, 0.936, z], [0.93, 1.33, 0.68])
      white.panel([x, 1.514, z], [1.036, 0.849, 0.763])
      detail.panel([x, 1.587, z - 0.392], [0.81, 0.385, 0.079])
      amber.panel([x, 1.659, z - 0.435], [0.48, 0.094, 0.014])
      for (let j = -2; j < 3; j++) steel.panel([x + j * 0.127, 0.74, z - 0.36], [0.043, 0.331, 0.025])
      red.panel([x, 1.986, z], [1.079, 0.113, 0.827])
      let p: Point = [x + 0.439, 1.72, z]
      for (let j = 1; j <= 16; j++) {
        const a = (Math.PI * j) / 16,
          q: Point = [x + 0.47 + j * 0.021, 1.72 - j * 0.035 - Math.sin(a) * 0.985, z - 0.19 * Math.sin(a)]
        wire.pole(p, q, 0.034)
        p = q
      }
    }
  }
  block(steel, [-13, 4.773, 15.6], [13.17, 0.213, 8.35])
  red.panel([-13, 5.151, 15.6], [13.358, 0.741, 8.478])
  for (const y of [4.85, 5.45]) white.panel([-13, y, 15.6], [13.436, 0.093, 8.556])
  for (let j = 0; j < 14; j++) steel.panel([-19.4 + j * 0.98, 4.594, 15.6], [0.11, 0.16, 8.22])
  sign(assets, [-12.97, 5.154, 11.331], 6.82, 0.848, 'С  Е  В  Е  Р', '#ac3722', '#fff1d8')
  block(steel, [-6.456, 3.8, 8.47], [0.42, 7.61, 0.43])
  red.panel([-6.456, 6.41, 8.47], [2.246, 2.027, 0.357])
  sign(assets, [-6.456, 6.41, 8.19], 2.129, 1.915, 'АЗС', '#ae3925', '#f2dfbd')
  sign(assets, [-6.456, 4.38, 8.211], 1.717, 1.75, '92   – –|95   – –|ДТ   – –', '#272f31', '#dac585')
  for (const y of [3.434, 5.309]) steel.panel([-6.456, y, 8.4], [1.896, 0.115, 0.348])
  // Water tower and service ladder
  const tank: Point = [-24, 0, 34]
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    const foot: Point = [tank[0] + Math.cos(a) * 2.21, 0, tank[2] + Math.sin(a) * 2.21]
    const end: Point = [tank[0] + Math.cos(a) * 1.95, 10.2, tank[2] + Math.sin(a) * 1.95]
    steel.pole(foot, end, 0.166, 0.14)
    steel.pole(foot, [tank[0] + Math.cos(a + 1.047) * 1.95, 10, tank[2] + Math.sin(a + 1.047) * 1.95], 0.066)
  }
  physics.block([-24, 6, 34], [4.43, 12, 4.4])
  roof.pole([-24, 9.85, 34], [-24, 14.31, 34], 2.71, 2.71, 1, 24)
  steel.pole([-24, 14.3, 34], [-24, 15.57, 34], 2.921, 0.091, 1, 24)
  for (const y of [10, 12, 14.29]) steel.pole([-24, y, 34], [-24, y + 0.126, 34], 2.779, 2.779, 1, 24)
  // Telegraph line with catenary sag
  for (let z = -216; z < 227; z += 26) {
    const x = roadX(z) + 5.81,
      y = elevation(z)
    timber.pole([x, y, z], [x + 0.19, y + 8.67, z], 0.157, 0.107)
    physics.block([x, y + 4.3, z], [0.27, 8.6, 0.27])
    timber.panel([x + 0.19, y + 7.884, z], [2.473, 0.169, 0.175])
    for (const n of [-0.935, 0.44, 1.14]) {
      const px = x + n
      steel.pole([px, y + 7.9, z], [px, y + 8.261, z], 0.061, 0.079)
      let p: Point = [px, y + 8.261, z]
      for (let j = 1; j <= 10; j++) {
        const t = j / 10
        const q: Point = [
          px + (roadX(z + 26) - roadX(z)) * t,
          y + 8.261 + (elevation(z + 26) - y) * t - 3.8 * t * (1 - t),
          z + 26 * t,
        ]
        wire.pole(p, q, 0.018, 0.018, 0.68, 4)
        p = q
      }
    }
  }
  for (const [x, z] of [
    [4.83, 6.2],
    [-4.8, 47],
    [4.98, 115],
  ]) {
    const u = x + roadX(z),
      y = elevation(z)
    steel.pole([u, y, z], [u, y + 2.807, z], 0.053)
    physics.block([u, y + 1.43, z], [0.115, 2.858, 0.115])
    sign(assets, [u, y + 2.605, z - 0.074], 0.972, 0.972, '40', '#e9dfc1', '#24231f', true)
  }
  for (const [x, z] of [
    [6.92, 1],
    [-6.4, -12],
    [6.88, 21],
    [-7.16, 40],
  ]) {
    for (let i = 0; i < 19; i++) {
      if (i === 4 || i === 5 || r() < 0.107) continue
      const z0 = z + i * 0.427
      timber.panel(
        [x, 0.593, z0],
        [0.109, 1.29 + r() * 0.365, 0.35],
        0.72 + r() * 0.44,
        r() * 0.19 - 0.098,
        r() * 0.24 - 0.12,
      )
    }
    for (const y of [0.36, 1.026]) timber.panel([x + 0.079, y, z + 3.852], [0.12, 0.155, 8.294], 0.81)
    physics.block([x, 0.646, z + 3.852], [0.166, 1.294, 8.294])
  }
  for (const [x, z] of [
    [-7, 20],
    [-8, 21],
    [9, 21],
    [8.95, 22],
    [-17, 10],
    [-18, 11],
    [11, 29],
  ]) {
    red.pole([x, 0.087, z], [x, 0.978, z], 0.334, 0.334, 1, 14)
    for (const y of [0.122, 0.394, 0.69, 0.97]) steel.pole([x, y, z], [x, y + 0.032, z], 0.35, 0.35, 1, 14)
    steel.pole([x, 0.928, z], [x, 0.968, z], 0.343, 0.009, 1, 14)
    physics.block([x, 0.5, z], [0.682, 0.98, 0.682])
  }
  for (const [batch, material] of [
    [timber, assets.surface('siding', 'dccdb4', 'plank')],
    [steel, assets.surface('zinc', '686963', 'rust', 0.7, 0.45)],
    [red, assets.surface('vermilion', 'bd3422', 'rust', 0.75, 0.24)],
    [roof, assets.surface('oxidized', '85604b', 'rust', 0.7, 0.24)],
    [concrete, assets.surface('plaster', 'dccfb9', 'wall')],
    [white, assets.surface('enamel', 'fff6e2', 'rust', 0.62, 0.27)],
    [window, assets.surface('window', '293335', undefined, 0.18, 0.38)],
    [detail, assets.surface('meter', '2d302b')],
    [wire, assets.surface('wire', '241d17')],
    [amber, assets.surface('display', 'caaf65')],
  ] as const) {
    const mesh = batch.make(material.name, material)
    if (batch !== wire) cast(mesh)
    mesh.freezeWorldMatrix()
  }
}
