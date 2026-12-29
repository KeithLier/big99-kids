import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { PVZ_THEMES, listAllRequiredPvzFiles } from '../src/pvz/config/assets.js'
import { PVZ_LEVELS } from '../src/pvz/config/levels.js'
import { PLANTS_CONFIG } from '../src/pvz/config/plants.js'
import { ZOMBIES_CONFIG } from '../src/pvz/config/zombies.js'
import { GameEngine, LAWN_LEFT, CELL_W, cellToCenter, computeFittedStageSize } from '../src/pvz/engine/GameEngine.js'
import { PvzAudioManager } from '../src/pvz/engine/PvzAudio.js'

test('8 大场景与全部原版素材文件完整存在，10 个关卡波次与僵尸数量充实且合法', () => {
  assert.equal(PVZ_THEMES.length, 8, '应包含 8 大战场主题场景')
  const themeIds = new Set(PVZ_THEMES.map(t => t.id))

  // 验证所有声明的图片与音频素材文件真实存在于 public/pvz-assets/ 且总体积受控（便于 Git 与 Vercel 快速部署）
  let totalAssetBytes = 0
  for (const relPath of listAllRequiredPvzFiles()) {
    const absPath = path.resolve(process.cwd(), 'public', 'pvz-assets', relPath)
    assert.equal(fs.existsSync(absPath), true, `缺少精简素材文件: public/pvz-assets/${relPath}`)
    totalAssetBytes += fs.statSync(absPath).size
  }
  assert.ok(
    totalAssetBytes < 5 * 1024 * 1024,
    `public/pvz-assets 总体积应小于 5MB，当前 ${(totalAssetBytes / 1048576).toFixed(2)} MB`
  )

  // 防止 .gitignore / .vercelignore 误写无前导斜杠的 pvz/ 导致 src/pvz/ 与 src/components/pvz/ 被忽略
  for (const ignoreFile of ['.gitignore', '.vercelignore']) {
    const absIgnore = path.resolve(process.cwd(), ignoreFile)
    if (fs.existsSync(absIgnore)) {
      const lines = fs.readFileSync(absIgnore, 'utf8').split(/\r?\n/).map(l => l.trim())
      assert.equal(lines.includes('pvz/'), false, `${ignoreFile} 不应包含未锚定根目录的 pvz/，请使用 /pvz/`)
      assert.equal(lines.includes('/pvz/'), true, `${ignoreFile} 应使用 /pvz/ 仅忽略根目录原始素材`)
    }
  }

  assert.equal(Object.keys(ZOMBIES_CONFIG).length, 12, '应包含 12 类经典与高难僵尸')
  assert.equal(PVZ_LEVELS.length, 10)
  assert.deepEqual(PVZ_LEVELS[0].activeRows, [2])
  assert.deepEqual(PVZ_LEVELS[1].activeRows, [1, 2, 3])
  assert.deepEqual(PVZ_LEVELS[3].activeRows, [0, 1, 2, 3, 4])
  assert.equal(PVZ_LEVELS[4].mode, 'bowling')
  assert.equal(PVZ_LEVELS[9].mode, 'conveyor')
  assert.equal(PVZ_LEVELS[9].unlockPlant, 'trophy')

  // 验证 1-1 至 1-10 难度系数与星级单调递增，且前 3 关保持 1.0 轻松适中
  let prevScale = 0
  let prevStars = 0
  for (const lv of PVZ_LEVELS) {
    assert.ok(typeof lv.difficultyScale === 'number' && lv.difficultyScale >= 1, `${lv.code} 缺少合法 difficultyScale`)
    assert.ok(lv.difficultyScale >= prevScale, `${lv.code} 难度系数应不低于前一关`)
    assert.ok(lv.difficultyStars >= prevStars && lv.difficultyStars <= 5, `${lv.code} 难度星级应单调递增且 ≤5`)
    assert.ok(Boolean(lv.difficultyLabel), `${lv.code} 缺少 difficultyLabel`)
    if (lv.id <= 3) {
      assert.equal(lv.difficultyScale, 1.0, `${lv.code} 前 3 关难度系数应保持 1.0`)
    }
    prevScale = lv.difficultyScale
    prevStars = lv.difficultyStars
  }
  assert.ok(PVZ_LEVELS[9].difficultyScale >= 1.35, '第 10 关难度系数应提升至至少 1.35')

  const levelHasType = (lvId, type) =>
    PVZ_LEVELS[lvId - 1].waves.some(w => w.spawns.some(sp => sp.type === type))
  assert.equal(levelHasType(7, 'knight'), true, '1-7 关应登场黑铁骑士僵尸')
  assert.equal(levelHasType(8, 'jackbox'), true, '1-8 关应登场小丑魔盒僵尸')
  assert.equal(levelHasType(9, 'gargantuar'), true, '1-9 关末波应登场伽刚特尔巨人 Boss')
  assert.equal(levelHasType(10, 'gargantuar'), true, '1-10 关应登场伽刚特尔巨人 Boss')

  const usedThemes = new Set()
  for (const lv of PVZ_LEVELS) {
    assert.ok(themeIds.has(lv.defaultThemeId), `${lv.code} 默认场景 ${lv.defaultThemeId} 无效`)
    usedThemes.add(lv.defaultThemeId)
    assert.ok(lv.waves.length >= 9, `${lv.code} 波数应至少 9 波，实际 ${lv.waves.length}`)
    const hugeWaves = lv.waves.filter(w => w.isHugeWave).length
    assert.equal(hugeWaves, lv.flags, `${lv.code} 大波数应与旗帜数一致`)
    assert.equal(Boolean(lv.waves[lv.waves.length - 1].isFinal), true, `${lv.code} 最后一波应标记 isFinal`)

    const totalZombies = lv.waves.reduce((sum, w) => sum + w.spawns.length, 0)
    assert.ok(totalZombies >= 24, `${lv.code} 总僵尸数应充实，实际 ${totalZombies}`)

    for (const w of lv.waves) {
      for (const sp of w.spawns) {
        assert.ok(ZOMBIES_CONFIG[sp.type], `${lv.code} 包含未知僵尸类型 ${sp.type}`)
        if (sp.row !== undefined && sp.row !== null) {
          assert.ok(
            lv.activeRows.includes(sp.row),
            `${lv.code} 刷怪行 ${sp.row} 不在开放行 ${lv.activeRows.join(',')} 内`
          )
        }
      }
    }
  }

  // 确保 10 关冒险自动覆盖全部 8 大场景
  assert.equal(usedThemes.size, 8, '10 关冒险应自动轮换体验全部 8 大场景')
})

