import { test, expect, type Page } from '@playwright/test'
import type { Player } from '../../src/player/controller'
import type { Rover } from '../../src/vehicle/rover'
import type { View } from '../../src/player/camera'
import type { Interactions } from '../../src/player/interactions'
import type { Graphics } from '../../src/core/graphics'
import type { Scene } from '@babylonjs/core/scene'

declare global {
  interface Window {
    game: { car: Rover; player: Player; actions: Interactions; view: View; graphics: Graphics; scene: Scene }
  }
}

const errors = new WeakMap<Page, string[]>()
test.beforeEach(({ page }) => {
  const issues: string[] = []
  errors.set(page, issues)
  page.on('pageerror', (err) => issues.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error' || /GPUValidationError/.test(msg.text())) issues.push(msg.text())
  })
})
test.afterEach(({ page }) => expect(errors.get(page)).toEqual([]))

async function boot(page: Page) {
  await page.goto('/')
  await page.waitForFunction(() => window.game?.player.grounded && window.game.car.contacts === 4)
  await expect(page.locator('#hud')).toBeVisible()
}
async function approach(page: Page) {
  await page.keyboard.down('w')
  await page.waitForFunction(() => window.game.actions.close)
  await page.keyboard.up('w')
  await expect(page.locator('#prompt')).toContainText('Сесть за руль')
}
async function park(page: Page) {
  await page.keyboard.down('Space')
  await page.waitForFunction(() => window.game.car.body.getLinearVelocity().length() < 0.24)
  await page.keyboard.up('Space')
}
async function shot(page: Page, name: string) {
  if (process.env.CAPTURE) await page.screenshot({ path: 'docs/screenshots/' + name + '.jpg', quality: 94 })
}
test('Пешком → посадка → поездка → ручник → выход → пешком', async ({ page }) => {
  await boot(page)
  await page.keyboard.press('e')
  expect(await page.evaluate(() => window.game.car.occupied)).toBe(false)
  await approach(page)
  await page.keyboard.press('e')
  await expect(page.locator('#speed')).toBeVisible()
  expect(await page.evaluate(() => window.game.player.controller === undefined)).toBe(true)
  await page.keyboard.press('f')
  await expect(page.locator('#lights')).toHaveClass('on')
  await page.keyboard.down('w')
  await page.waitForFunction(() => window.game.car.position.z > 11)
  await page.keyboard.up('w')
  const driving = await page.evaluate(() => {
    const { car } = window.game
    return {
      speed: car.speed,
      contacts: car.contacts,
      fuel: car.fuel,
      roll: car.node.getChildTransformNodes().find((n) => n.name === 'tire')?.rotation.x,
    }
  })
  expect(driving.speed).toBeGreaterThan(7)
  expect(driving.contacts).toBe(4)
  expect(driving.fuel).toBeLessThan(38)
  expect(Math.abs(driving.roll!)).toBeGreaterThan(0.01)
  await page.keyboard.press('e')
  await expect(page.locator('#message')).toHaveText('Сначала остановитесь')
  await page.keyboard.press('v')
  expect(await page.evaluate(() => window.game.view.cabin)).toBe(true)
  await park(page)
  await page.keyboard.press('e')
  await expect(page.locator('#speed')).toBeHidden()
  const z = await page.evaluate(() => window.game.player.feet.z)
  expect(z).toBeGreaterThan(14)
  await page.keyboard.down('w')
  await page.waitForFunction((start) => window.game.player.feet.z > start + 1.25, z)
  await page.keyboard.up('w')
  expect(await page.evaluate(() => window.game.player.feet.y)).toBeLessThan(0.16)
  await page.keyboard.press('v')
  await expect.poll(() => page.evaluate(() => window.game.player.model.isEnabled())).toBe(true)
  await shot(page, '04-after')
})

test('Задний ход, остановка и правый поворот', async ({ page }) => {
  await boot(page)
  await approach(page)
  await page.keyboard.press('e')
  await page.keyboard.down('s')
  await page.waitForFunction(() => window.game.car.position.z < -2)
  await page.keyboard.up('s')
  await expect(page.locator('#gear')).toHaveText('R')
  await park(page)
  await page.keyboard.down('w')
  await page.keyboard.down('d')
  await page.waitForFunction(() => window.game.car.yaw > 0.26)
  await page.keyboard.up('d')
  await page.keyboard.up('w')
  expect(await page.evaluate(() => window.game.car.position.x)).toBeGreaterThan(0.5)
  await park(page)
})

