import sharp from 'sharp'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { RGBE_ReadHeader, RGBE_ReadPixels } from '@babylonjs/core/Misc/HighDynamicRange/hdr.js'

const out = 'public/assets/'
const hdr = readFileSync('.work/sky.hdr')
const info = RGBE_ReadHeader(hdr),
  rgb = RGBE_ReadPixels(hdr, info)
const channels = Array.from(rgb.slice(0, rgb.length / 2).filter((_, i) => i % 96 === 0)).sort((a, b) => a - b)
console.log(
  info,
  channels[channels.length >> 1],
  channels.at(-1),
  channels[Math.floor(channels.length * 0.9)],
)
const exposure = 0.62 / channels[channels.length >> 1]
const pixels = Buffer.from(rgb.map((value) => 255 * (1 - Math.exp(-value * exposure)) ** 0.45))
await sharp(pixels, { raw: { width: info.width, height: info.height, channels: 3 } })
  .jpeg({ quality: 91 })
  .toFile(out + 'sky.jpg')
await sharp(out + 'sky.jpg')
  .resize(900)
  .toFile('.work/pano.jpg')
const basis =
  'node_modules/@gpu-tex-enc/basis/bin/' +
  process.platform +
  '-' +
  process.arch +
  '/basisu' +
  (process.platform === 'win32' ? '.exe' : '')
for (const name of ['road', 'soil', 'wall', 'plank', 'rust', 'bark_diff']) {
  execFileSync(basis, [
    '-ktx2',
    '-q',
    '195',
    '-mipmap',
    '-file',
    '.work/' + name + '.jpg',
    '-output_file',
    out + name + '.ktx2',
  ])
  if (name !== 'bark_diff')
    await sharp('.work/' + name + '-n.jpg')
      .resize(name === 'road' ? 1024 : 512)
      .webp({ quality: 81 })
      .toFile(out + name + '-n.webp')
}
