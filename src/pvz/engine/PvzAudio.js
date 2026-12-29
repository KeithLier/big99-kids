import { PVZ_SOUNDS, getPvzAssetUrl } from '../config/assets.js'

const MAX_CONCURRENT_SFX = 12
const SYNTH_MIN_INTERVAL_MS = 38
const MP3_MIN_INTERVAL_MS = 55

export class PvzAudioManager {
  constructor() {
    this.bgmAudio = null
    this.currentBgmKey = null
    this.muted = false
    this.paused = false
    this.audioCtx = null
    this.activeSfx = new Set()
    this.activeOscillators = new Set()
    this.lastPlayAt = new Map()
  }

  _nowMs() {
    return typeof performance !== 'undefined' ? performance.now() : Date.now()
  }

  _shouldThrottle(tag, minIntervalMs) {
    const now = this._nowMs()
    const prev = this.lastPlayAt.get(tag) || 0
    if (now - prev < minIntervalMs) return true
    this.lastPlayAt.set(tag, now)
    return false
  }

  _disposeAudioElement(audio) {
    if (!audio) return
    try {
      audio.onended = null
      audio.onerror = null
      audio.pause()
      audio.currentTime = 0
      audio.removeAttribute('src')
      if (typeof audio.load === 'function') {
        audio.load()
      }
    } catch {}
  }

  setMuted(muted) {
    this.muted = Boolean(muted)
    if (this.bgmAudio) {
      this.bgmAudio.muted = this.muted
      if (this.muted) {
        try {
          this.bgmAudio.pause()
        } catch {}
      } else if (!this.paused) {
        this.bgmAudio.play().catch(() => {})
      }
    }
    if (this.muted) {
      this.stopSfx()
    }
  }

  setPaused(paused) {
    this.paused = Boolean(paused)
    if (!this.bgmAudio) return
    if (this.paused) {
      try {
        this.bgmAudio.pause()
      } catch {}
      this.stopSfx()
    } else if (!this.muted) {
      this.bgmAudio.play().catch(() => {})
    }
  }

