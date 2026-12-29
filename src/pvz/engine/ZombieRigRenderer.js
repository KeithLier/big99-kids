import atlasManifest from '../config/atlasManifest.json'

const spriteVariantCache = new Map()

/**
 * 预烘焙离屏染色精灵表（冰冻蓝 / 受击闪白 / 爆炸红坚果 / 产阳光暖光）
 * 彻底替代每帧高频的 Canvas 2D ctx.filter，兼容 Safari/iPad 且大波僵尸同屏稳定 60fps
 */
export function getTintedSprite(assets, assetKey, variant) {
  const baseImg = assets.get(assetKey)
  if (!baseImg || !variant || typeof document === 'undefined') return baseImg

  const cacheKey = `${assetKey}:${variant}`
  const cached = spriteVariantCache.get(cacheKey)
  if (cached) return cached

  const w = baseImg.naturalWidth || baseImg.width
  const h = baseImg.naturalHeight || baseImg.height
  if (!w || !h) return baseImg

  const off = document.createElement('canvas')
  off.width = w
  off.height = h
  const octx = off.getContext('2d')
  if (!octx) return baseImg

  octx.drawImage(baseImg, 0, 0, w, h)
  octx.globalCompositeOperation = 'source-atop'
  if (variant === 'flash') {
    octx.fillStyle = 'rgba(255, 255, 255, 0.44)'
  } else if (variant === 'ice') {
    octx.fillStyle = 'rgba(56, 189, 248, 0.42)'
  } else if (variant === 'red_nut') {
    octx.fillStyle = 'rgba(239, 68, 68, 0.52)'
  } else if (variant === 'red_nut_bright') {
    octx.fillStyle = 'rgba(252, 165, 165, 0.56)'
  } else if (variant === 'sun_glow') {
    octx.fillStyle = 'rgba(253, 224, 71, 0.32)'
  } else if (variant === 'boss_olive') {
    octx.fillStyle = 'rgba(77, 124, 15, 0.28)'
  }
  octx.fillRect(0, 0, w, h)
  octx.globalCompositeOperation = 'source-over'

  spriteVariantCache.set(cacheKey, off)
  return off
}

function drawPart(ctx, sheet, rect, dx, dy, scale = 1, rot = 0, pivotX = 0.5, pivotY = 0.5) {
  if (!sheet || !rect) return
  ctx.save()
  ctx.translate(dx, dy)
  if (rot) ctx.rotate(rot)
  const dw = rect.w * scale
  const dh = rect.h * scale
  ctx.drawImage(
    sheet,
    rect.x,
    rect.y,
    rect.w,
    rect.h,
    -dw * pivotX,
    -dh * pivotY,
    dw,
    dh
  )
  ctx.restore()
}

function drawNewspaperShield(ctx, bob, armWave, damageRatio) {
  ctx.save()
  ctx.translate(-26, -64 - bob)
  ctx.rotate(-0.14 + armWave * 0.25)

  ctx.fillStyle = '#f8fafc'
  ctx.strokeStyle = '#64748b'
  ctx.lineWidth = 2
  ctx.fillRect(-16, -24, 32, 42)
  ctx.strokeRect(-16, -24, 32, 42)

  ctx.fillStyle = '#1e293b'
  ctx.fillRect(-12, -20, 24, 5)
  ctx.fillStyle = '#94a3b8'
  ctx.fillRect(-12, -11, 11, 11)
  ctx.fillRect(2, -11, 10, 3)
  ctx.fillRect(2, -5, 10, 3)
  ctx.fillRect(-12, 4, 24, 3)
  ctx.fillRect(-12, 10, 20, 3)

  if (damageRatio < 0.55) {
    ctx.strokeStyle = '#475569'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-16, -4)
    ctx.lineTo(-4, 2)
    ctx.lineTo(-10, 12)
    ctx.stroke()
  }
  ctx.restore()
}