test('第 3 关难度适中验证：单棵豌豆射手可稳妥击杀路障僵尸，向日葵产阳快速充沛', () => {
  const engine = new GameEngine(3, { initialSun: 150, rng: () => 0.5 })
  engine.waveIndex = 0
  engine.waveTimer = 9999

  assert.equal(engine.placePlant('peashooter', 2, 1).ok, true)
  const cone = engine.spawnZombie('conehead', 2)
  const plantX = cellToCenter(2, 1).x

  // 推进最多 30 秒，单棵豌豆射手应在路障僵尸走到植物前将其击杀
  for (let i = 0; i < 600; i++) {
    engine.step(0.05)
    if (cone.dying || !engine.zombies.includes(cone)) break
  }

  assert.equal(cone.dying || !engine.zombies.includes(cone), true, '单棵豌豆射手应能稳妥消灭路障僵尸')
  assert.ok(cone.x > plantX + 44, '路障僵尸应在啃到豌豆射手前就被击倒')
  assert.ok(engine.getPlantAt(2, 1) !== null, '豌豆射手应保持完好存活')
})

test('新增僵尸机制：读报僵尸破报加速暴走，铁栅门僵尸护盾受击掉落，小鬼僵尸脆皮快击', () => {
  const events = []
  const engine = new GameEngine(7, {
    initialSun: 500,
    rng: () => 0.5,
    onEvent: (t, p) => events.push({ t, p })
  })
  engine.waveIndex = 0
  engine.waveTimer = 9999

  // 1. 读报僵尸破报暴走（按当前关卡缩放后的实际护甲血量测试）
  const news = engine.spawnZombie('newspaper', 1)
  const baseSpeed = news.speed
  engine.damageZombie(news, news.armorHp)
  assert.equal(news.armorHp, 0)
  assert.equal(news.enraged, true, '读报僵尸报纸被打烂后应进入暴走状态')
  assert.ok(news.speed > baseSpeed, '读报僵尸暴走后移速应提升')
  assert.ok(engine.debris.some(d => d.kind === 'newspaper'), '应生成飞出的报纸碎片')

  // 2. 铁栅门僵尸护盾格挡与掉落
  const door = engine.spawnZombie('screendoor', 2)
  engine.damageZombie(door, door.armorHp)
  assert.equal(door.armorHp, 0)
  assert.ok(events.some(e => e.t === 'armor_hit' && e.p.armorType === 'screendoor'))
  assert.ok(engine.debris.some(d => d.kind === 'screendoor'), '应生成飞出的铁栅门碎片')

  // 3. 前期第 3 关小鬼僵尸 4 发豌豆即可轻松秒杀
  const e3 = new GameEngine(3, { initialSun: 150, rng: () => 0.5 })
  const imp = e3.spawnZombie('imp', 3)
  for (let i = 0; i < 4; i++) e3.damageZombie(imp, PLANTS_CONFIG.peashooter.damage)
  assert.equal(imp.dying, true, '小鬼僵尸应只需 4 发豌豆即被击倒')
})

