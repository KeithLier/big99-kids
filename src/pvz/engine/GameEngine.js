import { PLANTS_CONFIG } from '../config/plants.js'
import { ZOMBIES_CONFIG } from '../config/zombies.js'
import { getLevelById } from '../config/levels.js'

export const CANVAS_W = 1280
export const CANVAS_H = 720
export const LAWN_ROWS = 5
export const LAWN_COLS = 9
export const LAWN_LEFT = 152
export const LAWN_TOP = 128
export const CELL_W = 104
export const CELL_H = 102
export const LAWN_RIGHT = LAWN_LEFT + LAWN_COLS * CELL_W
export const LAWN_BOTTOM = LAWN_TOP + LAWN_ROWS * CELL_H

const MAX_CONVEYOR_CARDS = 10

export function cellToCenter(row, col) {
  return {
    x: LAWN_LEFT + col * CELL_W + CELL_W / 2,
    y: LAWN_TOP + row * CELL_H + CELL_H / 2
  }
}

export function pointToCell(x, y) {
  const col = Math.floor((x - LAWN_LEFT) / CELL_W)
  const row = Math.floor((y - LAWN_TOP) / CELL_H)
  if (row < 0 || row >= LAWN_ROWS || col < 0 || col >= LAWN_COLS) return null
  return { row, col }
}

/**
 * 计算全屏/受限视口内保持精确 16:9 比例且绝不溢出的最大画布尺寸
 */
export function computeFittedStageSize(availWidth, availHeight, aspectRatio = CANVAS_W / CANVAS_H) {
  const maxW = Math.floor(Number(availWidth) || 0)
  const maxH = Math.floor(Number(availHeight) || 0)
  const ratio = Number(aspectRatio) > 0 ? Number(aspectRatio) : CANVAS_W / CANVAS_H
  if (maxW <= 0 || maxH <= 0) {
    return { width: 0, height: 0 }
  }
  let width = maxW
  let height = width / ratio
  if (height > maxH) {
    height = maxH
    width = height * ratio
  }
  return {
    width: Math.max(1, Math.floor(width)),
    height: Math.max(1, Math.floor(height))
  }
}

function pickWeighted(pool, rng) {
  const total = pool.reduce((sum, item) => sum + item.weight, 0)
  let r = rng() * total
  for (const item of pool) {
    r -= item.weight
    if (r <= 0) return item.id
  }
  return pool[0].id
}

export class GameEngine {
  constructor(levelId = 1, { initialSun = 150, onEvent = null, rng = Math.random } = {}) {
    this.level = getLevelById(levelId)
    this.onEvent = typeof onEvent === 'function' ? onEvent : () => {}
    this.rng = rng
    this.nextUid = 1

    this.status = 'playing' // 'playing' | 'paused' | 'won' | 'lost'
    this.elapsed = 0
    this.speedMultiplier = 1

    this.sun = this.level.mode === 'standard' ? Math.max(50, Number(initialSun) || 150) : 0
    this.skySunTimer = 3.5

    // 植物卡槽冷却表（standard 模式）
    this.cooldowns = {}
    for (const pid of this.level.availablePlants) {
      this.cooldowns[pid] = 0
    }

    // 传送带队列（第 5 关保龄球 / 第 10 关终极决战）
    this.conveyorCards = []
    this.conveyorTimer = 1.0
    if (this.level.mode !== 'standard') {
      // 开局先给 4 张牌，避免开场干等
      for (let i = 0; i < 4; i++) {
        this.pushConveyorCard(i * 102 + 20)
      }
    }

    this.plants = []
    this.zombies = []
    this.projectiles = []
    this.bowlingNuts = []
    this.suns = []
    this.effects = []
    this.debris = [] // 路障/铁桶/头盔掉落物理碎片

    // 每条激活草坪配一台原版除草机
    this.mowers = this.level.activeRows.map(row => ({
      row,
      x: LAWN_LEFT - 52,
      active: false,
      used: false
    }))

    // 波次调度
    this.waveIndex = 0
    this.waveTimer = this.level.waves[0]?.delay ?? 5
    this.pendingSpawns = []
    this.totalWaveCount = this.level.waves.length
    this.flagPositions = this._computeFlagPositions()
    this.killedZombies = 0
    this.banner = null // { text, type, timer }
  }

  _computeFlagPositions() {
    const total = Math.max(1, this.totalWaveCount)
    const positions = []
    this.level.waves.forEach((w, idx) => {
      if (w.isHugeWave) {
        positions.push(Math.min(1, (idx + 1) / total))
      }
    })
    return positions
  }

  getFlagPositions() {
    return this.flagPositions
  }

  uid() {
    return this.nextUid++
  }

