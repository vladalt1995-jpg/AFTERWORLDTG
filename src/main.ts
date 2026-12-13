import { Scene } from '@babylonjs/core/scene'
import { Hud } from './ui/hud'
import { Sound } from './platform/audio'
import { telegram } from './platform/telegram'
import { Assets } from './core/assets'
import { makeEngine, Graphics, profiles } from './core/graphics'
import { physics } from './physics/world'
import { terrain } from './world/terrain'
import { district } from './world/district'
import { roadside } from './world/roadside'
import { Forest } from './world/forest'
import { Rover } from './vehicle/rover'
import { Player } from './player/controller'
import { View } from './player/camera'
import { Interactions } from './player/interactions'

const canvas = document.querySelector('canvas')!
const progress = document.getElementById('progress')!
async function start() {
  const engine = await makeEngine(canvas)
  const scene = new Scene(engine)
  const assets = new Assets(scene)
  const graphics = new Graphics(assets, matchMedia('(pointer:coarse)').matches ? 'LOW' : 'HIGH')
  progress.textContent = 'Загрузка внедорожника…'
  const [world, model, traveler, wreck] = await Promise.all([
    physics(scene),
    assets.model('rover'),
    assets.model('traveler'),
    assets.model('salvage'),
  ])
  const car = new Rover(world, model, graphics.cast)
  const player = new Player(world, traveler)
  for (const mesh of traveler.getChildMeshes()) graphics.cast(mesh)
  const view = new View(world, player, car)
  const actions = new Interactions(player, car, view)
  progress.textContent = 'Сборка местности…'
  terrain(assets, world)
  district(assets, world, graphics.cast)
  roadside(assets, world, car, wreck, graphics.cast)
  const forest = new Forest(assets, world, graphics.cast)
  const focus = () => (car.occupied ? car.position : player.feet)
  forest.update(focus(), profiles[graphics.quality].range)
  graphics.track(focus())
  view.update(0)
  progress.textContent = 'Прогрев материалов…'
  await scene.whenReadyAsync()
  const detach = telegram()
  const hud = new Hud(actions, new Sound(), graphics, (quality) => {
    graphics.select(quality)
    forest.update(focus(), profiles[quality].range, true)
  })
  const input = hud.input
  scene.onBeforePhysicsObservable.add(() => {
    player.step(input.side, input.ahead, input.run, input.duck)
    car.step(input.ahead, input.side, input.brake)
  })
  scene.onBeforeRenderObservable.add(() => {
    if (car.occupied) player.seated(car, view.cabin)
    else player.animate()
    view.update(Math.min(0.08, engine.getDeltaTime() * 0.001))
    graphics.track(focus())
    forest.update(focus(), profiles[graphics.quality].range)
  })
  if (import.meta.env.DEV)
    Object.assign(window, { game: { scene, car, player, view, actions, engine, graphics, world, hud } })
  engine.runRenderLoop(() => {
    if (hud.paused) return
    scene.render()
    hud.update(engine.getDeltaTime())
  })
  const hidden = () => {
    if (document.hidden && !hud.paused) hud.open('menu')
  }
  document.addEventListener('visibilitychange', hidden)
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return
    engine.stopRenderLoop()
    document.removeEventListener('visibilitychange', hidden)
    detach?.()
    hud.dispose()
    player.board()
    scene.dispose()
    engine.dispose()
  })
  document.getElementById('loading')!.hidden = true
  document.getElementById('hud')!.hidden = false
  window.onresize = () => engine.resize()
}
start().catch((e) => {
  console.error(e)
  progress.textContent = String(e)
})
