import atlasManifest from '../config/atlasManifest.json'
import { PLANTS_CONFIG } from '../config/plants.js'
import { getPvzThemeById } from '../config/assets.js'
import {
  CANVAS_W,
  CANVAS_H,
  LAWN_ROWS,
  LAWN_COLS,
  LAWN_LEFT,
  LAWN_TOP,
  LAWN_BOTTOM,
  CELL_W,
  CELL_H,
  cellToCenter
} from './GameEngine.js'
import { drawZombieRig, drawDebrisItem, getTintedSprite } from './ZombieRigRenderer.js'

export class PvzRenderer {
  constructor(assets) {
    this.assets = assets
    this.bgCacheKey = null
    this.bgCanvas = null

    // 预分配每行实体分桶，避免 60fps 渲染循环内频繁 filter/find 分配临时数组触发 GC
    this.rowPlants = Array.from({ length: LAWN_ROWS }, () => [])
    this.rowNuts = Array.from({ length: LAWN_ROWS }, () => [])
    this.rowZombies = Array.from({ length: LAWN_ROWS }, () => [])
    this.rowProjectiles = Array.from({ length: LAWN_ROWS }, () => [])
    this.rowMowers = new Array(LAWN_ROWS).fill(null)
  }

  getTheme(themeId) {
    return getPvzThemeById(themeId)
  }

  /**
   * 将 8 大主题原版场景图无缝扩展为标准 5x9 经典草坪底图并缓存到离屏 Canvas
   * 支持美国小镇、城市公路、月夜星光、金秋落日、埃及金字塔、阿拉伯大漠、海盗甲板与狂野西部
   */
  ensureBackgroundCanvas(themeId, activeRows) {
    const key = `${themeId}:${activeRows.join(',')}`
    if (this.bgCacheKey === key && this.bgCanvas) return this.bgCanvas

    const theme = this.getTheme(themeId)
    const sceneImg = this.assets.get(theme.sceneKey)
    if (!sceneImg || typeof document === 'undefined') return null

    const off = document.createElement('canvas')
    off.width = CANVAS_W
    off.height = CANVAS_H
    const octx = off.getContext('2d')

    // 1. 绘制原版整张背景（保留四周门廊、路障、宫殿、蛇筐、船锚、仙人掌等独特场景元素）
    octx.drawImage(sceneImg, 0, 0, CANVAS_W, CANVAS_H)

    // 2. 在中间草坪区（5x9）使用对应场景的地砖区块无缝重铺 5 行棋盘格
    const samples = theme.tileSamples || {
      light: { sx: 185, sy: 148, sw: 96, sh: 136 },
      dark: { sx: 295, sy: 148, sw: 96, sh: 136 }
    }

    for (let r = 0; r < LAWN_ROWS; r++) {
      const active = activeRows.includes(r)
      for (let c = 0; c < LAWN_COLS; c++) {
        const dx = LAWN_LEFT + c * CELL_W
        const dy = LAWN_TOP + r * CELL_H
        const isEven = (r + c) % 2 === 0

        let sample = isEven ? samples.light : samples.dark
        if (theme.bridgeSplitCol !== undefined && c >= theme.bridgeSplitCol && samples.bridgeLight) {
          sample = isEven ? samples.bridgeLight : samples.bridgeDark
        }

        octx.save()
        if (active) {
          octx.drawImage(sceneImg, sample.sx, sample.sy, sample.sw, sample.sh, dx, dy, CELL_W, CELL_H)
          octx.fillStyle = isEven ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)'
          octx.fillRect(dx, dy, CELL_W, CELL_H)
        } else {
          // 未开放行叠加主题匹配的荒地/警戒遮罩
          octx.fillStyle = theme.chalkGrid ? (isEven ? '#475569' : '#334155') : isEven ? '#8c6d46' : '#7d603c'
          octx.fillRect(dx, dy, CELL_W, CELL_H)
          octx.fillStyle = 'rgba(0, 0, 0, 0.14)'
          octx.fillRect(dx, dy, CELL_W, 4)
        }
        octx.restore()
      }
    }