  emit(type, payload = {}) {
    this.onEvent(type, payload)
  }

  isRowActive(row) {
    return this.level.activeRows.includes(row)
  }

  getPlantAt(row, col) {
    return this.plants.find(p => p.row === row && p.col === col) || null
  }

  pushConveyorCard(initialX = 780) {
    if (this.conveyorCards.length >= MAX_CONVEYOR_CARDS) return
    const plantId = pickWeighted(this.level.conveyorPool, this.rng)
    this.conveyorCards.push({
      uid: this.uid(),
      plantId,
      x: initialX
    })
  }

  canPlantAt(plantId, row, col, conveyorUid = null) {
    if (this.status !== 'playing') return { ok: false, reason: 'not_playing' }
    if (!this.isRowActive(row)) return { ok: false, reason: 'inactive_row' }
    if (col < 0 || col >= LAWN_COLS) return { ok: false, reason: 'out_of_bounds' }
    const cfg = PLANTS_CONFIG[plantId]
    if (!cfg) return { ok: false, reason: 'unknown_plant' }

    if (this.level.mode === 'bowling') {
      // 保龄球关卡只允许在红线左侧（0..2 列）投掷滚动坚果
      if (col > 2) return { ok: false, reason: 'behind_bowling_line' }
      const hasCard = conveyorUid
        ? this.conveyorCards.some(c => c.uid === conveyorUid)
        : this.conveyorCards.some(c => c.plantId === plantId)
      if (!hasCard) return { ok: false, reason: 'no_card' }
      return { ok: true }
    }

    if (this.getPlantAt(row, col)) return { ok: false, reason: 'occupied' }

    if (this.level.mode === 'conveyor') {
      const hasCard = conveyorUid
        ? this.conveyorCards.some(c => c.uid === conveyorUid)
        : this.conveyorCards.some(c => c.plantId === plantId)
      if (!hasCard) return { ok: false, reason: 'no_card' }
      return { ok: true }
    }

    if (!this.level.availablePlants.includes(plantId)) return { ok: false, reason: 'locked_plant' }
    if ((this.cooldowns[plantId] || 0) > 0) return { ok: false, reason: 'cooldown' }
    if (this.sun < cfg.cost) return { ok: false, reason: 'not_enough_sun' }
    return { ok: true }
  }

  placePlant(plantId, row, col, conveyorUid = null) {
    const check = this.canPlantAt(plantId, row, col, conveyorUid)
    if (!check.ok) return check
    const cfg = PLANTS_CONFIG[plantId]

    if (this.level.mode !== 'standard') {
      const idx = conveyorUid
        ? this.conveyorCards.findIndex(c => c.uid === conveyorUid)
        : this.conveyorCards.findIndex(c => c.plantId === plantId)
      if (idx !== -1) this.conveyorCards.splice(idx, 1)
    } else {
      this.sun -= cfg.cost
      this.cooldowns[plantId] = cfg.cooldown
    }

    // 1-5 坚果保龄球：直接发射滚动坚果实体
    if (cfg.isBowling) {
      const center = cellToCenter(row, col)
      this.bowlingNuts.push({
        uid: this.uid(),
        row,
        x: center.x,
        y: center.y,
        vx: 320,
        vy: 0,
        rotation: 0,
        isExplosive: Boolean(cfg.isExplosive),
        damage: cfg.damage,
        hitIds: new Set()
      })
      this.emit('plant_place', { plantId, row, col })
      return { ok: true }
    }

    const plant = {
      uid: this.uid(),
      type: plantId,
      row,
      col,
      hp: cfg.hp,
      maxHp: cfg.hp,
      age: 0,
      actionTimer: plantId === 'sunflower' ? 4.5 : plantId === 'potatomine' ? cfg.armTime : 0.3,
      armed: plantId !== 'potatomine',
      chewingTimer: 0,
      recoil: 0,
      burstPending: 0,
      burstTimer: 0,
      jumpState: null, // 窝瓜起跳状态 { startX, targetX, targetUid, progress }
      hitFlash: 0
    }
    this.plants.push(plant)
    this.emit('plant_place', { plantId, row, col })
    return { ok: true, plant }
  }

  removePlantAt(row, col) {
    if (this.status !== 'playing') return false
    const idx = this.plants.findIndex(p => p.row === row && p.col === col)
    if (idx === -1) return false
    const [removed] = this.plants.splice(idx, 1)
    const center = cellToCenter(row, col)
    this.effects.push({
      uid: this.uid(),
      kind: 'float_text',
      x: center.x,
      y: center.y - 10,
      text: '已铲除',
      color: '#f87171',
      life: 0.7,
      maxLife: 0.7
    })
    this.emit('shovel', { plant: removed })
    return true
  }

