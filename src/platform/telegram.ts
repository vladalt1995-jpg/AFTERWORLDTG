interface WebApp {
  ready(): void
  expand(): void
  isVersionAtLeast(v: string): boolean
  disableVerticalSwipes(): void
  requestFullscreen(): void
  lockOrientation(): void
  isOrientationLocked: boolean
  isFullscreen: boolean
}
declare global {
  interface Window {
    Telegram?: { WebApp: WebApp }
  }
}
const app = () => window.Telegram?.WebApp
const landscape = matchMedia('(orientation: landscape)')
function keepLandscape() {
  const tg = app()
  if (landscape.matches && tg?.isVersionAtLeast('8.0') && !tg.isOrientationLocked) tg.lockOrientation()
}

export function telegram() {
  const sdk = document.getElementById('telegram-sdk')
  function ready() {
    const tg = app()
    if (!tg) return
    tg.ready()
    tg.expand()
    if (tg.isVersionAtLeast('7.7')) tg.disableVerticalSwipes()
    keepLandscape()
    landscape.addEventListener('change', keepLandscape)
  }
  if (app()) ready()
  else sdk?.addEventListener('load', ready, { once: true })
  return () => {
    sdk?.removeEventListener('load', ready)
    landscape.removeEventListener('change', keepLandscape)
  }
}
export async function fullscreen() {
  const tg = app()
  if (tg?.isVersionAtLeast('8.0')) {
    if (!tg.isFullscreen) tg.requestFullscreen()
    keepLandscape()
    return
  }
  if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.()
  const orientation = screen.orientation as ScreenOrientation & { lock?: (value: string) => Promise<void> }
  await orientation?.lock?.('landscape')
}
