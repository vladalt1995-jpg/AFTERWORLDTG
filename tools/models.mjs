import { Model, TAU } from './mesh.mjs'
import { traveler } from './traveler.mjs'

const m = new Model()
const panel = m.panel.bind(m),
  rod = m.rod.bind(m),
  loft = m.loft.bind(m)
const dark = '242727',
  rubber = '1c1c19',
  silver = 'b0a896',
  steel = '52504a',
  paint = 'c1893c',
  trim = '363834'
const shell = m.part('body')
// Tapered rear tub, angled bonnet, deep wheel arches and rock sliders
panel('metal', dark, [0, 0.52, 0], [1.44, 0.25, 4.35], 0.08)
loft(
  'paint',
  paint,
  [
    [0.68, 1.709, 4.394],
    [0.84, 1.96, 4.45],
    [0.904, 1.96, 4.478],
  ],
  0.076,
)
for (const s of [-1, 1]) {
  loft(
    'paint',
    paint,
    [
      [0.89, 0.127, 4.46, s * 0.912],
      [1, 0.151, 4.47, s * 0.908],
      [1.17, 0.142, 4.4, s * 0.883],
      [1.21, 0.12, 4.314, s * 0.862],
    ],
    0.052,
  )
  panel('metal', trim, [s * 0.889, 1.2, -0.54], [0.111, 0.045, 3.31], 0.033)
}
panel('paint', paint, [0, 1.05, -2.14], [1.77, 0.318, 0.138], 0.055)
panel('paint', paint, [0, 1.05, 1.642], [1.79, 0.318, 1.122], 0.047)
panel('metal', trim, [0, 0.928, -0.56], [1.77, 0.06, 3.212], 0.029)
panel('paint', paint, [0, 1.24, 1.65], [1.68, 0.09, 1.1], 0.07)
panel('metal', dark, [0, 1.291, 1.24], [1.25, 0.025, 0.12], 0.02)
for (const s of [-1, 1]) {
  for (const [z, d] of [
    [0, 1.55],
    [-2, 0.4],
    [2, 0.4],
  ])
    panel('paint', paint, [s * 0.88, 0.648, z], [0.18, 0.41, d], 0.045)
  panel('metal', dark, [s * 0.979, 0.55, 0], [0.048, 0.14, 1.58])
  panel('metal', silver, [s * 0.977, 0.446, 0], [0.21, 0.06, 1.61])
  for (const z of [-1.32, 1.32]) {
    const arc = (a, r, x) => [s * x, 0.426 + Math.sin(a) * r, z + Math.cos(a) * r]
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI,
        b = ((i + 1) / 14) * Math.PI
      const face = (c, pts) => m.face('metal', c, s === 1 ? pts.reverse() : pts)
      face(trim, [arc(a, 0.49, 1.055), arc(b, 0.49, 1.055), arc(b, 0.597, 1.055), arc(a, 0.597, 1.055)])
      face(steel, [arc(a, 0.597, 1.055), arc(b, 0.597, 1.055), arc(b, 0.56, 0.905), arc(a, 0.56, 0.905)])
      face(dark, [arc(a, 0.49, 0.79), arc(b, 0.49, 0.79), arc(b, 0.49, 1.055), arc(a, 0.49, 1.055)])
    }
    panel('metal', dark, [s * 0.89, 0.41, z - 0.498], [0.32, 0.42, 0.045])
  }
  for (const z of [-1.68, -0.88, 0.16, 1.035]) {
    rod('paint', paint, [s * 0.93, 0.68, z], [s * 0.95, 1.21, z], 0.013)
    panel('metal', dark, [s * 0.975, 0.998, z], [0.013, 0.42, 0.018], 0)
  }
  // Separate side panes and window channels
  for (const [z0, z1, a, b] of [
    [-2.14, -1.23, -2.05, -1.23],
    [-1.23, -0.27, -1.23, -0.27],
    [-0.27, 1.08, -0.27, 0.71],
  ]) {
    const low = [s * 0.926, 1.214, z0],
      high = [s * 0.808, 1.917, a]
    const pane = [low, high, [s * 0.808, 1.917, b], [s * 0.926, 1.214, z1]]
    m.face('glass', '88a4aa', s === 1 ? pane : pane.reverse())
    rod('paint', paint, low, high, 0.074, 0.066)
  }
  rod('paint', paint, [s * 0.926, 1.215, 1.08], [s * 0.81, 1.92, 0.71], 0.056)
  for (const z of [-0.74, 0.005]) {
    panel('metal', dark, [s * 0.971, 1.102, z], [0.049, 0.077, 0.22])
    panel('metal', silver, [s * 1.004, 1.12, z], [0.025, 0.038, 0.16])
  }
  rod('metal', dark, [s * 0.92, 1.25, 0.85], [s * 1.147, 1.49, 0.79], 0.03)
  panel('metal', dark, [s * 1.153, 1.51, 0.79], [0.23, 0.177, 0.106], 0.04)
  panel('reflect', '80989d', [s * 1.153, 1.51, 0.731], [0.19, 0.137, 0.01])
  // Seats and headrests
  for (const z of [0.12, -1.03]) {
    panel('cloth', dark, [s * 0.437, 1.135, z - 0.25], [0.65, 0.71, 0.24], 0.1)
    panel('cloth', steel, [s * 0.437, 1.54, z - 0.255], [0.4, 0.238, 0.186], 0.085)
  }
  for (const z of [-2.235, 2.235]) {
    panel('metal', dark, [s * 0.661, 0.905, z], [0.529, 0.317, 0.103], 0.045)
    if (z < 0) {
      for (const [y, c] of [
        [0.983, 'f8aa45'],
        [0.876, 'd92d16'],
        [0.801, 'ede5c6'],
      ])
        panel('rear', c, [s * 0.726, y, z - 0.067], [0.26, 0.072, 0.062])
    } else {
      rod('metal', silver, [s * 0.65, 0.949, 2.2], [s * 0.65, 0.949, 2.31], 0.155, 0.145, 24)
      rod('beam', 'fff9da', [s * 0.65, 0.949, 2.312], [s * 0.65, 0.949, 2.328], 0.123, 0.12, 24)
      panel('rear', 'ff9c23', [s * 0.87, 0.961, 2.29], [0.105, 0.157, 0.04])
    }
  }
  for (const z of [-2.23, 2.23]) panel('metal', dark, [s * 0.72, 0.62, z], [0.173, 0.254, 0.323], 0.031)
}
// Wraparound roof with drip rail, luggage basket, canvas-wrapped cargo
loft(
  'paint',
  'c6b58f',
  [
    [1.89, 1.79, 3.08, 0, -0.69],
    [1.95, 1.81, 3.09, 0, -0.69],
    [2.034, 1.61, 2.92, 0, -0.7],
  ],
  0.115,
)
panel('metal', dark, [0, 1.9, -0.69], [1.84, 0.049, 3.13], 0.09)
for (const s of [-1, 1]) {
  for (const y of [2.089, 2.275]) rod('metal', dark, [s * 0.763, y, -2.07], [s * 0.763, y, 0.655], 0.025)
  for (const z of [-2.055, -1.29, -0.48, 0.63])
    rod('metal', trim, [s * 0.763, 1.987, z], [s * 0.763, 2.275, z], 0.026)
}
for (let i = 0; i < 9; i++) {
  const z = -2.055 + i * 0.335
  rod('metal', trim, [-0.763, 2.104, z], [0.763, 2.104, z], 0.022)
  if (i === 0 || i === 8) rod('metal', dark, [-0.763, 2.275, z], [0.763, 2.275, z], 0.024)
}
panel('cloth', '52543d', [-0.237, 2.28, -1.06], [0.94, 0.366, 1.54], 0.128)
for (const z of [-1.58, -0.54]) panel('cloth', '302e24', [-0.237, 2.28, z], [0.955, 0.38, 0.069])
rod('cloth', '857255', [0.454, 2.29, -1.897], [0.454, 2.29, -0.41], 0.202, 0.185, 16)
for (const z of [-1.65, -0.69]) rod('cloth', dark, [0.454, 2.29, z], [0.454, 2.29, z + 0.055], 0.207)
for (let i = -1.5; i < 2; i++) {
  rod('metal', dark, [i * 0.37, 2.155, 0.596], [i * 0.37, 2.155, 0.732], 0.125, 0.115, 16)
  rod('beam', 'e2d9bd', [i * 0.37, 2.155, 0.738], [i * 0.37, 2.155, 0.75], 0.096, 0.096, 16)
}
m.face('glass', '829fa3', [
  [-0.926, 1.21, -2.14],
  [-0.808, 1.917, -2.05],
  [0.808, 1.917, -2.05],
  [0.926, 1.21, -2.14],
])
m.face('glass', 'c1cfc7', [
  [-0.926, 1.212, 1.08],
  [0.926, 1.212, 1.08],
  [0.81, 1.92, 0.71],
  [-0.81, 1.92, 0.71],
])
for (const z of [-2.24, 2.24]) panel('metal', steel, [0, 0.604, z], [2.045, 0.186, 0.265], 0.074)
panel('metal', dark, [0, 0.945, 2.248], [0.97, 0.41, 0.109])
for (let i = -4; i <= 4; i++) panel('metal', silver, [i * 0.1, 0.945, 2.314], [0.026, 0.336, 0.042], 0)
rod('metal', dark, [0, 0.8, -2.22], [0, 0.8, -2.46], 0.16)
panel('metal', silver, [-0.614, 0.661, -2.392], [0.44, 0.115, 0.014], 0)
rod('metal', dark, [0.842, 1.175, -1.983], [0.906, 2.986, -2.17], 0.015, 0.004)
// Dashboard, vents, wheel rim, spokes, gauges, rear view mirror and wipers
panel('cloth', trim, [0, 1.193, 0.953], [1.79, 0.187, 0.449], 0.075)
panel('metal', dark, [-0.416, 1.239, 0.754], [0.68, 0.199, 0.251], 0.074)
for (const x of [-0.55, -0.316]) {
  rod('metal', silver, [x, 1.23, 0.64], [x, 1.23, 0.617], 0.088, 0.085, 18)
  rod('metal', dark, [x, 1.23, 0.616], [x, 1.23, 0.61], 0.077, 0.077, 18)
  for (let i = 0; i < 19; i++) {
    const a = TAU * (0.644 - i * 0.044)
    const p = (r) => [x + Math.cos(a) * r, 1.23 + Math.sin(a) * r, 0.604]
    rod('dial', 'eac582', p(0.069), p(i % 3 === 0 ? 0.054 : 0.061), 0.0019, 0.0019, 4)
  }
}
for (const x of [-0.425, 0.39]) rod('metal', rubber, [x - 0.26, 1.288, 1.046], [x + 0.28, 1.31, 1.019], 0.01)
panel('metal', dark, [0, 1.79, 0.737], [0.319, 0.099, 0.063])
panel('reflect', '658184', [0, 1.79, 0.7], [0.29, 0.078, 0.012])
for (let i = 0; i < 9; i++)
  panel('metal', rubber, [0.061 + i * 0.029, 1.201, 0.721], [0.016, 0.134, 0.017], 0)