test('关卡渐进难度缩放生效，高难黑铁骑士、小丑魔盒与伽刚特尔巨人 Boss 机制完整', () => {
  // 1. 渐进难度系数验证：1-10 关僵尸血量与移速高于 1-3 关
  const e3 = new GameEngine(3, { initialSun: 300, rng: () => 0.5 })
  const e10 = new GameEngine(10, { rng: () => 0.5 })
  const cone3 = e3.spawnZombie('conehead', 2)
  const cone10 = e10.spawnZombie('conehead', 2)
  assert.ok(cone10.bodyHp + cone10.armorHp > cone3.bodyHp + cone3.armorHp, '后期关卡同类僵尸总血量应随难度系数提升')
  assert.ok(cone10.speed > cone3.speed, '后期关卡同类僵尸移速应略有提升')

  // 2. 黑铁骑士：金属护甲受击音效与破甲碎片
  const events = []
  const e8 = new GameEngine(8, {
    initialSun: 1000,
    rng: () => 0.5,
    onEvent: (t, p) => events.push({ t, p })
  })
  e8.waveIndex = 0
  e8.waveTimer = 9999
  const knight = e8.spawnZombie('knight', 1)
  assert.ok(knight.armorHp > ZOMBIES_CONFIG.buckethead.armorHp, '黑铁骑士护甲应显著高于铁桶僵尸')
  e8.damageZombie(knight, knight.armorHp)
  assert.equal(knight.armorHp, 0)
  assert.ok(events.some(e => e.t === 'armor_hit' && e.p.armorType === 'knight'))
  assert.ok(e8.debris.some(d => d.kind === 'knight'), '黑铁骑士破甲后应生成骑士头盔碎片')

  // 3. 小丑魔盒：寒冰减速会减缓引信倒计时，进入草坪中段自爆可炸毁普通植物但坚果墙存活
  const jackSlow = e8.spawnZombie('jackbox', 0)
  const initialFuse = jackSlow.jackBoxTimer
  jackSlow.slowTimer = 5
  e8.step(1.0)
  const elapsedSlow = initialFuse - jackSlow.jackBoxTimer
  assert.ok(elapsedSlow < 0.65, `寒冰减速应将魔盒引信速率减半，实际消耗 ${elapsedSlow.toFixed(2)}s`)

  assert.equal(e8.placePlant('peashooter', 2, 4).ok, true)
  assert.equal(e8.placePlant('wallnut', 2, 3).ok, true)
  const jackBoom = e8.spawnZombie('jackbox', 2)
  jackBoom.x = cellToCenter(2, 4).x + 15
  jackBoom.jackBoxTimer = 0.05
  e8.step(0.1)
  assert.equal(jackBoom.dying, true, '小丑魔盒自爆后自身应阵亡')
  assert.equal(e8.getPlantAt(2, 4), null, '魔盒爆炸应炸毁邻近豌豆射手')
  assert.ok(e8.getPlantAt(2, 3) !== null, '坚果墙血量厚应能在单次魔盒爆炸后存活')

  // 4. 伽刚特尔巨人 Boss：单次樱桃炸弹伤害受上限保护无法秒杀、半血抛出小鬼、二次瞬爆击杀、除草机无视上限横扫
  const e9 = new GameEngine(9, { initialSun: 1000, rng: () => 0.5 })
  e9.waveIndex = 0
  e9.waveTimer = 9999
  const boss = e9.spawnZombie('gargantuar', 2)
  boss.x = cellToCenter(2, 6).x
  const bossMaxHp = boss.bodyHp
  assert.equal(boss.hasImpOnBack, true)

  // 第一次瞬爆：受 maxInstantDamage (1000) 限制，Boss 存活并触发半血抛小鬼
  e9.damageZombie(boss, PLANTS_CONFIG.cherrybomb.damage, { instant: true })
  assert.equal(boss.dying, false, '单颗樱桃炸弹不应直接秒杀满血伽刚特尔巨人')
  assert.equal(bossMaxHp - boss.bodyHp, ZOMBIES_CONFIG.gargantuar.maxInstantDamage)
  assert.equal(boss.hasImpOnBack, false, '巨人半血后应抛出背上的小鬼僵尸')
  assert.ok(
    e9.zombies.some(z => z.type === 'imp' && z.row === 2 && z.x < boss.x - CELL_W),
    '抛出的小鬼僵尸应落在巨人前方草坪上'
  )

  // 第二次瞬爆：成功击倒剩余血量的巨人
  e9.damageZombie(boss, PLANTS_CONFIG.jalapeno.damage, { instant: true })
  assert.equal(boss.dying, true, '二次瞬爆应成功击败伽刚特尔巨人')

  // 除草机 bypassBossCap：可直接横扫满血巨人
  const boss2 = e9.spawnZombie('gargantuar', 4)
  boss2.x = LAWN_LEFT + 6
  for (let i = 0; i < 40; i++) e9.step(0.05)
  assert.equal(boss2.dying || !e9.zombies.includes(boss2), true, '除草机应能直接横扫满血巨人 Boss')
})

