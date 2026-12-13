import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { ImportMeshAsync } from '@babylonjs/core/Loading/sceneLoader'
import '@babylonjs/loaders/glTF/glTFFileLoader'
import '@babylonjs/loaders/glTF/2.0/glTFLoader'
import { KhronosTextureContainer2 } from '@babylonjs/core/Misc/khronosTextureContainer2'
import * as decoder from '@babylonjs/ktx2decoder'
import transcoderJS from '@babylonjs/ktx2decoder/wasm/msc_basis_transcoder.js?url'
import transcoderWasm from '@babylonjs/ktx2decoder/wasm/msc_basis_transcoder.wasm?url'
import type { Scene } from '@babylonjs/core/scene'

export const url = (file: string) => import.meta.env.BASE_URL + 'assets/' + file
export const color = (hex: string) => Color3.FromHexString('#' + hex).toLinearSpace()

export class Assets {
  private maps = new Map<string, Texture>()
  constructor(readonly scene: Scene) {
    decoder.MSCTranscoder.JSModuleURL = new URL(transcoderJS, location.href).href
    decoder.MSCTranscoder.WasmModuleURL = new URL(transcoderWasm, location.href).href
    new KhronosTextureContainer2(scene.getEngine(), {
      numWorkers: 0,
      binariesAndModulesContainer: { jsDecoderModule: decoder },
    })
  }

  texture(file: string) {
    const cached = this.maps.get(file)
    if (cached) return cached
    const map = new Texture(
      url(file),
      this.scene,
      false,
      !file.endsWith('.ktx2'),
      Texture.TRILINEAR_SAMPLINGMODE,
      null,
      (msg, err) => console.error(file, msg, err),
    )
    map.anisotropicFilteringLevel = 8
    this.maps.set(file, map)
    return map
  }

  surface(name: string, tint: string, pattern?: string, roughness = 0.87, metal = 0) {
    const material = new PBRMaterial(name, this.scene)
    material.albedoColor = color(tint)
    material.metallic = metal
    material.roughness = roughness
    if (pattern) {
      material.albedoTexture = this.texture(pattern + '.ktx2')
      if (pattern !== 'bark_diff') material.bumpTexture = this.texture(pattern + '-n.webp')
    }
    material.backFaceCulling = false
    material.twoSidedLighting = true
    return material
  }

  async model(file: string) {
    const result = await ImportMeshAsync(url(file + '.glb'), this.scene)
    const root = result.meshes[0]
    root.name = file
    for (const mesh of result.meshes) {
      mesh.isPickable = false
      mesh.receiveShadows = true
      const mat = mesh.material
      if (!(mat instanceof PBRMaterial)) continue
      switch (mat.name) {
        case 'paint':
          mat.albedoTexture = this.texture('rust.ktx2')
          mat.bumpTexture = this.texture('rust-n.webp')
          mat.metallic = 0.23
          mat.roughness = 0.51
          break
        case 'glass':
          mat.transparencyMode = 2
          mat.alpha = 0.225
          mat.roughness = 0.15
          mat.metallic = 0.33
          mat.backFaceCulling = false
          mat.twoSidedLighting = true
          break
        case 'metal':
          mat.metallic = 0.54
          mat.roughness = 0.56
          break
        case 'reflect':
          mat.metallic = 1
          mat.roughness = 0.14
          break
        case 'cloth':
          mat.roughness = 0.95
          mat.bumpTexture = this.texture('plank-n.webp')
          break
        case 'dial':
          mat.emissiveColor.set(0.72, 0.33, 0.06)
          break
        case 'rear':
          mat.emissiveColor.set(0.19, 0.035, 0.005)
          break
        case 'rubber':
          mat.bumpTexture = this.texture('road-n.webp')
          break
      }
    }
    return root
  }
}
