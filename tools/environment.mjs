import { chromium } from '@playwright/test'
import { writeFile } from 'node:fs/promises'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  page.on('pageerror', console.error)
  page.on('console', (message) => console.log(message.text().slice(0, 200)))
  await page.goto('http://127.0.0.1:5173/tools/bake.html')
  await page.waitForFunction(() => window.bake !== undefined)
  const bytes = await page.evaluate(() => window.bake())
  if (bytes[0] !== 134 || bytes.length < 2000) throw new Error('Bad ENV header')
  await writeFile('public/assets/evening.env', Buffer.from(bytes))
  console.log(bytes.length)
} finally {
  await browser.close()
}