test('标准关卡种植扣除阳光、进入冷却、向日葵产出阳光可批量收集', () => {
  const engine = new GameEngine(2, { initialSun: 150, rng: () => 0.5 })

  // 第 0 行未开放不能种
  assert.equal(engine.placePlant('sunflower', 0, 0).ok, false)

  // 第 2 行成功种向日葵
  const res = engine.placePlant('sunflower', 2, 0)
  assert.equal(res.ok, true)
  assert.equal(engine.sun, 100)
  assert.ok(engine.cooldowns.sunflower > 0)

  // 冷却中不能立刻重复种
  assert.equal(engine.placePlant('sunflower', 2, 1).reason, 'cooldown')

  // 推进时间让向日葵产出阳光（首颗 4.5s 即产）
  for (let i = 0; i < 120; i++) engine.step(0.05)
  assert.ok(engine.suns.length >= 1, '向日葵应快速产出阳光球')
  const targetSun = engine.suns[0]
  // 叠加一颗同位置阳光验证单次点击连收多颗
  engine.suns.push({
    uid: 9999,
    x: targetSun.x + 10,
    y: targetSun.y,
    targetY: targetSun.y,
    value: 25,
    life: 10,
    collecting: false,
    bobPhase: 0
  })
  const gained = engine.collectSunAt(targetSun.x, targetSun.y)
  assert.equal(gained, 50)
  assert.equal(engine.sun, 150)
})

test('寒冰射手造成伤害并减速，樱桃炸弹 3x3 瞬爆清场，除草机横扫整行', () => {
  const engine = new GameEngine(8, { initialSun: 600, rng: () => 0.5 })
  assert.equal(engine.placePlant('snowpea', 2, 0).ok, true)

  const z = engine.spawnZombie('buckethead', 2)
  z.x = LAWN_LEFT + 3 * CELL_W
  const initialArmor = z.armorHp

  // 推进让寒冰射手开火并命中铁桶僵尸
  for (let i = 0; i < 60; i++) engine.step(0.05)
  assert.ok(z.armorHp < initialArmor, '冰豆应消耗铁桶防具血量')
  assert.ok(z.slowTimer > 0, '冰豆应赋予僵尸减速状态')

  // 樱桃炸弹瞬爆消灭周围僵尸
  assert.equal(engine.placePlant('cherrybomb', 2, 2).ok, true)
  for (let i = 0; i < 25; i++) engine.step(0.05)
  assert.equal(z.dying, true, '樱桃炸弹应瞬杀范围内铁桶僵尸')

  // 除草机触发横扫整行
  const z2 = engine.spawnZombie('basic', 1)
  z2.x = LAWN_LEFT + 4
  const z3 = engine.spawnZombie('conehead', 1)
  z3.x = LAWN_LEFT + 4 * CELL_W
  for (let i = 0; i < 60; i++) engine.step(0.05)
  assert.equal(z2.dying || !engine.zombies.includes(z2), true)
  assert.equal(z3.dying || !engine.zombies.includes(z3), true)
})

