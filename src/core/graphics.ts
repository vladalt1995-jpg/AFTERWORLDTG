import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine'
import { Engine } from '@babylonjs/core/Engines/engine'
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent'
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator'
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight'
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight'
import { CubeTexture } from '@babylonjs/core/Materials/Textures/cubeTexture'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Scene } from '@babylonjs/core/scene'
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder'
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh'
import { url, type Assets } from './assets'

export const profiles = {
  LOW: { shadow: 1024, range: 24, scale: 1.35, fog: 0.0128 },
  HIGH: { shadow: 2048, range: 42, scale: 1, fog: 0.0108 },
  ULTRA: { shadow: 4096, range: 57, scale: 0.8, fog: 0.0094 },
}
export type Quality = keyof typeof profiles

export async function makeEngine(canvas: HTMLCanvasElement): Promise<AbstractEngine> {
  if (new URLSearchParams(location.search).get('gpu') === '1') {
    try {
      const { WebGPUEngine } = await import('@babylonjs/core/Engines/webgpuEngine')
      if (await WebGPUEngine.IsSupportedAsync) {
        const gpu = new WebGPUEngine(canvas, { antialias: true })
        await gpu.initAsync()
        return gpu
      }
    } catch (error) {
      console.warn('WebGPU unavailable', error)
    }
  }
  const engine = new Engine(canvas, true, {
    stencil: true,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance',
  })
  if (engine.webGLVersion < 2) throw new Error('Для этой игры требуется WebGL 2')
  return engine
}

export class Graphics {
  readonly sun: DirectionalLight
  private shadow: ShadowGenerator
  private scene: Scene
  private casters: AbstractMesh[] = []
  quality: Quality
  constructor(assets: Assets, quality: Quality) {
    const scene = (this.scene = assets.scene)
    this.quality = quality
    scene.skipPointerMovePicking = true
    scene.clearColor = new Color4(0.65, 0.72, 0.74, 1)
    scene.fogMode = Scene.FOGMODE_EXP2
    scene.fogColor = new Color3(0.645, 0.707, 0.713)
    scene.ambientColor = new Color3(0.45, 0.49, 0.5)
    const color = scene.imageProcessingConfiguration
    color.exposure = 1.1
    color.contrast = 1.29
    color.toneMappingEnabled = true
    const sun = (this.sun = new DirectionalLight(
      'low sun',
      new Vector3(0.84, -0.51, -0.412).normalize(),
      scene,
    ))
    sun.diffuse = new Color3(1, 0.742, 0.435)
    sun.intensity = 5.21
    sun.shadowFrustumSize = 58
    sun.shadowMinZ = 2
    sun.shadowMaxZ = 152
    const hemi = new HemisphericLight('horizon', new Vector3(0.08, 0.98, 0.12), scene)
    hemi.diffuse = new Color3(0.668, 0.79, 0.91)
    hemi.groundColor = new Color3(0.44, 0.357, 0.251)
    hemi.intensity = 0.74
    scene.environmentTexture = CubeTexture.CreateFromPrefilteredData(url('evening.env'), scene)
    scene.environmentIntensity = 0.236
    const dome = CreateSphere('dome', { diameter: 620, segments: 32 }, scene)
    dome.infiniteDistance = true
    dome.isPickable = false
    dome.applyFog = false
    const sky = new StandardMaterial('evening sky', scene)
    const panorama = assets.texture('sky.jpg')
    panorama.coordinatesMode = Texture.EXPLICIT_MODE
    panorama.uOffset = -0.028
    panorama.vScale = -1
    panorama.level = 0.98
    sky.emissiveTexture = panorama
    sky.diffuseColor.set(0, 0, 0)
    sky.disableLighting = true
    sky.backFaceCulling = false
    dome.material = sky
    this.shadow = this.configure()
  }
  cast = (m: AbstractMesh) => {
    this.casters.push(m)
    this.shadow.addShadowCaster(m, false)
  }
  private configure() {
    const profile = profiles[this.quality]
    this.scene.fogDensity = profile.fog
    const engine = this.scene.getEngine()
    engine.setHardwareScalingLevel(Math.max(profile.scale, innerWidth / 2160, innerHeight / 1280))
    const shadow = new ShadowGenerator(profile.shadow, this.sun)
    shadow.usePercentageCloserFiltering = true
    shadow.filteringQuality =
      this.quality === 'ULTRA' ? ShadowGenerator.QUALITY_HIGH : ShadowGenerator.QUALITY_LOW
    shadow.bias = 0.00032
    shadow.normalBias = 0.027
    shadow.setDarkness(0.12)
    for (const mesh of this.casters) shadow.addShadowCaster(mesh, false)
    return shadow
  }
  select(next: Quality) {
    if (next === this.quality) return
    this.quality = next
    this.shadow.dispose()
    this.shadow = this.configure()
  }
  track(p: Vector3) {
    this.sun.position.copyFrom(p).subtractInPlace(this.sun.direction.scale(75))
  }
}
