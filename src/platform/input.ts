import type { View } from '../player/camera'
import type { Sound } from './audio'
import { fullscreen } from './telegram'

const handled = new Set([
  'KeyW',
  'KeyS',
  'KeyA',
  'KeyD',
  'KeyE',
  'KeyF',
  'KeyV',
  'KeyC',
  'ShiftLeft',
  'ShiftRight',
  'Space',
  'Tab',
  'Escape',
  'ControlLeft',
])
export class Input {
  private keys = new Set<string>()
  private dx = 0
  private dz = 0
  private stop = new AbortController()
  private drag?: number
  private stick = document.getElementById('stick')!
  get side() {
    return this.dx || +this.keys.has('KeyD') - +this.keys.has('KeyA')
  }
  get ahead() {
    return this.dz || +this.keys.has('KeyW') - +this.keys.has('KeyS')
  }
  get run() {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')
  }
  get duck() {
    return this.keys.has('KeyC') || this.keys.has('ControlLeft')
  }
  get brake() {
    return this.keys.has('Space')
  }
  clear() {
    this.keys.clear()
    this.drag = undefined
    this.dx = this.dz = 0
    this.stick.querySelector('i')!.style.transform = ''
  }
  constructor(
    canvas: HTMLCanvasElement,
    view: View,
    audio: Sound,
    tap: (key: string) => void,
    isPaused: () => boolean,
  ) {
    const opts = { signal: this.stop.signal }
    const unlock = () => audio.unlock()
    window.addEventListener('pointerdown', unlock, opts)
    window.addEventListener(
      'keydown',
      (e) => {
        if (!handled.has(e.code) || e.metaKey || e.altKey || e.isComposing) return
        e.preventDefault()
        if (e.repeat) return
        unlock()
        if (!isPaused()) this.keys.add(e.code)
        tap(e.code)
      },
      opts,
    )
    window.addEventListener('keyup', (e) => this.keys.delete(e.code), opts)
    window.addEventListener('blur', () => this.clear(), opts)
    let previousX = 0,
      previousY = 0
    let locked = false
    document.addEventListener(
      'pointerlockchange',
      () => {
        if (locked && !document.pointerLockElement && !isPaused()) tap('Escape')
        locked = document.pointerLockElement === canvas
      },
      opts,
    )
    canvas.addEventListener(
      'pointerdown',
      (e) => {
        if (isPaused() || this.drag !== undefined) return
        canvas.setPointerCapture(e.pointerId)
        this.drag = e.pointerId
        previousX = e.clientX
        previousY = e.clientY
        if (e.pointerType === 'mouse' && !document.pointerLockElement)
          void canvas.requestPointerLock?.()?.catch(() => {
            /* drag remains available */
          })
      },
      opts,
    )
    canvas.addEventListener(
      'lostpointercapture',
      () => {
        this.drag = undefined
      },
      opts,
    )
    document.addEventListener(
      'mousemove',
      (e) => {
        if (locked && !isPaused()) view.look(e.movementX, e.movementY)
      },
      opts,
    )
    canvas.addEventListener(
      'pointermove',
      (e) => {
        if (this.drag === e.pointerId && !locked && !isPaused()) {
          const gain = e.pointerType === 'touch' ? 1.91 : 1
          view.look((e.clientX - previousX) * gain, (e.clientY - previousY) * gain)
          previousX = e.clientX
          previousY = e.clientY
        }
      },
      opts,
    )
    for (const button of document.querySelectorAll<HTMLButtonElement>('[data-tap]')) {
      button.addEventListener('click', () => tap(button.dataset.tap!), opts)
    }
    for (const button of document.querySelectorAll<HTMLButtonElement>('[data-hold]')) {
      const code = button.dataset.hold!
      button.addEventListener(
        'pointerdown',
        (e) => {
          button.setPointerCapture(e.pointerId)
          this.keys.add(code)
          tap(code)
        },
        opts,
      )
      button.addEventListener('lostpointercapture', () => this.keys.delete(code), opts)
    }
    let pointer = -1
    const stick = (e: PointerEvent) => {
      if (pointer !== e.pointerId) return
      const rect = this.stick.getBoundingClientRect()
      const x = e.clientX - rect.x - rect.width * 0.5,
        y = e.clientY - rect.y - rect.height * 0.5
      const l = Math.max(37, Math.hypot(x, y))
      this.dx = x / l
      this.dz = -y / l
      this.stick.querySelector('i')!.style.transform =
        'translate(' + this.dx * 34 + 'px,' + -this.dz * 34 + 'px)'
    }
    this.stick.addEventListener(
      'pointerdown',
      (e) => {
        pointer = e.pointerId
        this.stick.setPointerCapture(pointer)
        stick(e)
      },
      opts,
    )
    this.stick.addEventListener('pointermove', stick, opts)
    this.stick.addEventListener(
      'lostpointercapture',
      () => {
        this.dx = this.dz = 0
        pointer = -1
        this.stick.querySelector('i')!.style.transform = ''
      },
      opts,
    )
    document
      .getElementById('full')!
      .addEventListener('click', () => void fullscreen().catch(() => tap('rotate')), opts)
  }
  dispose() {
    this.stop.abort()
  }
}