test('撑杆跳越过第 0 列植物不会漏过除草机，铁铲可铲除植物，保龄球坚果可弹射撞击', () => {
  // 1. 第 0 列撑杆跳与 1.5x 倍速除草机防穿透测试
  const e6 = new GameEngine(6, { initialSun: 300, rng: () => 0.5 })
  e6.speedMultiplier = 1.5
  assert.equal(e6.placePlant('wallnut', 2, 0).ok, true)
  const pole = e6.spawnZombie('polevaulter', 2)
  const nutCenter = cellToCenter(2, 0).x
  pole.x = nutCenter + 30
  for (let i = 0; i < 45; i++) e6.step(0.05)
  assert.equal(pole.hasPole, false, '撑杆跳应已消耗撑杆')
  assert.notEqual(e6.status, 'lost', '第 0 列有除草机时撑杆跳越过不应误判失守')
  assert.equal(pole.dying || !e6.zombies.includes(pole), true, '除草机应消灭落地的撑杆跳僵尸')

  // 铁铲铲除坚果墙
  assert.equal(e6.removePlantAt(2, 0), true)
  assert.equal(e6.getPlantAt(2, 0), null)

  // 2. 第 5 关保龄球弹射测试
  const e5 = new GameEngine(5, { rng: () => 0.5 })
  e5.conveyorCards = [{ uid: 999, plantId: 'bowling_nut', x: 20 }]
  assert.equal(e5.placePlant('bowling_nut', 2, 5, 999).reason, 'behind_bowling_line')
  assert.equal(e5.placePlant('bowling_nut', 2, 1, 999).ok, true)
  const z = e5.spawnZombie('conehead', 2)
  z.x = LAWN_LEFT + 3 * CELL_W
  for (let i = 0; i < 40; i++) e5.step(0.05)
  assert.equal(z.dying || !e5.zombies.includes(z), true, '保龄球坚果应一击撞飞路障僵尸')
})

test('已就绪土豆雷在 60fps 步进下必然引爆且不被白啃，窝瓜精准追踪压扁高速僵尸', () => {
  const engine = new GameEngine(10, { rng: () => 0.5 })
  // 保持关卡进行中且暂停自动刷怪，分别验证土豆雷与窝瓜
  engine.waveIndex = 0
  engine.waveTimer = 9999
  engine.pendingSpawns = []

  // 1. 土豆雷 60fps 步进触发验证
  engine.conveyorCards = [
    { uid: 101, plantId: 'potatomine', x: 20 },
    { uid: 102, plantId: 'squash', x: 120 }
  ]
  const mineRes = engine.placePlant('potatomine', 1, 3, 101)
  assert.equal(mineRes.ok, true)
  mineRes.plant.armed = true
  mineRes.plant.actionTimer = 0

  const zMine = engine.spawnZombie('buckethead', 1)
  zMine.x = cellToCenter(1, 3).x + 65
  for (let i = 0; i < 120; i++) engine.step(1 / 60)
  assert.equal(zMine.dying || !engine.zombies.includes(zMine), true, '僵尸接触已就绪土豆雷应立即被炸死')
  assert.equal(engine.getPlantAt(1, 3), null, '土豆雷爆炸后应移除')

  // 2. 窝瓜追踪压扁高速橄榄球僵尸
  assert.equal(engine.placePlant('squash', 3, 3, 102).ok, true)
  const zFast = engine.spawnZombie('football', 3)
  zFast.x = cellToCenter(3, 3).x + CELL_W * 1.1
  for (let i = 0; i < 90; i++) engine.step(1 / 60)
  assert.equal(zFast.dying || !engine.zombies.includes(zFast), true, '窝瓜应精准追踪并压死高速橄榄球僵尸')
})

