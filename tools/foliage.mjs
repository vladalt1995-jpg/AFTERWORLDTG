import sharp from 'sharp'
let seed = 1409
const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const out = 'public/assets/'
const canvas = (w, h, def, body) =>
  Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      w +
      '" height="' +
      h +
      '"><defs>' +
      def +
      '</defs>' +
      body +
      '</svg>',
  )
const crop = { left: 0, top: 15, width: 224, height: 439 }
const alpha = await sharp('.work/twig_alpha.jpg').extract(crop).greyscale().linear(2.5, -35).raw().toBuffer()
const twig = await sharp('.work/twig_diff.jpg')
  .extract(crop)
  .joinChannel(alpha, { raw: { width: 224, height: 439, channels: 1 } })
  .linear([1.37, 1.77, 1.24, 1], [9, 12, 8, 0])
  .resize(104)
  .png()
  .toBuffer()
const img = (id, data, w, h) =>
  '<image id="' +
  id +
  '" width="' +
  w +
  '" height="' +
  h +
  '" href="data:image/png;base64,' +
  data.toString('base64') +
  '"/>'
const use = (id, x, y, rot, sx, sy = sx) =>
  '<use href="#' +
  id +
  '" transform="translate(' +
  x +
  ',' +
  y +
  ') rotate(' +
  rot +
  ') scale(' +
  sx +
  ',' +
  sy +
  ')"/>'
let branch = '<path fill="#625540" d="M253 507 L257 45 265 507"/>'
for (let i = 0; i < 20; i++) {
  const t = i / 20,
    y = 490 - 359 * t
  for (const s of [-1, 1]) {
    const len = (1 - t * 0.785) * (0.75 + rnd() * 0.4)
    branch += use('sprig', 258, y, (43 + rnd() * 28) * s, len * 1.35, len * 1.1)
    branch += use('sprig', 258, y, rnd() * s * 32, len * 0.89)
  }
}
branch += use('sprig', 256, 158, 0, 0.8)
const bough = await sharp(
  canvas(
    512,
    512,
    img('leaf', twig, 104, 204) + '<g id="sprig"><use href="#leaf" x="-52" y="-204"/></g>',
    branch,
  ),
)
  .png()
  .toBuffer()
await sharp(bough)
  .webp({ quality: 90 })
  .toFile(out + 'fir.webp')
let tree = '<path fill="#433630" d="M245 1024 L255 46 263 1024"/>'
for (let i = 0; i < 44; i++) {
  const t = i / 44,
    y = 817 - t * 732
  for (const s of [-1, 1]) {
    const len = (1 - 0.81 * t) * (0.27 + rnd() * 0.21)
    tree += use('b', 257, y, s * (125 - 56 * t + rnd() * 23), len * 0.74, len)
    tree += use('b', 257, y, s * (158 - rnd() * 71), len * 0.48, len * 0.56)
  }
}
tree += use('b', 256, 146, 0, 0.17, 0.285)
const pine = canvas(
  512,
  1024,
  img('br', bough, 512, 512) + '<g id="b"><use href="#br" x="-256" y="-512"/></g>',
  tree,
)
await sharp(pine)
  .webp({ quality: 85 })
  .toFile(out + 'pine.webp')
let meadow = ''
for (let i = 0; i < 246; i++) {
  const fine = i % 9 === 1
  const x = 126 + (rnd() - 0.5) * 140,
    h = fine ? 148 + rnd() * 101 : 38 + rnd() ** 2 * 157
  const dx = (x - 127) * 0.7 + (rnd() - 0.5) * 67,
    w = (1 + rnd() * 3) * (fine ? 0.48 : 1)
  const l = 0.76 + rnd() * 0.54,
    c = fine
      ? '#c19859'
      : 'rgb(' + Math.round(147 * l) + ',' + Math.round(139 * l) + ',' + Math.round(69 * l) + ')'
  meadow +=
    '<path d="M' +
    x +
    ' 256 q' +
    dx * 0.28 +
    ' ' +
    -h * 0.83 +
    ' ' +
    dx +
    ' ' +
    -h +
    ' q' +
    (-dx * 0.73 + w) +
    ' ' +
    h * 0.32 +
    ' ' +
    (-dx + w) +
    ' ' +
    h +
    '" fill="' +
    c +
    '"/>'
  if (fine)
    for (let k = 0; k < 8; k++)
      meadow +=
        '<ellipse cx="' +
        (x + dx - k * dx * 0.022 + rnd() * 5) +
        '" cy="' +
        (256 - h + k * 2.7) +
        '" rx="1.7" ry="3" fill="#d8bb78"/>'
}
meadow += '<rect fill="url(#shadow)" width="256" height="256" mask="url(#roots)"/>'
const grass = canvas(
  256,
  256,
  '<linearGradient id="shadow" x1="0" x2="0" y1="0" y2="1"><stop offset=".24" stop-color="#211c0c" stop-opacity="0"/><stop offset="1" stop-color="#211c0c" stop-opacity=".85"/></linearGradient><mask id="roots"><g>' +
    meadow.split('<rect')[0] +
    '</g></mask>',
  meadow,
)
await sharp(grass)
  .webp({ quality: 90 })
  .toFile(out + 'grass.webp')
await sharp(out + 'pine.webp')
  .resize(256)
  .png()
  .toFile('.work/pine.png')