test('Стена задерживает капсулу, открытый вход пропускает', async ({ page }) => {
  await boot(page)
  // Place the player on the porch for a repeatable, isolated collision test.
  await page.evaluate(() => {
    const { player } = window.game
    player.yaw = 0
    player.controller!.setPosition(player.feet.clone().set(10, 0.949, 10))
  })
  await page.keyboard.down('w')
  await page.waitForFunction(() => window.game.player.feet.z > 11.45)
  await page.waitForTimeout(460)
  expect(await page.evaluate(() => window.game.player.feet.z)).toBeLessThan(11.9)
  await page.keyboard.up('w')
  await page.evaluate(() => {
    const { player } = window.game
    player.controller!.setPosition(player.feet.clone().set(13, 0.949, 10))
  })
  await page.keyboard.down('w')
  await page.waitForFunction(() => window.game.player.feet.z > 14)
  await page.keyboard.up('w')
  expect(await page.evaluate(() => window.game.player.feet.y)).toBeLessThan(0.2)
})

test('Приседание, прыжок, бег, пауза, настройки и обзор мышью', async ({ page }) => {
  await boot(page)
  await page.keyboard.down('c')
  await page.waitForFunction(() => window.game.player.eye < 1.17)
  await page.keyboard.up('c')
  await page.waitForFunction(() => !window.game.player.crouch)
  await page.keyboard.press('Space')
  await page.waitForFunction(() => window.game.player.feet.y > 0.53)
  await page.waitForFunction(() => window.game.player.grounded)
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  await page.waitForFunction(() => window.game.player.stamina < 96)
  await page.keyboard.press('Escape')
  await page.keyboard.up('w')
  await page.keyboard.up('Shift')
  await expect(page.locator('#menu')).toBeVisible()
  const z = await page.evaluate(() => window.game.player.feet.z)
  await page.getByText('ULTRA', { exact: true }).click()
  expect(await page.evaluate(() => window.game.graphics.quality)).toBe('ULTRA')
  await page.getByText('LOW', { exact: true }).click()
  await page.locator('#monitor').click()
  expect(await page.evaluate(() => window.game.player.feet.z)).toBe(z)
  await page.locator('#resume').click()
  await expect(page.locator('#perf')).toContainText('LOW')
  const yaw = await page.evaluate(() => window.game.player.yaw)
  await page.mouse.move(660, 310)
  await page.mouse.down()
  await page.mouse.move(760, 310, { steps: 10 })
  await page.mouse.up()
  await expect.poll(() => page.evaluate(() => window.game.player.yaw)).not.toBe(yaw)
})

test('Багажник и дозаправка сохраняют количество канистр', async ({ page }) => {
  await boot(page)
  await page.evaluate(() => {
    window.game.player.yaw = 0.537
  })
  await page.keyboard.down('w')
  await page.waitForFunction(() => window.game.actions.trunk)
  await page.keyboard.up('w')
  await page.keyboard.press('Tab')
  await expect(page.locator('#contents')).toContainText('В багажнике')
  await page.locator('#take').click()
  await expect(page.locator('#count')).toHaveText('2')
  await page.locator('#put').click()
  await page.locator('#refuel').click()
  await expect(page.locator('#count')).toHaveText('0')
  expect(await page.evaluate(() => window.game.car.fuel)).toBe(48)
  expect(await page.evaluate(() => window.game.actions.stash)).toBe(2)
  await page.keyboard.press('Tab')
  await expect(page.locator('#overlay')).toBeHidden()
})