function drawScreenDoorShield(ctx, bob, armWave, damageRatio) {
  ctx.save()
  ctx.translate(-28, -54 - bob)
  ctx.rotate(-0.08 + armWave * 0.16)

  ctx.fillStyle = 'rgba(148, 163, 184, 0.72)'
  ctx.strokeStyle = '#334155'
  ctx.lineWidth = 3.5
  ctx.fillRect(-14, -42, 28, 76)
  ctx.strokeRect(-14, -42, 28, 76)

  ctx.strokeStyle = '#475569'
  ctx.lineWidth = 1.4
  for (let y = -34; y <= 26; y += 10) {
    ctx.beginPath()
    ctx.moveTo(-12, y)
    ctx.lineTo(12, y)
    ctx.stroke()
  }
  for (let x = -6; x <= 6; x += 6) {
    ctx.beginPath()
    ctx.moveTo(x, -40)
    ctx.lineTo(x, 32)
    ctx.stroke()
  }

  ctx.fillStyle = '#facc15'
  ctx.fillRect(6, -6, 4, 12)

  if (damageRatio < 0.6) {
    ctx.strokeStyle = '#0f172a'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(-10, -18)
    ctx.lineTo(4, -6)
    ctx.lineTo(-6, 10)
    ctx.stroke()
  }
  ctx.restore()
}

function drawKnightHelmet(ctx, bob, eatBob, damageRatio) {
  ctx.save()
  ctx.translate(-3, -104 - bob)
  ctx.rotate(-0.04 + eatBob * 0.3)

  // 猩红羽冠
  ctx.fillStyle = '#dc2626'
  ctx.beginPath()
  ctx.moveTo(-6, -18)
  ctx.quadraticCurveTo(10, -40, 26, -24)
  ctx.quadraticCurveTo(14, -18, 6, -14)
  ctx.closePath()
  ctx.fill()

  // 黑铁骑士桶盔（使用标准 arcTo 兼容 Safari 14+）
  ctx.fillStyle = '#334155'
  ctx.strokeStyle = '#0f172a'
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.moveTo(-10, -18)
  ctx.lineTo(10, -18)
  ctx.arcTo(24, -18, 24, -4, 14)
  ctx.lineTo(24, 18)
  ctx.arcTo(24, 24, 18, 24, 6)
  ctx.lineTo(-18, 24)
  ctx.arcTo(-24, 24, -24, 18, 6)
  ctx.lineTo(-24, -4)
  ctx.arcTo(-24, -18, -10, -18, 14)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // 精钢反光高光条
  ctx.fillStyle = 'rgba(226, 232, 240, 0.35)'
  ctx.fillRect(-16, -14, 8, 34)

  // T 形面甲窥视缝
  ctx.fillStyle = '#020617'
  ctx.fillRect(-20, -2, 30, 6)
  ctx.fillRect(-8, -2, 6, 20)

  // 受损裂痕
  if (damageRatio < 0.55) {
    ctx.strokeStyle = '#e2e8f0'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-18, -14)
    ctx.lineTo(-4, -2)
    ctx.lineTo(-10, 12)
    ctx.stroke()
  }
  ctx.restore()
}