  collectSunAt(x, y, radius = 54) {
    let gainedTotal = 0
    for (let i = this.suns.length - 1; i >= 0; i--) {
      const s = this.suns[i]
      if (s.collecting) continue
      if (Math.hypot(x - s.x, y - s.y) <= radius) {
        s.collecting = true
        s.collectProgress = 0
        s.startX = s.x
        s.startY = s.y
        this.sun += s.value
        gainedTotal += s.value
      }
    }
    if (gainedTotal > 0) {
      this.emit('sun_collect', { value: gainedTotal, total: this.sun })
    }
    return gainedTotal
  }

  spawnZombie(type, preferredRow = null) {
    const cfg = ZOMBIES_CONFIG[type] || ZOMBIES_CONFIG.basic
    const row =
      preferredRow !== null && this.isRowActive(preferredRow)
        ? preferredRow
        : this.level.activeRows[Math.floor(this.rng() * this.level.activeRows.length)]

    // 随关卡渐进微调血量与移速（1-1~1-3 保持 1.0 轻松友好，中后期平滑递增）
    const levelScale = Number(this.level.difficultyScale) || 1
    const hpScale = cfg.isBoss ? 1 + (levelScale - 1) * 0.45 : levelScale
    const speedScale = 1 + (levelScale - 1) * 0.18

    const scaledBodyHp = Math.round(cfg.bodyHp * hpScale)
    const scaledArmorHp = Math.round(cfg.armorHp * hpScale)

    const zombie = {
      uid: this.uid(),
      type: cfg.id,
      row,
      x: LAWN_RIGHT + 42 + this.rng() * 36,
      bodyHp: scaledBodyHp,
      maxBodyHp: scaledBodyHp,
      armorHp: scaledArmorHp,
      maxArmorHp: scaledArmorHp,
      armorType: cfg.armorType,
      isBoss: Boolean(cfg.isBoss),
      hasFlag: Boolean(cfg.hasFlag),
      hasPole: Boolean(cfg.canVault),
      hasImpOnBack: Boolean(cfg.canThrowImp),
      hasJackBox: Boolean(cfg.hasJackBox),
      jackBoxTimer: cfg.hasJackBox ? (cfg.jackBoxFuse || 13.5) + this.rng() * 3.0 : 0,
      smashTimer: 0,
      smashAnim: 0,
      enraged: false,
      vaulting: false,
      vaultProgress: 0,
      vaultStartX: 0,
      speed: cfg.speed * speedScale,
      eatDps: cfg.eatDps,
      slowTimer: 0,
      hitFlash: 0,
      eating: false,
      animPhase: this.rng() * Math.PI * 2,
      dying: false,
      deathTimer: 0
    }
    this.zombies.push(zombie)
    return zombie
  }

  damageZombie(z, amount, { ice = false, instant = false, bypassBossCap = false } = {}) {
    if (z.dying) return
    z.hitFlash = 0.12
    if (ice) {
      z.slowTimer = Math.max(z.slowTimer, 8)
    }

    const cfg = ZOMBIES_CONFIG[z.type] || ZOMBIES_CONFIG.basic
    let remaining = amount
    // 终极巨人 Boss 对单次瞬爆具抗性（除草机 bypassBossCap 例外），凸显 Boss 压迫感
    if (instant && z.isBoss && !bypassBossCap) {
      remaining = Math.min(remaining, cfg.maxInstantDamage || 1000)
    }

    if (z.armorHp > 0 && !instant) {
      const absorbed = Math.min(z.armorHp, remaining)
      z.armorHp -= absorbed
      remaining -= absorbed
      this.emit('armor_hit', { armorType: z.armorType })
      if (z.armorHp <= 0) {
        const y = LAWN_TOP + z.row * CELL_H + CELL_H * 0.45
        this.debris.push({
          uid: this.uid(),
          kind: z.armorType,
          x: z.x,
          y: y - 36,
          vx: 45 + this.rng() * 35,
          vy: -140,
          rot: 0,
          vrot: 4.5,
          life: 0.9,
          maxLife: 0.9
        })
        const levelScale = Number(this.level.difficultyScale) || 1
        const speedScale = 1 + (levelScale - 1) * 0.18
        if (z.type === 'football') {
          z.speed = ZOMBIES_CONFIG.football.postArmorSpeed * speedScale
        } else if (z.type === 'newspaper') {
          z.speed = ZOMBIES_CONFIG.newspaper.postArmorSpeed * speedScale
          z.enraged = true
        }
      }
    } else if (z.armorHp > 0 && instant) {
      z.armorHp = 0
    }

    if (remaining > 0) {
      z.bodyHp -= remaining
    }

    // 伽刚特尔巨人半血时将背上的小鬼向前抛出！
    if (z.hasImpOnBack && z.bodyHp > 0 && z.bodyHp <= z.maxBodyHp * 0.5) {
      z.hasImpOnBack = false
      const thrownImp = this.spawnZombie('imp', z.row)
      thrownImp.x = Math.max(LAWN_LEFT + 2.2 * CELL_W, z.x - CELL_W * 2.35)
      this.effects.push({
        uid: this.uid(),
        kind: 'float_text',
        x: z.x,
        y: LAWN_TOP + z.row * CELL_H - 12,
        text: '扔出小鬼!',
        color: '#f97316',
        life: 0.95,
        maxLife: 0.95
      })
    }

    if (z.bodyHp <= 0) {
      z.bodyHp = 0
      z.dying = true
      z.deathTimer = 0.55
      this.killedZombies++
    }
  }