test('Сенсорный экран и адаптер Telegram в эмуляции', async ({ browser }) => {
  const mobile = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 1,
  })
  const page = await mobile.newPage()
  const issues: string[] = []
  page.on('pageerror', (e) => issues.push(e.message))
  await page.route('https://telegram.org/js/telegram-web-app.js*', (r) =>
    r.fulfill({
      contentType: 'application/javascript',
      body: `
    window.Telegram={WebApp:{
      ready(){document.body.dataset.ready='true'}, expand(){}, isVersionAtLeast(){return true},
      requestFullscreen(){document.body.dataset.full='true'},lockOrientation(){},disableVerticalSwipes(){}
    }}
  `,
    }),
  )
  await page.goto('http://127.0.0.1:5173/#tgWebAppVersion=8.0')
  await page.waitForFunction(() => window.game?.player.grounded)
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'true')
  await page.locator('#full').tap()
  await expect(page.locator('body')).toHaveAttribute('data-full', 'true')
  await expect(page.locator('#stick')).toBeVisible()
  await shot(page, '05-touch')
  const cdp = await mobile.newCDPSession(page)
  async function press(selector: string, offset = 0) {
    const box = (await page.locator(selector).boundingBox())!
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 + offset }],
    })
  }
  async function lift() {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  await press('#stick', -39)
  await page.waitForFunction(() => window.game.actions.close)
  await lift()
  await page.locator('#use').tap()
  await expect(page.locator('#speed')).toBeVisible()
  await press('[data-hold="KeyW"]')
  await page.waitForFunction(() => window.game.car.speed > 3)
  await lift()
  await press('.drive [data-hold="Space"]')
  await page.waitForFunction(() => window.game.car.speed < 0.2)
  await lift()
  await page.locator('#use').tap()
  await expect(page.locator('#stick')).toBeVisible()
  const initial = await page.evaluate(() => window.game.player.yaw)
  await press('#world')
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 509, y: 182 }] })
  await lift()
  expect(await page.evaluate(() => window.game.player.yaw)).toBeGreaterThan(initial + 0.14)
  expect(issues).toEqual([])
  await mobile.close()
})

test('Двенадцать посадок и выходов сохраняют число тел и узлов сцены', async ({ page }) => {
  await boot(page)
  await approach(page)
  const count = () =>
    page.evaluate(() => {
      const { scene, car } = window.game
      return {
        bodies: car.physics.engine.getBodies().length,
        capsules: scene.transformNodes.filter((node) => node.name === 'CCTransformNode').length,
        colliders: scene.transformNodes.filter((node) => node.name === 'collider').length,
        nodes: scene.transformNodes.length,
        meshes: scene.meshes.length,
      }
    })
  // Establish the same camera and forest cell for both samples.
  const cycle = async () => {
    await page.keyboard.press('e')
    await page.waitForFunction(
      () => window.game.car.occupied && window.game.player.model.parent === window.game.car.node,
    )
    await page.keyboard.press('e')
    await page.waitForFunction(() => !window.game.car.occupied && window.game.player.grounded)
  }
  await cycle()
  const before = await count()
  for (let i = 0; i < 12; i++) await cycle()
  const after = await count()
  console.log('12 cycles', JSON.stringify({ before, after }))
  expect(after.capsules).toBe(1)
  expect(after).toEqual(before)
})

test('Кузов сталкивается с неподвижной стеной Havok', async ({ page }) => {
  await boot(page)
  await approach(page)
  await page.keyboard.press('e')
  await page.evaluate(() => window.game.car.physics.block([0, 2, 10], [14, 4, 0.65]))
  await page.keyboard.down('w')
  await page.waitForFunction(() => window.game.car.position.z > 6)
  await page.waitForTimeout(1000)
  const state = await page.evaluate(() => ({ z: window.game.car.position.z, speed: window.game.car.speed }))
  await page.keyboard.up('w')
  expect(state.z).toBeLessThan(8)
  expect(state.speed).toBeLessThan(1)
})

test('Проезд за пределы квартала, подгрузка и торможение на грунте', async ({ page }) => {
  await boot(page)
  await approach(page)
  await page.keyboard.press('e')
  await page.keyboard.down('w')
  await page.waitForFunction(() => window.game.car.position.z > 64, undefined, { timeout: 13000 })
  await page.keyboard.up('w')
  await park(page)
  const status = await page.evaluate(() => {
    const { car, scene } = window.game
    const verge = scene.meshes.find((m) => m.name === 'verge 2')
    return { z: car.position.z, contacts: car.contacts, up: car.node.up.y, verge: verge?.isEnabled() }
  })
  expect(status.z).toBeGreaterThan(64)
  expect(status.contacts).toBeGreaterThanOrEqual(3)
  expect(status.up).toBeGreaterThan(0.8)
  expect(status.verge).toBe(true)
})