    // 城市公路主题：叠加经典街头白粉笔格子线
    if (theme.chalkGrid) {
      octx.save()
      octx.strokeStyle = 'rgba(255, 255, 255, 0.36)'
      octx.lineWidth = 2
      octx.setLineDash([7, 5])
      for (let r = 0; r <= LAWN_ROWS; r++) {
        const y = LAWN_TOP + r * CELL_H
        octx.beginPath()
        octx.moveTo(LAWN_LEFT, y)
        octx.lineTo(LAWN_LEFT + LAWN_COLS * CELL_W, y)
        octx.stroke()
      }
      for (let c = 0; c <= LAWN_COLS; c++) {
        const x = LAWN_LEFT + c * CELL_W
        octx.beginPath()
        octx.moveTo(x, LAWN_TOP)
        octx.lineTo(x, LAWN_BOTTOM)
        octx.stroke()
      }
      octx.restore()
    }

    // 3. 特色大气环境光效（离线一次性烘焙，0 运行帧开销）
    if (theme.atmosphere === 'night') {
      octx.save()
      const nightGrad = octx.createLinearGradient(0, 0, 0, CANVAS_H)
      nightGrad.addColorStop(0, 'rgba(15, 23, 66, 0.56)')
      nightGrad.addColorStop(0.55, 'rgba(30, 41, 88, 0.42)')
      nightGrad.addColorStop(1, 'rgba(15, 23, 54, 0.54)')
      octx.fillStyle = nightGrad
      octx.fillRect(0, 0, CANVAS_W, CANVAS_H)

      // 右上角弯月与点点星光
      octx.fillStyle = '#fef08a'
      octx.beginPath()
      octx.arc(1145, 54, 24, 0, Math.PI * 2)
      octx.fill()
      octx.fillStyle = 'rgba(22, 32, 74, 0.92)'
      octx.beginPath()
      octx.arc(1155, 48, 21, 0, Math.PI * 2)
      octx.fill()

      const stars = [
        [240, 26, 2.5], [380, 42, 2], [520, 22, 3], [670, 38, 2],
        [810, 24, 2.5], [960, 44, 2], [1055, 28, 3], [1220, 36, 2]
      ]
      octx.fillStyle = 'rgba(254, 249, 195, 0.88)'
      for (const [sx, sy, sr] of stars) {
        octx.beginPath()
        octx.arc(sx, sy, sr, 0, Math.PI * 2)
        octx.fill()
      }
      octx.restore()
    } else if (theme.atmosphere === 'sunset') {
      octx.save()
      const sunGrad = octx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H)
      sunGrad.addColorStop(0, 'rgba(251, 146, 60, 0.24)')
      sunGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.16)')
      sunGrad.addColorStop(1, 'rgba(194, 65, 12, 0.24)')
      octx.fillStyle = sunGrad
      octx.fillRect(0, 0, CANVAS_W, CANVAS_H)

      // 柔和落日光斑
      const halo = octx.createRadialGradient(1120, 56, 10, 1120, 56, 160)
      halo.addColorStop(0, 'rgba(254, 240, 138, 0.55)')
      halo.addColorStop(1, 'rgba(251, 146, 60, 0)')
      octx.fillStyle = halo
      octx.fillRect(940, 0, 340, 220)
      octx.restore()
    }

    // 柔和草坪边缘镶边，与原图四周自然融合
    octx.strokeStyle = theme.atmosphere === 'night' ? 'rgba(147, 197, 253, 0.25)' : 'rgba(20, 45, 10, 0.35)'
    octx.lineWidth = 3
    octx.strokeRect(LAWN_LEFT, LAWN_TOP, LAWN_COLS * CELL_W, LAWN_ROWS * CELL_H)

    this.bgCacheKey = key
    this.bgCanvas = off
    return off
  }

  render(
    ctx,
    engine,
    { themeId = 'town', hoverCell = null, selectedPlant = null, selectedConveyorUid = null, shovelMode = false } = {}
  ) {
    const theme = this.getTheme(themeId)
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H)

    // 1. 绘制原版高清背景草坪
    const bg = this.ensureBackgroundCanvas(themeId, engine.level.activeRows)
    if (bg) {
      ctx.drawImage(bg, 0, 0, CANVAS_W, CANVAS_H)
    } else {
      ctx.fillStyle = '#4d7c0f'
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
    }

    // 1-5 坚果保龄球投掷红线（第 3 列右侧）
    if (engine.level.mode === 'bowling') {
      const lineX = LAWN_LEFT + 3 * CELL_W
      ctx.save()
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.9)'
      ctx.lineWidth = 5
      ctx.setLineDash([12, 8])
      ctx.beginPath()
      ctx.moveTo(lineX, LAWN_TOP)
      ctx.lineTo(lineX, LAWN_BOTTOM)
      ctx.stroke()
      ctx.restore()
    }

    // 2. 放置/铲除悬停格子高亮与原版植物半透明预览
    if (hoverCell && (selectedPlant || shovelMode)) {
      const hx = LAWN_LEFT + hoverCell.col * CELL_W
      const hy = LAWN_TOP + hoverCell.row * CELL_H
      const valid = shovelMode
        ? Boolean(engine.getPlantAt(hoverCell.row, hoverCell.col))
        : engine.canPlantAt(selectedPlant, hoverCell.row, hoverCell.col, selectedConveyorUid).ok

      ctx.save()
      ctx.fillStyle = shovelMode
        ? valid
          ? 'rgba(239, 68, 68, 0.34)'
          : 'rgba(148, 163, 184, 0.18)'
        : valid
          ? 'rgba(255, 255, 255, 0.28)'
          : 'rgba(239, 68, 68, 0.28)'
      ctx.fillRect(hx, hy, CELL_W, CELL_H)
      ctx.strokeStyle = valid ? (shovelMode ? '#ef4444' : '#fef08a') : '#ef4444'
      ctx.lineWidth = 3
      ctx.strokeRect(hx + 2, hy + 2, CELL_W - 4, CELL_H - 4)

      if (selectedPlant && valid) {
        const previewImg =
          selectedPlant === 'bowling_explode'
            ? getTintedSprite(this.assets, 'plant_wallnut', 'red_nut')
            : this.assets.get(PLANTS_CONFIG[selectedPlant]?.imageKey)
        if (previewImg) {
          ctx.globalAlpha = 0.58
          ctx.drawImage(previewImg, hx + 10, hy - 8, CELL_W - 20, CELL_H + 6)
        }
      }
      ctx.restore()
    }

    // 3. 单趟线性分桶后逐行绘制（零临时数组分配，保证上行在后、下行在前的透视遮挡）
    for (let r = 0; r < LAWN_ROWS; r++) {
      this.rowPlants[r].length = 0
      this.rowNuts[r].length = 0
      this.rowZombies[r].length = 0
      this.rowProjectiles[r].length = 0
      this.rowMowers[r] = null
    }
    for (const m of engine.mowers) {
      if (m.row >= 0 && m.row < LAWN_ROWS && (!m.used || m.active)) {
        this.rowMowers[m.row] = m
      }
    }
    for (const p of engine.plants) {
      if (p.row >= 0 && p.row < LAWN_ROWS) this.rowPlants[p.row].push(p)
    }
    for (const nut of engine.bowlingNuts) {
      if (nut.row >= 0 && nut.row < LAWN_ROWS) this.rowNuts[nut.row].push(nut)
    }
    for (const z of engine.zombies) {
      if (z.row >= 0 && z.row < LAWN_ROWS) this.rowZombies[z.row].push(z)
    }
    for (const b of engine.projectiles) {
      if (b.row >= 0 && b.row < LAWN_ROWS) this.rowProjectiles[b.row].push(b)
    }

    const mowerImg = this.assets.get(theme.mowerKey)
    for (let row = 0; row < LAWN_ROWS; row++) {
      const groundY = LAWN_TOP + (row + 1) * CELL_H - 12

      // 除草机
      const mower = this.rowMowers[row]
      if (mower) {
        this.drawMower(ctx, mowerImg, mower, groundY, engine.elapsed)
      }

      // 该行植物
      const plantsInRow = this.rowPlants[row]
      for (let i = 0; i < plantsInRow.length; i++) {
        this.drawPlant(ctx, plantsInRow[i], engine.elapsed)
      }

      // 该行保龄球坚果
      const nutsInRow = this.rowNuts[row]
      for (let i = 0; i < nutsInRow.length; i++) {
        this.drawBowlingNut(ctx, nutsInRow[i], engine.elapsed)
      }

      // 该行僵尸（按 X 排序让前排遮挡自然）
      const zombiesInRow = this.rowZombies[row]
      if (zombiesInRow.length > 1) {
        zombiesInRow.sort((a, b) => a.x - b.x)
      }
      for (let i = 0; i < zombiesInRow.length; i++) {
        drawZombieRig(ctx, this.assets, zombiesInRow[i], groundY)
      }

      // 该行豌豆子弹
      const peasInRow = this.rowProjectiles[row]
      for (let i = 0; i < peasInRow.length; i++) {
        this.drawProjectile(ctx, peasInRow[i])
      }
    }

    // 4. 掉落防具物理碎片
    for (const d of engine.debris) {
      drawDebrisItem(ctx, this.assets, d)
    }

    // 5. 爆炸 / 烈焰 / 豌豆溅射 / 飘字特效
    for (const ef of engine.effects) {
      this.drawEffect(ctx, ef)
    }

    // 6. 阳光球（置顶可点击收集）
    for (const s of engine.suns) {
      this.drawSun(ctx, s, engine.elapsed)
    }
  }

  drawMower(ctx, mowerImg, mower, groundY, elapsed) {
    ctx.save()
    const shadow = this.assets.get('pot_shadow')
    if (shadow) {
      ctx.globalAlpha = 0.45
      ctx.drawImage(shadow, mower.x - 30, groundY - 12, 68, 22)
      ctx.globalAlpha = 1
    }
    const shake = mower.active ? Math.sin(elapsed * 42) * 2.5 : 0
    if (mowerImg) {
      ctx.drawImage(mowerImg, mower.x - 36, groundY - 68 + shake, 82, 74)
    } else {
      ctx.fillStyle = '#dc2626'
      ctx.fillRect(mower.x - 24, groundY - 40, 52, 32)
    }
    ctx.restore()
  }

  drawPlant(ctx, p, elapsed) {
    const cfg = PLANTS_CONFIG[p.type]
    const imageKey = cfg?.imageKey
    const variant =
      p.hitFlash > 0
        ? 'flash'
        : p.type === 'sunflower' && p.actionTimer < 1.5
          ? 'sun_glow'
          : null
    const img = imageKey ? getTintedSprite(this.assets, imageKey, variant) : null
    const shadow = this.assets.get('pot_shadow')
    const center = cellToCenter(p.row, p.col)

    let drawX = center.x
    let drawY = center.y + 42

    // 窝瓜起跳重压抛物线
    if (p.jumpState) {
      const t = Math.min(1, p.jumpState.progress)
      drawX = p.jumpState.startX + (p.jumpState.targetX - p.jumpState.startX) * t
      drawY -= Math.sin(t * Math.PI) * 110
    }

    // 脚底投影
    if (shadow) {
      ctx.save()
      ctx.globalAlpha = 0.55
      ctx.drawImage(shadow, drawX - 32, center.y + 28, 64, 22)
      ctx.restore()
    }

    // 向日葵即将产出阳光时的金色光晕圈（无 shadowBlur 开销）
    if (p.type === 'sunflower' && p.actionTimer < 1.5) {
      ctx.save()
      ctx.fillStyle = 'rgba(253, 224, 71, 0.24)'
      ctx.beginPath()
      ctx.arc(center.x, center.y - 6, 40, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    ctx.save()
    ctx.translate(drawX, drawY)

    // 弹性呼吸与状态动效
    const breathe = Math.sin(elapsed * 4.2 + p.uid) * 0.035
    let scaleX = 1 - breathe
    let scaleY = 1 + breathe
    let rot = Math.sin(elapsed * 2.8 + p.uid) * 0.03

    if (p.recoil > 0) {
      scaleX += p.recoil * 0.14
      scaleY -= p.recoil * 0.08
      rot -= p.recoil * 0.12
    }

    if (p.type === 'cherrybomb' || p.type === 'jalapeno') {
      const swell = 1 + (p.age / Math.max(0.1, cfg.fuseTime)) * 0.36
      scaleX *= swell
      scaleY *= swell
      rot = Math.sin(elapsed * 38) * 0.12
    }

    if (p.type === 'potatomine' && !p.armed) {
      // 土豆雷埋伏期缩小半埋土中
      scaleX *= 0.62
      scaleY *= 0.52
    }

    if (p.type === 'chomper' && p.chewingTimer > 0) {
      // 咀嚼时鼓腮蠕动
      const chew = Math.sin(elapsed * 10) * 0.09
      scaleX = 1.06 + chew
      scaleY = 0.94 - chew
    }

    ctx.rotate(rot)
    ctx.scale(scaleX, scaleY)

    const w = 84
    const h = 104
    if (img) {
      ctx.drawImage(img, -w / 2, -h + 4, w, h)
    }

    // 坚果墙受损裂纹阶段反馈
    if (p.type === 'wallnut' && p.hp < p.maxHp * 0.66) {
      ctx.strokeStyle = '#451a03'
      ctx.lineWidth = p.hp < p.maxHp * 0.33 ? 3 : 2
      ctx.beginPath()
      ctx.moveTo(-14, -56)
      ctx.lineTo(-4, -44)
      ctx.lineTo(-10, -34)
      if (p.hp < p.maxHp * 0.33) {
        ctx.moveTo(10, -64)
        ctx.lineTo(4, -48)
        ctx.lineTo(14, -36)
      }
      ctx.stroke()
    }

    // 土豆雷准备/就绪指示红灯
    if (p.type === 'potatomine') {
      const blink = Math.sin(elapsed * (p.armed ? 14 : 4)) > 0
      ctx.fillStyle = p.armed ? (blink ? '#ef4444' : '#fca5a5') : '#94a3b8'
      ctx.beginPath()
      ctx.arc(0, p.armed ? -72 : -44, 6, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.restore()

    // 大嘴花消化进度条
    if (p.type === 'chomper' && p.chewingTimer > 0) {
      const ratio = 1 - p.chewingTimer / cfg.chewDuration
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)'
      ctx.fillRect(center.x - 24, center.y - 44, 48, 6)
      ctx.fillStyle = '#c084fc'
      ctx.fillRect(center.x - 24, center.y - 44, 48 * ratio, 6)
    }

    // 植物低血量提示条
    if (p.hp < p.maxHp * 0.85 && p.type !== 'cherrybomb' && p.type !== 'jalapeno') {
      const ratio = Math.max(0, p.hp / p.maxHp)
      ctx.fillStyle = 'rgba(15, 23, 42, 0.5)'
      ctx.fillRect(center.x - 22, center.y + 36, 44, 4)
      ctx.fillStyle = ratio > 0.4 ? '#22c55e' : '#ef4444'
      ctx.fillRect(center.x - 22, center.y + 36, 44 * ratio, 4)
    }
  }

  drawBowlingNut(ctx, nut, elapsed) {
    const variant = nut.isExplosive
      ? Math.sin(elapsed * 22) > 0
        ? 'red_nut_bright'
        : 'red_nut'
      : null
    const img = getTintedSprite(this.assets, 'plant_wallnut', variant)
    const shadow = this.assets.get('pot_shadow')
    if (shadow) {
      ctx.save()
      ctx.globalAlpha = 0.45
      ctx.drawImage(shadow, nut.x - 28, nut.y + 20, 56, 18)
      ctx.restore()
    }
    if (nut.isExplosive) {
      ctx.save()
      ctx.fillStyle = 'rgba(239, 68, 68, 0.24)'
      ctx.beginPath()
      ctx.arc(nut.x, nut.y, 44, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
    ctx.save()
    ctx.translate(nut.x, nut.y)
    ctx.rotate(nut.rotation)
    if (img) {
      ctx.drawImage(img, -34, -40, 68, 80)
    }
    ctx.restore()
  }

  drawProjectile(ctx, b) {
    if (b.ice) {
      const sheet = this.assets.get('sheet_ice')
      const rect = atlasManifest.hanbingsheshou.parts.icePea
      if (sheet && rect) {
        ctx.save()
        ctx.fillStyle = 'rgba(125, 211, 252, 0.3)'
        ctx.beginPath()
        ctx.arc(b.x, b.y, 18, 0, Math.PI * 2)
        ctx.fill()
        ctx.drawImage(sheet, rect.x, rect.y, rect.w, rect.h, b.x - 16, b.y - 16, 32, 32)
        ctx.restore()
        return
      }
    }
    const peaSheet = this.assets.get('sheet_pea')
    const peaRect = atlasManifest.pea_projectile.parts.pea
    if (peaSheet && peaRect) {
      ctx.drawImage(peaSheet, peaRect.x, peaRect.y, peaRect.w, peaRect.h, b.x - 15, b.y - 14, 30, 28)
    }
  }

  drawEffect(ctx, ef) {
    const progress = 1 - ef.life / ef.maxLife
    ctx.save()

    if (ef.kind === 'pea_splat' || ef.kind === 'ice_splat') {
      const sheet = getTintedSprite(
        this.assets,
        'sheet_splat',
        ef.kind === 'ice_splat' ? 'ice' : null
      )
      const rect = atlasManifest.splat_pea.parts.burst
      ctx.globalAlpha = Math.max(0, 1 - progress)
      if (sheet && rect) {
        const size = 34 + progress * 24
        ctx.drawImage(sheet, rect.x, rect.y, rect.w, rect.h, ef.x - size / 2, ef.y - size / 2, size, size)
      }
    } else if (ef.kind === 'cherry_boom' || ef.kind === 'potato_boom' || ef.kind === 'squash_smash') {
      const maxR = ef.kind === 'cherry_boom' ? 165 : 95
      const r = 24 + progress * maxR
      const grad = ctx.createRadialGradient(ef.x, ef.y, 10, ef.x, ef.y, r)
      grad.addColorStop(0, `rgba(254, 240, 138, ${1 - progress})`)
      grad.addColorStop(0.5, `rgba(249, 115, 22, ${(1 - progress) * 0.85})`)
      grad.addColorStop(1, 'rgba(220, 38, 38, 0)')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(ef.x, ef.y, r, 0, Math.PI * 2)
      ctx.fill()

      ctx.font = '900 32px sans-serif'
      ctx.fillStyle = `rgba(255, 255, 255, ${1 - progress})`
      ctx.strokeStyle = `rgba(185, 28, 28, ${1 - progress})`
      ctx.lineWidth = 6
      ctx.textAlign = 'center'
      const label = ef.kind === 'cherry_boom' ? 'BOOM!' : ef.kind === 'potato_boom' ? 'SPUDOW!' : 'SMASH!'
      ctx.strokeText(label, ef.x, ef.y - progress * 28)
      ctx.fillText(label, ef.x, ef.y - progress * 28)
    } else if (ef.kind === 'row_fire') {
      const alpha = Math.sin(Math.min(1, progress) * Math.PI)
      const grad = ctx.createLinearGradient(LAWN_LEFT, ef.y, LAWN_LEFT, ef.y + CELL_H)
      grad.addColorStop(0, `rgba(254, 240, 138, ${alpha * 0.95})`)
      grad.addColorStop(0.5, `rgba(249, 115, 22, ${alpha * 0.92})`)
      grad.addColorStop(1, `rgba(220, 38, 38, ${alpha * 0.85})`)
      ctx.fillStyle = grad
      ctx.fillRect(LAWN_LEFT - 12, ef.y + 6, LAWN_COLS * CELL_W + 40, CELL_H - 12)
    } else if (ef.kind === 'float_text') {
      ctx.globalAlpha = Math.max(0, 1 - progress)
      ctx.font = '900 22px sans-serif'
      ctx.textAlign = 'center'
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)'
      ctx.lineWidth = 4
      ctx.strokeText(ef.text, ef.x, ef.y)
      ctx.fillStyle = ef.color || '#fde047'
      ctx.fillText(ef.text, ef.x, ef.y)
    }

    ctx.restore()
  }

  drawSun(ctx, s, elapsed) {
    const pulse = 1 + Math.sin(s.bobPhase) * 0.08
    const iceSheet = this.assets.get('sheet_ice')
    const burstRect = atlasManifest.hanbingsheshou.parts.sunBurst

    ctx.save()
    ctx.translate(s.x, s.y)

    // 原版星芒旋转外光环
    if (iceSheet && burstRect) {
      ctx.save()
      ctx.rotate(elapsed * 1.1 + s.uid)
      ctx.globalAlpha = 0.85
      const glowSize = 72 * pulse
      ctx.drawImage(
        iceSheet,
        burstRect.x,
        burstRect.y,
        burstRect.w,
        burstRect.h,
        -glowSize / 2,
        -glowSize / 2,
        glowSize,
        glowSize
      )
      ctx.restore()
    }

    // 饱满金色核心太阳
    const grad = ctx.createRadialGradient(-4, -4, 4, 0, 0, 24 * pulse)
    grad.addColorStop(0, '#fef9c3')
    grad.addColorStop(0.55, '#facc15')
    grad.addColorStop(1, '#f59e0b')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(0, 0, 22 * pulse, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#fffbeb'
    ctx.lineWidth = 2.5
    ctx.stroke()

    ctx.font = '900 13px sans-serif'
    ctx.fillStyle = '#92400e'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(`+${s.value}`, 0, 1)

    ctx.restore()
  }
}
