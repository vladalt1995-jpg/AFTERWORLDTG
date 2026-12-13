import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Graphics, Quality } from '../core/graphics'
import { Monitor } from '../core/performance'
import type { Interactions } from '../player/interactions'
import type { Sound } from '../platform/audio'
import { Input } from '../platform/input'

const el = (id: string) => document.getElementById(id)!
const button = (id: string) => el(id) as HTMLButtonElement
const write = (id: string, value: string) => {
  const node = el(id)
  if (node.textContent !== value) node.textContent = value
}
function compass() {
  const directions = ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ']
  const scale = el('scale')
  for (let degree = -245; degree <= 245; degree += 5) {
    const tick = document.createElement('i')
    tick.style.left = degree * 4.4 + 'px'
    const bearing = (degree + 360) % 360
    if (degree % 15 === 0) {
      const label = document.createElement('span')
      tick.className = 'major'
      label.textContent = bearing % 45 === 0 ? directions[bearing / 45] : String(bearing)
      if (!bearing) label.className = 'north'
      tick.append(label)
    }
    scale.append(tick)
  }
}
export class Hud {
  paused = false
  input: Input
  monitor = new Monitor()
  private timer = 0
  private mode = ''
  private panel = ''
  private walking = 0
  constructor(
    readonly actions: Interactions,
    readonly sound: Sound,
    readonly graphics: Graphics,
    readonly quality: (value: Quality) => void,
  ) {
    compass()
    const { view } = actions
    this.input = new Input(
      el('world') as HTMLCanvasElement,
      view,
      sound,
      (key) => this.key(key),
      () => this.paused,
    )
    el('pause').onclick = () => this.key('Escape')
    el('closePanel').onclick = el('resume').onclick = () => this.open('')
    el('monitor').onclick = () => {
      el('perf').hidden = !el('perf').hidden
      el('monitor').classList.toggle('active', !el('perf').hidden)
    }
    el('sound').onclick = () => {
      sound.enabled = !sound.enabled
      el('sound').classList.toggle('active', sound.enabled)
      if (sound.enabled) sound.unlock()
      sound.pause(this.paused)
    }
    el('sound').classList.add('active')
    for (const choice of el('quality').querySelectorAll('button')) {
      choice.onclick = () => {
        const value = choice.textContent!
        this.monitor.automatic = value === 'AUTO'
        if (!this.monitor.automatic) quality(value as Quality)
        this.showQuality()
      }
    }
    const pack = () => this.pack()
    el('take').onclick = () => {
      actions.transfer(true)
      pack()
    }
    el('put').onclick = () => {
      actions.transfer(false)
      pack()
    }
    el('refuel').onclick = () => {
      actions.refuel()
      pack()
    }
  }
  showQuality() {
    const current = this.monitor.automatic ? 'AUTO' : this.graphics.quality
    for (const choice of el('quality').querySelectorAll('button'))
      choice.classList.toggle('active', choice.textContent === current)
  }
  pack() {
    const a = this.actions
    write('count', String(a.pack))
    write(
      'contents',
      a.trunk
        ? 'В багажнике × ' + a.stash + '  ·  Бак ' + a.car.fuel.toFixed(1) + ' л'
        : a.close || a.car.occupied
          ? 'Бак ' + a.car.fuel.toFixed(1) + ' / 60 л'
          : 'Чтобы открыть багажник, подойдите к задней двери машины.',
    )
    el('transfer').hidden = !a.trunk
    button('take').disabled = !a.stash
    button('put').disabled = !a.pack
    button('refuel').disabled = !a.pack || a.car.fuel > 50
    el('refuel').hidden = !a.close && !a.car.occupied
  }
  open(panel: string) {
    this.panel = panel
    this.paused = !!panel
    this.input.clear()
    this.sound.pause(this.paused)
    if (panel) {
      if (document.pointerLockElement) document.exitPointerLock()
      this.showQuality()
      if (panel === 'inventory') this.pack()
    }
    el('overlay').hidden = !panel
    el('menu').hidden = panel !== 'menu'
    el('inventory').hidden = panel !== 'inventory'
    el('hud').hidden = this.paused
  }
  key(code: string) {
    if (code === 'Escape') this.open(this.paused ? '' : 'menu')
    else if (code === 'Tab') this.open(this.panel === 'inventory' ? '' : 'inventory')
    else if (!this.paused) {
      const { car, view, player } = this.actions
      if (code === 'Space' && !car.occupied) player.jump()
      if (code === 'KeyV') view.switch()
      if (code === 'KeyF' && (car.occupied || this.actions.close)) car.toggleLights()
      if (code === 'KeyE') {
        const message = this.actions.interact()
        if (!message) this.input.clear()
        this.notify(message)
      }
      if (code === 'rotate') this.notify('Поверните устройство горизонтально')
    }
  }
  notify(text: string) {
    clearTimeout(this.timer)
    write('message', text)
    this.timer = window.setTimeout(() => write('message', ''), 2250)
  }
  update(ms: number) {
    const { car, view, player, distance, close, trunk, driven } = this.actions
    const engine = car.physics.scene.getEngine()
    const quality = this.monitor.sample(ms, this.graphics.quality)
    if (quality !== this.graphics.quality) this.quality(quality)
    if (!el('perf').hidden)
      write(
        'perf',
        this.monitor.fps +
          ' FPS  ·  ' +
          quality +
          '  ·  ' +
          engine.getRenderWidth() +
          '×' +
          engine.getRenderHeight(),
      )
    const riding = car.occupied
    const next = riding ? 'drive' : close ? 'enter' : 'walk'
    if (next !== this.mode) {
      this.mode = next
      el('hud').classList.toggle('driving', riding)
      el('vitals').hidden = el('cross').hidden = riding
      el('speed').hidden = el('headlights').hidden = !riding
      el('use').hidden = !riding && !close
      write('use', riding ? 'Выйти' : 'Сесть')
      el('mission').hidden = driven || close
    }
    el('scale').style.transform = 'translate3d(' + ((-view.heading * 180) / Math.PI) * 4.4 + 'px,0,0)'
    const prompt = el('prompt')
    prompt.hidden = (!close && !riding) || (riding && Math.abs(car.speed) > 1)
    const hint = riding ? 'Выйти' : trunk ? 'Сесть за руль　·　Tab — багажник' : 'Сесть за руль'
    if (!prompt.hidden && prompt.dataset.hint !== hint) {
      prompt.dataset.hint = hint
      prompt.innerHTML = '<kbd>E</kbd>' + hint
    }
    if (riding) {
      write('kmh', String(Math.round(Math.abs(car.speed) * 3.6)))
      write('gear', Math.abs(car.speed) < 0.25 ? 'N' : car.speed < 0 ? 'R' : 'D')
      write('liters', car.fuel.toFixed(1) + ' л')
      el('tank').style.width = (car.fuel / 60) * 100 + '%'
      el('lights').classList.toggle('on', car.lights)
    } else {
      const current = Math.round(player.stamina)
      write('stamina', String(current))
      el('bar').style.width = current + '%'
    }
    const marker = el('marker')
    marker.hidden = true
    if (!riding && !close && (!driven || distance > 8)) {
      const aim = car.position.add(new Vector3(0, 1.98, 0))
      const uv = Vector3.Project(
        aim,
        Matrix.IdentityReadOnly,
        car.physics.scene.getTransformMatrix(),
        view.camera.viewport.toGlobal(innerWidth, innerHeight),
      )
      if (
        uv.z > 0 &&
        uv.z < 1 &&
        uv.y > 113 &&
        uv.y < innerHeight - 35 &&
        uv.x > 28 &&
        uv.x < innerWidth - 28
      ) {
        marker.hidden = false
        marker.style.left = uv.x + 'px'
        marker.style.top = uv.y + 'px'
        marker.querySelector('span')!.textContent = Math.round(distance) + ' м'
      }
    }
    this.walking = player.grounded && player.controller ? player.controller.getVelocity().length() : 0
    this.sound.update(car.speed, this.input.ahead, riding && car.fuel > 0, this.walking)
  }
  dispose() {
    clearTimeout(this.timer)
    this.input.dispose()
    this.sound.dispose()
  }
}
