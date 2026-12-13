import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { Batch, type Point } from './geometry'
import type { Assets } from '../core/assets'
import { random } from '../core/math'

export function sign(
  assets: Assets,
  center: Point,
  width: number,
  height: number,
  text: string,
  bg: string,
  ink: string,
  round = false,
) {
  const [x, y, z] = center,
    w = 512,
    h = Math.round((w * height) / width)
  const texture = new DynamicTexture(text, { width: w, height: h }, assets.scene, true)
  const ctx = texture.getContext() as CanvasRenderingContext2D
  if (round) {
    ctx.beginPath()
    ctx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2)
    ctx.clip()
  }
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = round ? '#a82e1c' : ink
  ctx.lineWidth = round ? 42 : Math.min(w, h) * 0.03
  if (round) {
    ctx.beginPath()
    ctx.arc(w / 2, h / 2, w * 0.45, 0, Math.PI * 2)
    ctx.stroke()
  } else ctx.strokeRect(10, 8, w - 20, h - 16)
  const lines = text.split('|'),
    row = h / lines.length
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  lines.forEach((s, i) => {
    ctx.font = 'bold ' + row * (round ? 0.58 : 0.76) + 'px sans-serif'
    ctx.fillText(s, w / 2, (i + 0.54) * row, w * (round ? 0.69 : 0.85))
  })
  const rnd = random(119)
  for (let i = 0; i < 1300; i++) {
    ctx.fillStyle = rnd() > 0.25 ? '#372319' : '#efdab0'
    ctx.globalAlpha = rnd() * 0.59
    ctx.fillRect(rnd() * w, rnd() * h, rnd() ** 4 * 11 + 0.5, rnd() ** 5 * 23 + 0.7)
  }
  texture.hasAlpha = round
  texture.update()
  const mat = assets.surface('sign ' + text, 'ffffff')
  mat.albedoTexture = texture
  if (round) {
    mat.useAlphaFromAlbedoTexture = true
    mat.transparencyMode = 1
  }
  const batch = new Batch()
  batch.quad(
    [x - width / 2, y - height / 2, z],
    [x + width / 2, y - height / 2, z],
    [x + width / 2, y + height / 2, z],
    [x - width / 2, y + height / 2, z],
  )
  batch.make(text, mat)
}
