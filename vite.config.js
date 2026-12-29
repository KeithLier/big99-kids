import { webcrypto } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'
import { listAllRequiredPvzFiles } from './src/pvz/config/assets.js'

if (!globalThis.crypto) {
  globalThis.crypto = webcrypto
} else if (!globalThis.crypto.getRandomValues && webcrypto?.getRandomValues) {
  globalThis.crypto.getRandomValues = webcrypto.getRandomValues.bind(webcrypto)
}

const MIME_MAP = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.json': 'application/json'
}

function createPvzLocalAssetsPlugin() {
  const pvzRoot = path.resolve(fileURLToPath(new URL('./pvz', import.meta.url)))

  function serveMiddleware(req, res, next) {
    if (!req.url) return next()
    let cleanUrl = ''
    try {
      cleanUrl = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '')
    } catch {
      return next()
    }
    if (!cleanUrl) return next()
    const targetPath = path.resolve(pvzRoot, cleanUrl)
    if (!targetPath.startsWith(pvzRoot + path.sep) || !fs.existsSync(targetPath)) {
      return next()
    }
    const stat = fs.statSync(targetPath)
    if (!stat.isFile()) return next()

    const ext = path.extname(targetPath).toLowerCase()
    const mime = MIME_MAP[ext] || 'application/octet-stream'
    res.setHeader('Content-Type', mime)
    res.setHeader('Cache-Control', 'public, max-age=3600')
    res.setHeader('Accept-Ranges', 'bytes')

    const total = stat.size
    const rangeHeader = req.headers.range

    // 支持 HTML5 <audio> 分段 Range 请求，保障 Safari/Chrome 循环播放与关闭即时中断不泄漏句柄
    if (rangeHeader && /^bytes=\d*-\d*$/.test(rangeHeader)) {
      const [startStr, endStr] = rangeHeader.replace(/bytes=/, '').split('-')
      const start = startStr ? parseInt(startStr, 10) : 0
      const end = endStr ? Math.min(total - 1, parseInt(endStr, 10)) : total - 1
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
        res.statusCode = 416
        res.setHeader('Content-Range', `bytes */${total}`)
        res.end()
        return
      }
      res.statusCode = 206
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`)
      res.setHeader('Content-Length', end - start + 1)
      const stream = fs.createReadStream(targetPath, { start, end })
      res.on('close', () => stream.destroy())
      stream.on('error', () => res.destroy())
      stream.pipe(res)
      return
    }

    res.statusCode = 200
    res.setHeader('Content-Length', total)
    const stream = fs.createReadStream(targetPath)
    res.on('close', () => stream.destroy())
    stream.on('error', () => res.destroy())
    stream.pipe(res)
  }

  return {
    name: 'pvz-local-assets',
    configureServer(server) {
      server.middlewares.use('/pvz-assets', serveMiddleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use('/pvz-assets', serveMiddleware)
    },
    writeBundle(options) {
      if (!fs.existsSync(pvzRoot)) return
      const outDir = options.dir || path.resolve(fileURLToPath(new URL('./dist', import.meta.url)))
      const targetRoot = path.join(outDir, 'pvz-assets')
      for (const relPath of listAllRequiredPvzFiles()) {
        const srcPath = path.resolve(pvzRoot, relPath)
        if (!fs.existsSync(srcPath)) continue
        const destPath = path.resolve(targetRoot, relPath)
        fs.mkdirSync(path.dirname(destPath), { recursive: true })
        fs.copyFileSync(srcPath, destPath)
      }
    }
  }
}

export default defineConfig({
  plugins: [vue(), createPvzLocalAssetsPlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  build: {
    target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'],
    outDir: 'dist',
    assetsDir: 'assets'
  }
})
