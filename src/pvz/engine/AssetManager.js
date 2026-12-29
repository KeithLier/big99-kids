import { PVZ_IMAGES, getPvzAssetUrl } from '../config/assets.js'

export class AssetManager {
  constructor() {
    this.images = new Map()
    this.loaded = false
    this.loadingPromise = null
  }

  loadAll(onProgress = null) {
    if (this.loaded) {
      if (onProgress) onProgress(100)
      return Promise.resolve(this.images)
    }
    if (this.loadingPromise) return this.loadingPromise

    const entries = Object.entries(PVZ_IMAGES)
    let done = 0
    const total = entries.length

    this.loadingPromise = Promise.all(
      entries.map(
        ([key, relPath]) =>
          new Promise(resolve => {
            const img = new Image()
            img.decoding = 'async'
            img.onload = () => {
              this.images.set(key, img)
              done++
              if (onProgress) onProgress(Math.round((done / total) * 100))
              resolve()
            }
            img.onerror = () => {
              done++
              if (onProgress) onProgress(Math.round((done / total) * 100))
              resolve()
            }
            img.src = getPvzAssetUrl(relPath)
          })
      )
    ).then(() => {
      this.loaded = true
      return this.images
    })

    return this.loadingPromise
  }

  get(key) {
    return this.images.get(key) || null
  }
}

export const sharedPvzAssets = new AssetManager()