  explodeArea(centerRow, centerCol, radiusRows, radiusCols, damage, effectKind = 'cherry_boom') {
    const c = cellToCenter(centerRow, centerCol)
    this.effects.push({
      uid: this.uid(),
      kind: effectKind,
      row: centerRow,
      x: c.x,
      y: c.y,
      life: 0.65,
      maxLife: 0.65
    })
    for (const z of this.zombies) {
      if (z.dying) continue
      const zCol = (z.x - LAWN_LEFT) / CELL_W
      if (Math.abs(z.row - centerRow) <= radiusRows && Math.abs(zCol - (centerCol + 0.5)) <= radiusCols) {
        this.damageZombie(z, damage, { instant: true })
      }
    }
    this.emit('boom', { kind: effectKind })
  }

  getWaveProgress() {
    const total = Math.max(1, this.totalWaveCount)
    const doneWaves = Math.min(total, this.waveIndex)
    return Math.min(1, doneWaves / total)
  }

  step(rawDt) {
    if (this.status !== 'playing') return
    const dt = Math.min(0.05, Math.max(0, rawDt)) * this.speedMultiplier
    this.elapsed += dt

    if (this.banner) {
      this.banner.timer -= dt
      if (this.banner.timer <= 0) this.banner = null
    }

    // 1. 冷却递减
    for (const key of Object.keys(this.cooldowns)) {
      if (this.cooldowns[key] > 0) {
        this.cooldowns[key] = Math.max(0, this.cooldowns[key] - dt)
      }
    }

    // 2. 天降阳光 / 传送带
    if (this.level.mode === 'standard') {
      this.skySunTimer -= dt
      if (this.skySunTimer <= 0) {
        this.skySunTimer = 5.4 + this.rng() * 1.4
        const uncollectedCount = this.suns.filter(s => !s.collecting).length
        if (uncollectedCount < 14) {
          const minRow = Math.min(...this.level.activeRows)
          const maxRow = Math.max(...this.level.activeRows)
          const targetY =
            LAWN_TOP + minRow * CELL_H + 36 + this.rng() * ((maxRow - minRow + 1) * CELL_H - 64)
          this.suns.push({
            uid: this.uid(),
            x: LAWN_LEFT + 60 + this.rng() * (LAWN_COLS * CELL_W - 120),
            y: 36,
            targetY,
            value: 25,
            life: 12,
            collecting: false,
            bobPhase: this.rng() * Math.PI * 2
          })
        }
      }
    } else {
      this.conveyorTimer -= dt
      if (this.conveyorTimer <= 0) {
        this.conveyorTimer = this.level.conveyorInterval || 2.5
        this.pushConveyorCard(780)
      }
      // 平滑排列传送带卡牌向左滑入
      this.conveyorCards.forEach((card, idx) => {
        const targetX = idx * 102 + 16
        if (card.x > targetX) {
          card.x = Math.max(targetX, card.x - 260 * dt)
        }
      })
    }

    // 3. 波次调度
    this.updateWaves(dt)

    // 4. 更新阳光
    this.updateSuns(dt)

    // 5. 更新植物
    this.updatePlants(dt)

    // 6. 更新保龄球坚果
    this.updateBowlingNuts(dt)

    // 7. 更新子弹
    this.updateProjectiles(dt)

    // 8. 更新僵尸与除草机
    this.updateZombies(dt)
    this.updateMowers(dt)

    // 9. 更新粒子与碎片
    this.updateEffectsAndDebris(dt)

    // 10. 胜负判定
    if (
      this.status === 'playing' &&
      this.waveIndex >= this.totalWaveCount &&
      this.pendingSpawns.length === 0 &&
      this.zombies.length === 0
    ) {
      this.status = 'won'
      this.emit('win', { levelId: this.level.id, unlockPlant: this.level.unlockPlant })
    }
  }