for (const x of [-0.55, -0.316]) {
  m.part(x === -0.55 ? 'speedNeedle' : 'fuelNeedle', [x, 1.23, 0.593], shell)
  rod('dial', 'fa8235', [0, 0, 0], [-0.046, -0.034, 0], 0.004, 0.002)
  rod('metal', trim, [0, 0, -0.013], [0, 0, 0.01], 0.011)
}
m.part('steering', [-0.44, 1.133, 0.459], shell)
m.lathe(
  'metal',
  rubber,
  [0, 0, 0],
  [0, 0, 1],
  [
    [-0.021, 0.18],
    [-0.017, 0.204],
    [0.017, 0.204],
    [0.021, 0.18],
  ],
  28,
  true,
)
rod('metal', dark, [0, 0, -0.026], [0, 0, 0.113], 0.063)
for (const [x, y] of [
  [-0.19, 0.01],
  [0.19, 0.01],
  [0, -0.19],
])
  rod('metal', steel, [0, 0, 0], [x, y, 0], 0.025)

m.part('wheel')
m.lathe(
  'rubber',
  rubber,
  [0, 0, 0],
  [1, 0, 0],
  [
    [-0.147, 0.248],
    [-0.167, 0.306],
    [-0.148, 0.395],
    [-0.114, 0.43],
    [0.114, 0.43],
    [0.148, 0.395],
    [0.167, 0.306],
    [0.147, 0.248],
  ],
  36,
  true,
)
for (let i = 0; i < 40; i++) {
  const a = (i * TAU) / 40
  for (const s of [-1, 1]) {
    const p = (x, q) => [s * x, 0.427 * Math.cos(q), 0.427 * Math.sin(q)]
    rod('rubber', '272622', p(0.003, a), p(0.135, a + s * 0.067), 0.019, 0.021, 5)
  }
}
rod('metal', steel, [-0.136, 0, 0], [0.136, 0, 0], 0.264, 0.264, 28)
for (const s of [-1, 1]) {
  const circle = (x, r, c) => rod('metal', c, [s * x, 0, 0], [s * (x + 0.013), 0, 0], r, r, 28)
  circle(0.126, 0.268, silver)
  circle(0.14, 0.241, dark)
  circle(0.152, 0.199, steel)
  circle(0.164, 0.113, silver)
  circle(0.176, 0.077, trim)
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8
    for (const [r, b, c] of [
      [0.157, 0.034, dark],
      [0.093, 0.012, trim],
    ]) {
      const p = (x) => [s * x, r * Math.cos(a), r * Math.sin(a)]
      rod('metal', c, p(0.157), p(0.191), b)
    }
  }
}
await m.save('rover')
await traveler()

import { salvage } from './salvage.mjs'
await salvage()
