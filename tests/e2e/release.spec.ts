import { test, expect, type Page } from '@playwright/test'
import { writeFile } from 'node:fs/promises'

const release = 'http://127.0.0.1:4173/'
const capture = process.env.CAPTURE === '1'
test.use({ viewport: { width: 1600, height: 900 }, trace: 'off' })

async function open(page: Page, suffix = '') {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error' || /GPUValidationError/.test(msg.text())) errors.push(msg.text())
  })
  page.on('requestfailed', (req) => errors.push(req.url()))
  await page.goto(release + suffix)
  await expect(page.locator('#hud')).toBeVisible({ timeout: 26000 })
  const startup = await page.evaluate(async () => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const elapsed = performance.now()
    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
    return {
      msToHud: Math.round(elapsed),
      fetchedBytes: resources.reduce((n, r) => n + r.encodedBodySize, 0),
      requests: resources.length,
      external: resources
        .filter((r) => r.name.startsWith('http') && !r.name.startsWith(location.origin + '/'))
        .map((r) => r.name),
    }
  })
  expect(startup.external).toEqual([])
  await page.waitForTimeout(1000)
  return { startup, errors }
}
async function frames(page: Page, ms: number) {
  return page.evaluate(async (duration) => {
    const deltas: number[] = []
    const next = () => new Promise<number>((resolve) => requestAnimationFrame(resolve))
    const start = await next()
    let last = start
    while (last - start < duration) {
      const now = await next()
      deltas.push(now - last)
      last = now
    }
    deltas.sort((a, b) => a - b)
    const rounded = (n: number) => Math.round(n * 10) / 10
    return {
      duration: rounded(last - start),
      frames: deltas.length,
      fps: rounded((1000 * deltas.length) / (last - start)),
      p95ms: rounded(deltas[Math.ceil(0.95 * deltas.length) - 1]),
      maxMs: rounded(deltas.at(-1)!),
    }
  }, ms)
}
async function save(page: Page, name: string) {
  if (capture) await page.screenshot({ path: 'docs/screenshots/' + name + '.jpg', quality: 94 })
}
test('Сборка WebGL 2 работает без внешних запросов и режима разработчика', async ({ page, browser }) => {
  const { startup, errors } = await open(page)
  const renderer = await page.evaluate(() => {
    const canvas = document.querySelector('canvas')!
    const gl = canvas.getContext('webgl2')!
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      width: canvas.width,
      height: canvas.height,
      gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unavailable',
    }
  })
  expect(renderer.width).toBe(1600)
  await save(page, '01-road')
  const idle = await frames(page, capture ? 8000 : 1000)
  await page.keyboard.down('w')
  await expect(page.locator('#prompt')).toBeVisible()
  await page.keyboard.up('w')
  await page.keyboard.press('e')
  await expect(page.locator('#speed')).toBeVisible()
  await page.keyboard.down('w')
  await expect.poll(async () => Number(await page.locator('#kmh').textContent())).toBeGreaterThanOrEqual(34)
  await page.keyboard.up('w')
  await save(page, '02-drive')
  await page.keyboard.press('v')
  await page.waitForTimeout(256)
  await save(page, '03-cockpit')
  await page.keyboard.press('v')
  const coasting = await frames(page, capture ? 3000 : 1000)
  await page.keyboard.down('Space')
  await expect(page.locator('#kmh')).toHaveText('0')
  await page.keyboard.up('Space')
  await page.keyboard.press('e')
  await expect(page.locator('#vitals')).toBeVisible()
  await page.keyboard.down('w')
  await page.waitForTimeout(550)
  await page.keyboard.up('w')
  expect(errors).toEqual([])
  const metrics = { browser: browser.version(), renderer, startup, idle, coasting }
  console.log(JSON.stringify(metrics))
  if (capture) await writeFile('docs/webgl.json', JSON.stringify(metrics, null, 2) + '\n')
})

test('Дополнительный режим WebGPU или переход на WebGL 2', async ({ page, browser }) => {
  const { startup, errors } = await open(page, '?gpu=1')
  const adapter = await page.evaluate(async () => {
    const gpu = (
      navigator as Navigator & {
        gpu?: {
          requestAdapter: () => Promise<{
            info?: {
              vendor?: string
              architecture?: string
              description?: string
              isFallbackAdapter?: boolean
            }
          } | null>
        }
      }
    ).gpu
    const info = (await gpu?.requestAdapter())?.info
    return {
      webGPU: !!document.querySelector('canvas')!.getContext('webgpu'),
      vendor: info?.vendor,
      architecture: info?.architecture,
      description: info?.description,
      fallback: info?.isFallbackAdapter,
    }
  })
  const idle = await frames(page, capture ? 4000 : 1650)
  expect(errors).toEqual([])
  const metrics = { browser: browser.version(), adapter, startup, idle }
  console.log(JSON.stringify(metrics))
  if (capture) await writeFile('docs/webgpu.json', JSON.stringify(metrics, null, 2) + '\n')
})