  updateWaves(dt) {
    // 处理当前波次内的延迟出怪
    for (let i = this.pendingSpawns.length - 1; i >= 0; i--) {
      const item = this.pendingSpawns[i]
      item.delay -= dt
      if (item.delay <= 0) {
        this.spawnZombie(item.type, item.row ?? null)
        this.pendingSpawns.splice(i, 1)
      }
    }

    if (this.waveIndex >= this.totalWaveCount) return

    // 若场上没有活僵尸且已经过了准备期：前 3 波保留 4.5s 发育喘息时间收集阳光，后续波次 2.6s 紧凑推进避免冷场
    const hasAliveZombies = this.zombies.some(z => !z.dying)
    if (this.waveIndex > 0 && !hasAliveZombies && this.pendingSpawns.length === 0) {
      const minBreather = this.level.mode === 'standard' && this.waveIndex < 3 ? 4.5 : 2.6
      if (this.waveTimer > minBreather) {
        this.waveTimer = minBreather
      }
    }

    this.waveTimer -= dt
    if (this.waveTimer <= 0) {
      const wave = this.level.waves[this.waveIndex]
      if (wave.isHugeWave) {
        this.banner = {
          text: wave.isFinal ? '⚠️ 最后一大波僵尸正在接近！' : '⚠️ 一大波僵尸正在接近！',
          type: 'danger',
          timer: 3.2
        }
        this.emit('huge_wave', { isFinal: Boolean(wave.isFinal), waveNumber: this.waveIndex + 1 })
      } else if (wave.isFinal) {
        this.banner = { text: '🔥 最后一波僵尸来袭！', type: 'warn', timer: 2.6 }
        this.emit('final_wave', { waveNumber: this.waveIndex + 1 })
      }

      for (const sp of wave.spawns) {
        const offset = Number(sp.offset) || 0
        if (offset <= 0) {
          this.spawnZombie(sp.type, sp.row ?? null)
        } else {
          this.pendingSpawns.push({ type: sp.type, row: sp.row ?? null, delay: offset })
        }
      }

      this.waveIndex++
      this.waveTimer = this.level.waves[this.waveIndex]?.delay ?? 0
    }
  }

  updateSuns(dt) {
    for (let i = this.suns.length - 1; i >= 0; i--) {
      const s = this.suns[i]
      s.bobPhase += dt * 4
      if (s.collecting) {
        s.collectProgress += dt * 2.8
        const t = Math.min(1, s.collectProgress)
        const ease = 1 - Math.pow(1 - t, 3)
        s.x = s.startX + (84 - s.startX) * ease
        s.y = s.startY + (38 - s.startY) * ease
        if (t >= 1) this.suns.splice(i, 1)
        continue
      }
      if (s.y < s.targetY) {
        s.y = Math.min(s.targetY, s.y + 62 * dt)
      } else {
        s.life -= dt
        if (s.life <= 0) this.suns.splice(i, 1)
      }
    }
  }