test('火爆辣椒整行清场，全部波次清空后判定胜利', () => {
  const e9 = new GameEngine(9, { initialSun: 500, rng: () => 0.5 })
  e9.waveIndex = e9.totalWaveCount
  e9.pendingSpawns = []
  const z1 = e9.spawnZombie('buckethead', 0)
  z1.x = LAWN_LEFT + 5 * CELL_W
  assert.equal(e9.placePlant('jalapeno', 0, 1).ok, true)
  for (let i = 0; i < 40; i++) e9.step(0.05)
  assert.equal(e9.status, 'won', '清光全部波次与场上僵尸后应判定胜利')
  assert.ok(PLANTS_CONFIG.jalapeno.damage >= 1800)
})

test('PvzAudioManager 关闭 stopAll 能彻底停止背景音乐与所有在播音效，暂停不污染全局静音状态', () => {
  const prevWindow = globalThis.window
  const prevAudio = globalThis.Audio
  const createdAudios = []

  class MockAudio {
    constructor(src) {
      this.src = src
      this.loop = false
      this.volume = 1
      this.muted = false
      this.paused = true
      this.currentTime = 0
      this.onended = null
      this.onerror = null
      createdAudios.push(this)
    }

    play() {
      this.paused = false
      return Promise.resolve()
    }

    pause() {
      this.paused = true
    }

    removeAttribute(attr) {
      if (attr === 'src') this.src = ''
    }

    load() {}
  }

  globalThis.window = {}
  globalThis.Audio = MockAudio

  try {
    const audioMgr = new PvzAudioManager()
    audioMgr.playBgm('bgm_town')
    audioMgr.playMp3('huge_wave', 0.7)

    assert.equal(createdAudios.length, 2)
    assert.equal(audioMgr.bgmAudio.paused, false)
    assert.equal(audioMgr.activeSfx.size, 1)

    // 暂停游戏：BGM 暂停，但全局 muted 仍保持 false
    audioMgr.setPaused(true)
    assert.equal(audioMgr.muted, false)
    assert.equal(audioMgr.bgmAudio.paused, true)
    assert.equal(audioMgr.activeSfx.size, 0)

    // 恢复游戏：BGM 自动恢复播放
    audioMgr.setPaused(false)
    assert.equal(audioMgr.bgmAudio.paused, false)

    // 播放新音效后点击关闭（stopAll）：BGM 与所有 SFX 全部彻底停止并释放
    audioMgr.playMp3('dave_hello', 0.65)
    assert.equal(audioMgr.activeSfx.size, 1)

    audioMgr.stopAll()
    assert.equal(audioMgr.bgmAudio, null)
    assert.equal(audioMgr.currentBgmKey, null)
    assert.equal(audioMgr.activeSfx.size, 0)
    for (const a of createdAudios) {
      assert.equal(a.paused, true, '所有创建过的 Audio 实例均必须处于暂停释放状态')
    }
  } finally {
    globalThis.window = prevWindow
    globalThis.Audio = prevAudio
  }
})

test('全屏视口 16:9 自适应尺寸计算在各类屏幕比例下均绝不溢出且保持精确比例', () => {
  const cases = [
    { name: '1080p 桌面全屏', w: 1896, h: 960 },
    { name: '16:10 笔记本', w: 1416, h: 780 },
    { name: '21:9 带鱼屏', w: 2536, h: 960 },
    { name: 'iPad 横屏 4:3', w: 1000, h: 650 },
    { name: '手机竖屏', w: 366, h: 680 }
  ]

  for (const c of cases) {
    const fitted = computeFittedStageSize(c.w, c.h)
    assert.ok(fitted.width > 0 && fitted.width <= c.w, `${c.name} 宽度不应溢出`)
    assert.ok(fitted.height > 0 && fitted.height <= c.h, `${c.name} 高度不应溢出`)
    assert.ok(
      Math.abs(fitted.width / fitted.height - 16 / 9) < 0.02,
      `${c.name} 应严格维持 16:9 比例，实际 ${(fitted.width / fitted.height).toFixed(4)}`
    )
  }

  assert.deepEqual(computeFittedStageSize(0, 720), { width: 0, height: 0 })
  assert.deepEqual(computeFittedStageSize(1280, -10), { width: 0, height: 0 })
})