function drawJackBoxProps(ctx, bob, animPhase, urgent) {
  // 小丑双角帽
  ctx.save()
  ctx.translate(-5, -112 - bob)
  ctx.fillStyle = '#7c3aed'
  ctx.beginPath()
  ctx.moveTo(-22, 2)
  ctx.quadraticCurveTo(-18, -22, -2, -6)
  ctx.quadraticCurveTo(16, -24, 24, 2)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#facc15'
  ctx.beginPath()
  ctx.arc(-18, -14, 4, 0, Math.PI * 2)
  ctx.arc(20, -14, 4, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // 手持发条惊吓魔盒（临爆时剧烈抖动闪红警示）
  ctx.save()
  const shake = urgent ? Math.sin(animPhase * 9) * 4 : Math.sin(animPhase * 2) * 1.2
  ctx.translate(-24 + shake, -58 - bob)
  ctx.fillStyle = urgent && Math.sin(animPhase * 12) > 0 ? '#ef4444' : '#f59e0b'
  ctx.strokeStyle = '#7c2d12'
  ctx.lineWidth = 2.4
  ctx.fillRect(-14, -14, 28, 26)
  ctx.strokeRect(-14, -14, 28, 26)
  ctx.fillStyle = '#fef08a'
  ctx.font = '900 14px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(urgent ? '!' : '?', 0, 5)
  ctx.restore()
}

function drawGargantuarExtras(ctx, bob, smashAnim, hasImpOnBack) {
  // 巨型电线杆重锤（挥砸时向下猛劈）
  ctx.save()
  ctx.translate(14, -76 - bob)
  const swingRot = smashAnim > 0 ? -1.45 * Math.sin(smashAnim * Math.PI) : 0.35
  ctx.rotate(swingRot)
  ctx.fillStyle = '#78350f'
  ctx.strokeStyle = '#451a03'
  ctx.lineWidth = 3
  ctx.fillRect(-8, -74, 16, 86)
  ctx.strokeRect(-8, -74, 16, 86)
  // 顶部警示横木与铁钉
  ctx.fillStyle = '#facc15'
  ctx.fillRect(-20, -68, 40, 12)
  ctx.strokeRect(-20, -68, 40, 12)
  ctx.restore()

  // 背上趴着待投掷的小鬼僵尸
  if (hasImpOnBack) {
    ctx.save()
    ctx.translate(22, -88 - bob)
    ctx.fillStyle = '#84cc16'
    ctx.strokeStyle = '#365314'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(0, 0, 12, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#9333ea'
    ctx.fillRect(-11, -10, 22, 5)
    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.arc(-4, -1, 2.2, 0, Math.PI * 2)
    ctx.arc(3, -1, 2.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}

export function drawZombieRig(ctx, assets, z, groundY) {
  const shadow = assets.get('pot_shadow')
  const isBoss = Boolean(z.isBoss)
  const isFootballRig = z.type === 'football' || isBoss
  const isImp = z.type === 'imp'
  const sheetKey = isFootballRig ? 'sheet_zombie_football' : 'sheet_zombie_basic'
  const variant =
    z.hitFlash > 0 ? 'flash' : z.slowTimer > 0 ? 'ice' : isBoss ? 'boss_olive' : null
  const sheet = getTintedSprite(assets, sheetKey, variant)
  const parts = isFootballRig
    ? atlasManifest.zombie_football.parts
    : atlasManifest.zombie_tutorial_flag.parts

  // 撑杆跳空中腾跃高度
  const vaultLift = z.vaulting ? Math.sin(z.vaultProgress * Math.PI) * 76 : 0
  const vaultSpin = z.vaulting ? -Math.sin(z.vaultProgress * Math.PI) * 0.45 : 0

  // 倒地渐隐
  const deathProgress = z.dying ? 1 - Math.max(0, z.deathTimer / 0.55) : 0
  const deathAngle = deathProgress * 1.45
  const alpha = z.dying ? Math.max(0, 1 - deathProgress * 1.15) : 1

  ctx.save()
  ctx.globalAlpha = alpha

  // 原版地面投影
  if (shadow) {
    ctx.globalAlpha = alpha * 0.55
    const sw = isBoss ? 92 : isImp ? 42 : 60
    const sh = isBoss ? 30 : isImp ? 16 : 22
    ctx.drawImage(shadow, z.x - sw / 2, groundY - sh * 0.55, sw, sh)
    ctx.globalAlpha = alpha
  }

  ctx.translate(z.x, groundY - vaultLift)
  if (deathAngle) {
    ctx.translate(8, 0)
    ctx.rotate(deathAngle)
    ctx.translate(-8, 0)
  } else if (vaultSpin) {
    ctx.rotate(vaultSpin)
  }

  if (isImp) {
    ctx.scale(0.62, 0.62)
  } else if (isBoss) {
    ctx.scale(1.32, 1.32)
  }

  const walk = Math.sin(z.animPhase * (isImp ? 1.45 : isBoss ? 0.72 : 1))
  const bob = Math.abs(Math.cos(z.animPhase * (isImp ? 1.45 : isBoss ? 0.72 : 1))) * (isImp ? 5 : 3.5)
  const eatBob = z.eating ? Math.sin(z.animPhase * 1.7) * 0.16 : 0
  const armWave = z.eating ? Math.sin(z.animPhase * 2) * 0.35 : walk * 0.18

  if (isFootballRig) {
    const s = 0.58
    // 巨人 Boss 巨棒与背上小鬼（绘制在躯干后方与肩头）
    if (isBoss) {
      drawGargantuarExtras(ctx, bob, z.smashAnim || 0, z.hasImpOnBack)
    }

    // 后腿
    drawPart(ctx, sheet, parts.legBack, 6 + walk * 5, -24, s, -walk * 0.25, 0.5, 0.2)
    drawPart(ctx, sheet, parts.shoe, 4 + walk * 7, -6, s, 0)

    // 后手
    drawPart(ctx, sheet, parts.armGlove, -18, -56 - bob, s, 0.75 + armWave, 0.5, 0.15)

    // 宽大护肩躯干
    drawPart(ctx, sheet, parts.jersey, 2, -46 - bob, s, walk * 0.04)
    drawPart(ctx, sheet, parts.shoulderPad, 0, -68 - bob, s, walk * 0.05)

    // 前腿
    drawPart(ctx, sheet, parts.legFront, -4 - walk * 5, -25, s, walk * 0.28, 0.5, 0.2)
    drawPart(ctx, sheet, parts.shoe, -8 - walk * 7, -5, s, 0)

    // 头部与张合下巴
    drawPart(ctx, sheet, parts.jaw, -8, -74 - bob + (z.eating ? Math.abs(Math.sin(z.animPhase * 2)) * 5 : 1), s, eatBob)
    drawPart(ctx, sheet, parts.head, -5, -90 - bob, s, -0.05 + eatBob * 0.6)

    // 橄榄球头盔（巨人不戴橄榄球头盔，显露霸气本体头颅）
    if (!isBoss && z.armorHp > 0) {
      const ratio = z.armorHp / Math.max(1, z.maxArmorHp)
      if (ratio > 0.45) {
        drawPart(ctx, sheet, parts.helmet, -5, -93 - bob, s * 0.96, -0.04 + eatBob * 0.4)
      } else {
        drawPart(ctx, sheet, parts.helmetDamaged, -4, -104 - bob, s * 1.02, 0.08)
      }
    }

    // 前红手套臂
    drawPart(ctx, sheet, parts.armGlove, -6, -54 - bob, s, 0.92 - armWave, 0.5, 0.15)
  } else {
    const s = 0.74
    const lostArm = z.bodyHp <= z.maxBodyHp * 0.5

    // 后腿
    drawPart(ctx, sheet, parts.thigh, 7 + walk * 4, -27, s, -walk * 0.26, 0.5, 0.15)
    drawPart(ctx, sheet, parts.shin, 8 + walk * 6, -15, s, -walk * 0.15, 0.5, 0.15)
    drawPart(ctx, sheet, parts.shoe, 3 + walk * 7, -4, s * 0.85, 0)

    // 后手臂
    drawPart(ctx, sheet, parts.upperArmBack, -8, -58 - bob, s, 0.7 + armWave * 0.7, 0.5, 0.1)
    drawPart(ctx, sheet, parts.forearmHand, -22, -52 - bob, s, 0.3 + armWave, 0.7, 0.5)

    // 棕色西装红白条纹领带躯干
    drawPart(ctx, sheet, parts.torso, 2, -54 - bob, s, walk * 0.05 - 0.04)

    // 黑铁骑士金属肩甲
    if (z.type === 'knight') {
      ctx.save()
      ctx.fillStyle = '#475569'
      ctx.strokeStyle = '#0f172a'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(-6, -68 - bob, 14, Math.PI, 0)
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }

    // 前腿
    drawPart(ctx, sheet, parts.thigh, -3 - walk * 4, -28, s, walk * 0.28, 0.5, 0.15)
    drawPart(ctx, sheet, parts.shin, -4 - walk * 6, -15, s, walk * 0.18, 0.5, 0.15)
    drawPart(ctx, sheet, parts.shoe, -9 - walk * 7, -3, s * 0.85, 0)

    // 撑杆跳僵尸的运动撑杆（起跳前手持斜杆）
    if (z.hasPole && !z.vaulting) {
      ctx.save()
      ctx.strokeStyle = '#cbd5e1'
      ctx.lineWidth = 4.5
      ctx.beginPath()
      ctx.moveTo(-48, -30 - bob)
      ctx.lineTo(36, -68 - bob)
      ctx.stroke()
      ctx.strokeStyle = '#ef4444'
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.moveTo(-48, -30 - bob)
      ctx.lineTo(-36, -35 - bob)
      ctx.stroke()
      ctx.restore()
    }

    // 僵尸头与啃咬开合下巴
    drawPart(ctx, sheet, parts.jaw, -8, -77 - bob + (z.eating ? Math.abs(Math.sin(z.animPhase * 2.2)) * 5 : 1), s, eatBob)
    drawPart(ctx, sheet, parts.head, -5, -94 - bob, s, -0.04 + eatBob * 0.5)

    // 撑杆跳红色发带标识
    if (z.type === 'polevaulter') {
      ctx.save()
      ctx.fillStyle = '#dc2626'
      ctx.fillRect(-26, -108 - bob, 44, 7)
      ctx.restore()
    }

    // 小鬼僵尸紫色海盗头巾标识
    if (isImp) {
      ctx.save()
      ctx.fillStyle = '#9333ea'
      ctx.fillRect(-28, -112 - bob, 48, 10)
      ctx.fillStyle = '#facc15'
      ctx.fillRect(-26, -107 - bob, 44, 3)
      ctx.restore()
    }

    // 读报僵尸眼镜与破报暴走红怒号
    if (z.type === 'newspaper') {
      ctx.save()
      ctx.strokeStyle = '#334155'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(-16, -94 - bob, 6, 0, Math.PI * 2)
      ctx.stroke()
      if (z.enraged) {
        ctx.fillStyle = '#ef4444'
        ctx.font = '900 18px sans-serif'
        ctx.fillText('💢', -6, -124 - bob)
      }
      ctx.restore()
    }

    // 防具头盔（路障 / 铁桶 / 黑铁骑士）
    if (z.armorHp > 0 && z.armorType === 'cone') {
      const ratio = z.armorHp / Math.max(1, z.maxArmorHp)
      const conePart = ratio > 0.66 ? parts.cone1 : ratio > 0.33 ? parts.cone2 : parts.cone3
      drawPart(ctx, sheet, conePart, -1, -124 - bob, s * 0.92, -0.06 + eatBob * 0.35)
    } else if (z.armorHp > 0 && z.armorType === 'bucket') {
      const ratio = z.armorHp / Math.max(1, z.maxArmorHp)
      const bucketPart = ratio > 0.66 ? parts.bucket1 : ratio > 0.33 ? parts.bucket2 : parts.bucket3
      drawPart(ctx, sheet, bucketPart, -2, -112 - bob, s * 0.88, -0.08 + eatBob * 0.35)
    } else if (z.armorHp > 0 && z.armorType === 'knight') {
      drawKnightHelmet(ctx, bob, eatBob, z.armorHp / Math.max(1, z.maxArmorHp))
    }

    // 旗帜僵尸高举原版木杆与大脑红旗
    if (z.hasFlag) {
      const flagSway = Math.sin(z.animPhase * 1.2) * 0.08
      drawPart(ctx, sheet, parts.flagPole, -24, -100 - bob, s * 0.72, -0.14 + flagSway, 0.5, 0.85)
      drawPart(ctx, sheet, parts.flagCloth, -52, -142 - bob, s * 0.66, flagSway * 1.4, 0.8, 0.5)
    }

    // 前手臂（半血断臂露骨还原原版经典反馈！）
    if (lostArm) {
      drawPart(ctx, sheet, parts.upperArmBroken, 6, -54 - bob, s, 0.45, 0.5, 0.1)
    } else {
      drawPart(ctx, sheet, parts.upperArmFront, 4, -56 - bob, s, 0.85 - armWave, 0.5, 0.1)
      drawPart(ctx, sheet, parts.forearmFront, -12, -48 - bob, s, 0.55 - armWave * 0.8, 0.5, 0.2)
    }

    // 手持护盾与小丑魔盒绘制在最前方
    if (z.armorHp > 0 && z.armorType === 'newspaper') {
      drawNewspaperShield(ctx, bob, armWave, z.armorHp / Math.max(1, z.maxArmorHp))
    } else if (z.armorHp > 0 && z.armorType === 'screendoor') {
      drawScreenDoorShield(ctx, bob, armWave, z.armorHp / Math.max(1, z.maxArmorHp))
    } else if (z.type === 'jackbox') {
      drawJackBoxProps(ctx, bob, z.animPhase, z.hasJackBox && z.jackBoxTimer > 0 && z.jackBoxTimer < 4.0)
    }
  }

  // 紧凑血条（Boss 始终显示霸气金红血条，普通/精英僵尸受伤后显示）
  const totalMax = z.maxBodyHp + z.maxArmorHp
  const totalCur = z.bodyHp + z.armorHp
  if (!z.dying && (isBoss || totalCur < totalMax)) {
    const barW = isBoss ? 68 : 46
    const barH = isBoss ? 7 : 5
    const barY = isBoss ? -128 - bob : -138 - bob
    const ratio = Math.max(0, totalCur / totalMax)
    if (isBoss) {
      ctx.font = '900 10px sans-serif'
      ctx.fillStyle = '#fef08a'
      ctx.textAlign = 'center'
      ctx.fillText('👑 巨人 BOSS', 0, barY - 4)
    }
    ctx.fillStyle = 'rgba(15, 23, 42, 0.7)'
    ctx.fillRect(-barW / 2, barY, barW, barH)
    ctx.fillStyle = isBoss ? '#ef4444' : z.armorHp > 0 ? '#f59e0b' : ratio > 0.4 ? '#22c55e' : '#ef4444'
    ctx.fillRect(-barW / 2, barY, barW * ratio, barH)
  }

  ctx.restore()
}

export function drawDebrisItem(ctx, assets, d) {
  ctx.save()
  ctx.globalAlpha = Math.max(0, d.life / d.maxLife)

  if (d.kind === 'newspaper') {
    ctx.translate(d.x, d.y)
    ctx.rotate(d.rot)
    ctx.fillStyle = '#f8fafc'
    ctx.strokeStyle = '#64748b'
    ctx.lineWidth = 1.5
    ctx.fillRect(-14, -18, 28, 36)
    ctx.strokeRect(-14, -18, 28, 36)
    ctx.fillStyle = '#475569'
    ctx.fillRect(-10, -13, 20, 4)
    ctx.fillRect(-10, -5, 16, 3)
    ctx.restore()
    return
  }

  if (d.kind === 'screendoor') {
    ctx.translate(d.x, d.y)
    ctx.rotate(d.rot)
    ctx.fillStyle = 'rgba(148, 163, 184, 0.85)'
    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 3
    ctx.fillRect(-12, -28, 24, 56)
    ctx.strokeRect(-12, -28, 24, 56)
    ctx.restore()
    return
  }

  if (d.kind === 'knight') {
    ctx.translate(d.x, d.y)
    ctx.rotate(d.rot)
    ctx.fillStyle = '#334155'
    ctx.strokeStyle = '#0f172a'
    ctx.lineWidth = 2.5
    ctx.fillRect(-16, -14, 32, 28)
    ctx.strokeRect(-16, -14, 32, 28)
    ctx.fillStyle = '#dc2626'
    ctx.fillRect(-4, -22, 16, 8)
    ctx.restore()
    return
  }

  const isFootball = d.kind === 'football'
  const sheet = assets.get(isFootball ? 'sheet_zombie_football' : 'sheet_zombie_basic')
  const part =
    d.kind === 'cone'
      ? atlasManifest.zombie_tutorial_flag.parts.cone3
      : d.kind === 'bucket'
        ? atlasManifest.zombie_tutorial_flag.parts.bucket3
        : atlasManifest.zombie_football.parts.helmetDamaged

  drawPart(ctx, sheet, part, d.x, d.y, 0.65, d.rot)
  ctx.restore()
}