  updatePlants(dt) {
    for (let i = this.plants.length - 1; i >= 0; i--) {
      const p = this.plants[i]
      const cfg = PLANTS_CONFIG[p.type]
      p.age += dt
      if (p.recoil > 0) p.recoil = Math.max(0, p.recoil - dt * 5)
      if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt)

      const center = cellToCenter(p.row, p.col)

      if (p.type === 'sunflower') {
        p.actionTimer -= dt
        if (p.actionTimer <= 0) {
          p.actionTimer = cfg.sunInterval
          this.suns.push({
            uid: this.uid(),
            x: center.x + (this.rng() * 28 - 14),
            y: center.y - 24,
            targetY: center.y + 18,
            value: cfg.sunValue,
            life: 12,
            collecting: false,
            bobPhase: 0
          })
          this.emit('sun_spawn', { row: p.row, col: p.col })
        }
      } else if (p.type === 'peashooter' || p.type === 'snowpea' || p.type === 'repeater') {
        // 双发射手连发第二颗
        if (p.burstPending > 0) {
          p.burstTimer -= dt
          if (p.burstTimer <= 0) {
            p.burstPending--
            this.firePea(p, center, false)
          }
        }
        const hasTarget = this.zombies.some(
          z => !z.dying && z.row === p.row && z.x >= center.x - 16 && z.x <= LAWN_RIGHT + 36
        )
        if (hasTarget) {
          p.actionTimer -= dt
          if (p.actionTimer <= 0) {
            p.actionTimer = cfg.attackInterval
            this.firePea(p, center, p.type === 'snowpea')
            if (p.type === 'repeater') {
              p.burstPending = 1
              p.burstTimer = 0.18
            }
          }
        } else {
          p.actionTimer = Math.min(p.actionTimer, 0.25)
        }
      } else if (p.type === 'cherrybomb') {
        if (p.age >= cfg.fuseTime) {
          this.explodeArea(p.row, p.col, 1, 1.65, cfg.damage, 'cherry_boom')
          this.plants.splice(i, 1)
        }
      } else if (p.type === 'jalapeno') {
        if (p.age >= cfg.fuseTime) {
          this.effects.push({
            uid: this.uid(),
            kind: 'row_fire',
            row: p.row,
            x: LAWN_LEFT,
            y: LAWN_TOP + p.row * CELL_H,
            life: 0.78,
            maxLife: 0.78
          })
          for (const z of this.zombies) {
            if (!z.dying && z.row === p.row) {
              this.damageZombie(z, cfg.damage, { instant: true })
            }
          }
          this.emit('boom', { kind: 'jalapeno' })
          this.plants.splice(i, 1)
        }
      } else if (p.type === 'potatomine') {
        if (!p.armed) {
          p.actionTimer -= dt
          if (p.actionTimer <= 0) {
            p.armed = true
            this.effects.push({
              uid: this.uid(),
              kind: 'float_text',
              x: center.x,
              y: center.y - 24,
              text: '就绪!',
              color: '#fde047',
              life: 0.7,
              maxLife: 0.7
            })
          }
        }
        if (p.armed) {
          // 触发半径需覆盖僵尸啃咬驻留位置（cx + 44），且不触发空中撑杆跳僵尸
          const trigger = this.zombies.find(
            z => !z.dying && !z.vaulting && z.row === p.row && z.x >= center.x - 36 && z.x <= center.x + 50
          )
          if (trigger) {
            this.explodeArea(p.row, p.col, 0, 0.9, cfg.damage, 'potato_boom')
            this.plants.splice(i, 1)
          }
        }
      } else if (p.type === 'chomper') {
        if (p.chewingTimer > 0) {
          p.chewingTimer = Math.max(0, p.chewingTimer - dt)
        } else {
          const prey = this.zombies.find(
            z => !z.dying && !z.vaulting && z.row === p.row && z.x > center.x - 10 && z.x < center.x + CELL_W * 1.45
          )
          if (prey) {
            this.damageZombie(prey, 9999, { instant: true })
            p.chewingTimer = cfg.chewDuration
            p.recoil = 1
            this.effects.push({
              uid: this.uid(),
              kind: 'float_text',
              x: center.x + 24,
              y: center.y - 28,
              text: '啊呜!',
              color: '#c084fc',
              life: 0.8,
              maxLife: 0.8
            })
            this.emit('chomp', {})
          }
        }
      } else if (p.type === 'squash') {
        if (p.jumpState) {
          // 起跳前半段实时追踪高速目标，保证压击落点精准
          if (p.jumpState.progress < 0.65 && p.jumpState.targetUid) {
            const tracked = this.zombies.find(z => !z.dying && z.uid === p.jumpState.targetUid)
            if (tracked) {
              p.jumpState.targetX = tracked.x
            }
          }
          p.jumpState.progress += dt / 0.46
          if (p.jumpState.progress >= 1) {
            const landX = p.jumpState.targetX
            this.effects.push({
              uid: this.uid(),
              kind: 'squash_smash',
              row: p.row,
              x: landX,
              y: center.y,
              life: 0.65,
              maxLife: 0.65
            })
            for (const z of this.zombies) {
              if (!z.dying && z.row === p.row && Math.abs(z.x - landX) <= CELL_W * 0.82) {
                this.damageZombie(z, cfg.damage, { instant: true })
              }
            }
            this.emit('boom', { kind: 'squash_smash' })
            this.plants.splice(i, 1)
          }
        } else {
          const target = this.zombies.find(
            z => !z.dying && !z.vaulting && z.row === p.row && z.x >= center.x - 52 && z.x <= center.x + CELL_W * 1.4
          )
          if (target) {
            p.jumpState = {
              startX: center.x,
              targetX: target.x,
              targetUid: target.uid,
              progress: 0
            }
          }
        }
      }
    }
  }

  firePea(plant, center, isIce) {
    plant.recoil = 1
    this.projectiles.push({
      uid: this.uid(),
      row: plant.row,
      x: center.x + 28,
      y: center.y - 12,
      vx: 440,
      damage: PLANTS_CONFIG[plant.type].damage,
      ice: isIce
    })
    this.emit('pea_shoot', { ice: isIce })
  }

  updateBowlingNuts(dt) {
    for (let i = this.bowlingNuts.length - 1; i >= 0; i--) {
      const nut = this.bowlingNuts[i]
      nut.x += nut.vx * dt
      nut.y += nut.vy * dt
      nut.rotation += dt * 11

      // 上下边界反弹
      if (nut.y < LAWN_TOP + 34) {
        nut.y = LAWN_TOP + 34
        nut.vy = Math.abs(nut.vy)
      } else if (nut.y > LAWN_BOTTOM - 34) {
        nut.y = LAWN_BOTTOM - 34
        nut.vy = -Math.abs(nut.vy)
      }
      nut.row = Math.max(0, Math.min(LAWN_ROWS - 1, Math.floor((nut.y - LAWN_TOP) / CELL_H)))

      // 撞击僵尸
      let consumed = false
      for (const z of this.zombies) {
        if (z.dying || nut.hitIds.has(z.uid)) continue
        const zy = LAWN_TOP + z.row * CELL_H + CELL_H / 2
        if (Math.hypot(z.x - nut.x, zy - nut.y) < 48) {
          if (nut.isExplosive) {
            const col = Math.max(0, Math.min(LAWN_COLS - 1, Math.floor((nut.x - LAWN_LEFT) / CELL_W)))
            this.explodeArea(nut.row, col, 1, 1.65, nut.damage, 'cherry_boom')
            consumed = true
            break
          }
          nut.hitIds.add(z.uid)
          this.damageZombie(z, nut.damage)
          this.emit('bowling_hit', {})
          // 经典斜向弹射
          if (nut.vy === 0) {
            nut.vy = nut.row <= 1 ? 185 : nut.row >= 3 ? -185 : this.rng() > 0.5 ? 185 : -185
          } else {
            nut.vy = -nut.vy
          }
          break
        }
      }

      if (consumed || nut.x > CANVAS_W + 60) {
        this.bowlingNuts.splice(i, 1)
      }
    }
  }

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const b = this.projectiles[i]
      const prevX = b.x
      b.x += b.vx * dt
      if (b.x > CANVAS_W + 30) {
        this.projectiles.splice(i, 1)
        continue
      }

      // 线段扫掠碰撞并优先命中该行最前排僵尸（防倍速穿透 & 防打后排漏前排）
      let hitZombie = null
      for (const z of this.zombies) {
        if (z.dying || z.row !== b.row) continue
        if (z.x >= prevX - 24 && z.x <= b.x + 26) {
          if (!hitZombie || z.x < hitZombie.x) {
            hitZombie = z
          }
        }
      }

      if (hitZombie) {
        this.damageZombie(hitZombie, b.damage, { ice: b.ice })
        this.effects.push({
          uid: this.uid(),
          kind: b.ice ? 'ice_splat' : 'pea_splat',
          x: Math.min(b.x, hitZombie.x + 8),
          y: b.y,
          life: 0.24,
          maxLife: 0.24
        })
        this.emit('pea_hit', { ice: b.ice })
        this.projectiles.splice(i, 1)
      }
    }
  }

  updateZombies(dt) {
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i]
      if (z.hitFlash > 0) z.hitFlash = Math.max(0, z.hitFlash - dt)
      if (z.slowTimer > 0) z.slowTimer = Math.max(0, z.slowTimer - dt)

      if (z.dying) {
        z.deathTimer -= dt
        if (z.deathTimer <= 0) this.zombies.splice(i, 1)
        continue
      }

      const slowFactor = z.slowTimer > 0 ? 0.5 : 1
      z.animPhase += dt * (z.eating ? 7.5 : 5.2) * slowFactor
      if (z.smashAnim > 0) z.smashAnim = Math.max(0, z.smashAnim - dt * 3.5)

      // 小丑魔盒僵尸倒计时惊吓爆破（寒冰减速可延缓倒计时 50%，仅造成局部植物伤害不秒杀高血坚果墙）
      if (z.hasJackBox && z.x < LAWN_RIGHT - 36) {
        z.jackBoxTimer -= dt * slowFactor
        if (z.jackBoxTimer <= 0 && z.x <= LAWN_LEFT + 6.2 * CELL_W) {
          z.hasJackBox = false
          const cfg = ZOMBIES_CONFIG.jackbox
          const zCol = (z.x - LAWN_LEFT) / CELL_W
          const cy = LAWN_TOP + z.row * CELL_H + CELL_H / 2
          this.effects.push({
            uid: this.uid(),
            kind: 'potato_boom',
            row: z.row,
            x: z.x,
            y: cy,
            life: 0.65,
            maxLife: 0.65
          })
          this.effects.push({
            uid: this.uid(),
            kind: 'float_text',
            x: z.x,
            y: cy - 30,
            text: '惊吓爆破!',
            color: '#f43f5e',
            life: 0.85,
            maxLife: 0.85
          })
          for (let pi = this.plants.length - 1; pi >= 0; pi--) {
            const pl = this.plants[pi]
            if (Math.abs(pl.row - z.row) <= 1 && Math.abs(pl.col + 0.5 - zCol) <= 1.15) {
              pl.hp -= cfg.jackBoxDamage || 450
              pl.hitFlash = 0.2
              if (pl.hp <= 0) {
                this.plants.splice(pi, 1)
              }
            }
          }
          this.emit('boom', { kind: 'jackbox' })
          this.damageZombie(z, 9999, { instant: true, bypassBossCap: true })
          continue
        }
      }

      // 撑杆跳空中过程（钳制左边界，防止跃过第 0 列植物直接落到除草机后方）
      if (z.vaulting) {
        z.vaultProgress += dt / 0.65
        const rawX = z.vaultStartX - Math.min(1, z.vaultProgress) * (CELL_W * 1.05)
        z.x = Math.max(LAWN_LEFT - 8, rawX)
        if (z.vaultProgress >= 1) {
          z.vaulting = false
          z.hasPole = false
          z.speed = ZOMBIES_CONFIG.polevaulter.postVaultSpeed
        }
        continue
      }

      // 检测前方阻挡植物
      const blocker = this.plants.find(p => {
        if (p.row !== z.row || p.jumpState) return false
        const cx = LAWN_LEFT + p.col * CELL_W + CELL_W / 2
        return z.x > cx - 10 && z.x < cx + 44
      })

      if (blocker) {
        // 撑杆跳僵尸遇到首个植物直接撑杆跃过！
        if (z.hasPole) {
          z.vaulting = true
          z.vaultProgress = 0
          z.vaultStartX = z.x
          z.eating = false
          this.emit('vault', {})
          continue
        }
        z.eating = true
        if (z.isBoss) {
          // 巨人 Boss 周期挥棒重击（坚果墙可抗住 4 下重锤，普通植物被重创）
          const bossCfg = ZOMBIES_CONFIG[z.type] || ZOMBIES_CONFIG.gargantuar
          z.smashTimer += dt * slowFactor
          if (z.smashTimer >= (bossCfg.smashInterval || 2.0)) {
            z.smashTimer = 0
            z.smashAnim = 1
            const hitDmg = blocker.type === 'wallnut' ? 1100 : bossCfg.smashDamage || 520
            blocker.hp -= hitDmg
            blocker.hitFlash = 0.16
            this.emit('bowling_hit', { bossSmash: true })
            if (blocker.hp <= 0) {
              const idx = this.plants.indexOf(blocker)
              if (idx !== -1) this.plants.splice(idx, 1)
            }
          }
        } else {
          blocker.hp -= z.eatDps * slowFactor * dt
          blocker.hitFlash = 0.08
          if (blocker.hp <= 0) {
            const idx = this.plants.indexOf(blocker)
            if (idx !== -1) this.plants.splice(idx, 1)
          }
        }
      } else {
        z.eating = false
        z.smashTimer = 0
        z.x -= z.speed * slowFactor * dt
      }

      // 抵达草坪左沿：触发除草机或判定失守
      if (z.x <= LAWN_LEFT + 6) {
        const mower = this.mowers.find(m => m.row === z.row)
        if (mower && !mower.used) {
          mower.active = true
          mower.used = true
          this.banner = { text: `🚜 第 ${z.row + 1} 行除草机启动，横扫清场！`, type: 'info', timer: 2.2 }
          this.emit('mower', { row: z.row })
        } else if ((!mower || !mower.active) && z.x <= LAWN_LEFT - 44) {
          this.status = 'lost'
          this.emit('lose', { levelId: this.level.id })
          return
        }
      }
    }
  }

  updateMowers(dt) {
    for (const m of this.mowers) {
      if (!m.active) continue
      const prevX = m.x
      m.x += 540 * dt
      for (const z of this.zombies) {
        if (!z.dying && z.row === m.row && z.x >= prevX - 52 && z.x <= m.x + 46) {
          this.damageZombie(z, 9999, { instant: true, bypassBossCap: true })
        }
      }
      if (m.x > CANVAS_W + 90) {
        m.active = false
      }
    }
  }

  updateEffectsAndDebris(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const ef = this.effects[i]
      ef.life -= dt
      if (ef.kind === 'float_text') ef.y -= 34 * dt
      if (ef.life <= 0) this.effects.splice(i, 1)
    }

    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i]
      d.life -= dt
      d.x += d.vx * dt
      d.y += d.vy * dt
      d.vy += 420 * dt
      d.rot += d.vrot * dt
      if (d.life <= 0) this.debris.splice(i, 1)
    }
  }
}