  ensureCtx() {
    if (typeof window === 'undefined') return null
    if (!this.audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext
      if (Ctx) this.audioCtx = new Ctx()
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {})
    }
    return this.audioCtx
  }

  playBgm(key = 'bgm_town') {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return
    const relPath = PVZ_SOUNDS[key]
    if (!relPath) return
    this.paused = false

    if (this.currentBgmKey === key && this.bgmAudio) {
      this.bgmAudio.muted = this.muted
      if (!this.muted && this.bgmAudio.paused) {
        this.bgmAudio.play().catch(() => {})
      }
      return
    }

    this.stopBgm()
    try {
      const audio = new Audio(getPvzAssetUrl(relPath))
      audio.loop = true
      audio.volume = 0.34
      audio.muted = this.muted
      this.bgmAudio = audio
      this.currentBgmKey = key
      if (!this.muted && !this.paused) {
        audio.play().catch(() => {})
      }
    } catch {}
  }

  stopBgm() {
    const audio = this.bgmAudio
    this.bgmAudio = null
    this.currentBgmKey = null
    if (audio) {
      this._disposeAudioElement(audio)
    }
  }

  stopSfx() {
    for (const sfx of this.activeSfx) {
      this._disposeAudioElement(sfx)
    }
    this.activeSfx.clear()

    for (const node of this.activeOscillators) {
      try {
        node.osc.onended = null
        node.osc.stop()
      } catch {}
      try {
        node.osc.disconnect()
        node.gain.disconnect()
      } catch {}
    }
    this.activeOscillators.clear()
  }

  stopAll() {
    this.paused = false
    this.stopBgm()
    this.stopSfx()
  }

  playMp3(key, volume = 0.55) {
    if (this.muted || typeof window === 'undefined' || typeof Audio === 'undefined') return
    const relPath = PVZ_SOUNDS[key]
    if (!relPath) return
    if (this._shouldThrottle(`mp3:${key}`, MP3_MIN_INTERVAL_MS)) return

    try {
      if (this.activeSfx.size >= MAX_CONCURRENT_SFX) {
        const oldest = this.activeSfx.values().next().value
        if (oldest) {
          this.activeSfx.delete(oldest)
          this._disposeAudioElement(oldest)
        }
      }

      const audio = new Audio(getPvzAssetUrl(relPath))
      audio.volume = volume
      const cleanup = () => {
        if (this.activeSfx.has(audio)) {
          this.activeSfx.delete(audio)
          audio.onended = null
          audio.onerror = null
        }
      }
      audio.onended = cleanup
      audio.onerror = cleanup
      this.activeSfx.add(audio)
      const p = audio.play()
      if (p && typeof p.catch === 'function') {
        p.catch(cleanup)
      }
    } catch {}
  }

  playSynth(kind) {
    if (this.muted || this.paused) return
    if (this._shouldThrottle(`synth:${kind}`, SYNTH_MIN_INTERVAL_MS)) return
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime

    try {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)

      const entry = { osc, gain }
      this.activeOscillators.add(entry)
      osc.onended = () => {
        this.activeOscillators.delete(entry)
        try {
          osc.disconnect()
          gain.disconnect()
        } catch {}
      }

      if (kind === 'pea_shoot') {
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(520, now)
        osc.frequency.exponentialRampToValueAtTime(190, now + 0.08)
        gain.gain.setValueAtTime(0.075, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08)
        osc.start(now)
        osc.stop(now + 0.09)
      } else if (kind === 'pea_hit') {
        osc.type = 'sine'
        osc.frequency.setValueAtTime(240, now)
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.06)
        gain.gain.setValueAtTime(0.065, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07)
        osc.start(now)
        osc.stop(now + 0.07)
      } else if (kind === 'armor_metal') {
        osc.type = 'square'
        osc.frequency.setValueAtTime(780, now)
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.09)
        gain.gain.setValueAtTime(0.055, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09)
        osc.start(now)
        osc.stop(now + 0.1)
      } else if (kind === 'boom') {
        osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(130, now)
        osc.frequency.exponentialRampToValueAtTime(32, now + 0.36)
        gain.gain.setValueAtTime(0.2, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38)
        osc.start(now)
        osc.stop(now + 0.4)
      } else if (kind === 'bowling_hit') {
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(320, now)
        osc.frequency.exponentialRampToValueAtTime(90, now + 0.14)
        gain.gain.setValueAtTime(0.15, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15)
        osc.start(now)
        osc.stop(now + 0.16)
      } else {
        this.activeOscillators.delete(entry)
        osc.disconnect()
        gain.disconnect()
      }
    } catch {}
  }

  handleEngineEvent(type, payload = {}) {
    switch (type) {
      case 'sun_collect':
        this.playMp3('sun_collect', 0.65)
        break
      case 'plant_place':
        this.playMp3('plant_place', 0.52)
        break
      case 'shovel':
        this.playMp3('click', 0.5)
        break
      case 'pea_shoot':
        this.playSynth('pea_shoot')
        break
      case 'pea_hit':
        this.playSynth('pea_hit')
        break
      case 'armor_hit':
        this.playSynth(
          payload.armorType === 'bucket' ||
            payload.armorType === 'football' ||
            payload.armorType === 'screendoor' ||
            payload.armorType === 'knight'
            ? 'armor_metal'
            : 'pea_hit'
        )
        break
      case 'boom':
      case 'chomp':
        this.playSynth('boom')
        break
      case 'bowling_hit':
        this.playSynth('bowling_hit')
        break
      case 'huge_wave':
      case 'final_wave':
        this.playMp3('huge_wave', 0.72)
        break
      case 'mower':
        this.playMp3('chime', 0.65)
        break
      case 'win':
        this.stopBgm()
        this.playMp3('win', 0.65)
        break
      case 'lose':
        this.stopBgm()
        this.playMp3('lose', 0.65)
        break
      default:
        break
    }
  }
}

export const pvzAudio = new PvzAudioManager()
