import test from 'node:test'
import assert from 'node:assert/strict'
import { createDailyPointsStore, PVZ_UNLOCK_THRESHOLD } from '../src/composables/useDailyPoints.js'

function createMemoryStorage() {
  const map = new Map()
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, val) => map.set(key, String(val)),
    removeItem: key => map.delete(key)
  }
}

test('每日学习积分严格大于解锁门槛才开启植物大战僵尸（支持默认门槛与自定义 100 分门槛）', () => {
  // 1. 验证默认配置门槛（> PVZ_UNLOCK_THRESHOLD 解锁）
  const defaultStorage = createMemoryStorage()
  const defaultStore = createDailyPointsStore({
    storage: defaultStorage,
    nowProvider: () => new Date('2026-12-28T09:00:00+08:00')
  })
  assert.ok(PVZ_UNLOCK_THRESHOLD >= 0)
  assert.equal(defaultStore.isPvzUnlocked.value, false)
  if (PVZ_UNLOCK_THRESHOLD > 0) {
    defaultStore.earnDailyPoints('pinyin', PVZ_UNLOCK_THRESHOLD, '达到临界值')
    assert.equal(defaultStore.isPvzUnlocked.value, false, '刚好等于门槛必须保持锁定')
  }
  defaultStore.earnDailyPoints('pinyin', 1, '超过门槛 1 分')
  assert.equal(defaultStore.isPvzUnlocked.value, true, '超过门槛立即解锁')

  // 2. 验证 100 分门槛规则（100 锁住，101 解锁）
  const storage = createMemoryStorage()
  const now = new Date('2026-12-28T10:00:00+08:00')
  const store = createDailyPointsStore({
    storage,
    nowProvider: () => now,
    unlockThreshold: 100
  })

  assert.equal(store.isPvzUnlocked.value, false)
  assert.equal(store.pointsNeededToUnlock.value, 101)

  store.earnDailyPoints('poetry', 60, '背诵古诗')
  store.earnDailyPoints('english', 40, '英语单词')
  assert.equal(store.todayEarnedPoints.value, 100)
  assert.equal(store.isPvzUnlocked.value, false, '刚好 100 分必须保持锁定')
  assert.equal(store.pointsNeededToUnlock.value, 1)

  store.earnDailyPoints('big99', 1, '再赚 1 分')
  assert.equal(store.todayEarnedPoints.value, 101)
  assert.equal(store.isPvzUnlocked.value, true, '达到 101 分（>100）立即解锁')
  assert.equal(store.pointsNeededToUnlock.value, 0)
})

test('每日学习积分消费不影响当日解锁状态，并正确映射开局初始阳光预算', () => {
  const storage = createMemoryStorage()
  const store = createDailyPointsStore({
    storage,
    nowProvider: () => new Date('2026-12-28T11:00:00+08:00'),
    unlockThreshold: 100
  })

  store.earnDailyPoints('pinyin', 140, '拼音闯关')
  assert.equal(store.computeInitialSunBudget(), 140)

  const res = store.spendDailyPoints(15, '开启 1-1')
  assert.equal(res.ok, true)
  assert.equal(store.todayAvailablePoints.value, 125)
  assert.equal(store.isPvzUnlocked.value, true)
  assert.equal(store.computeInitialSunBudget(), 125)

  // 超过 300 封顶 300 阳光，防止前期数值崩坏
  store.earnDailyPoints('geo', 400, '地理大师')
  assert.equal(store.computeInitialSunBudget(), 300)
})

test('跨自然日自动重置每日学习积分账本', () => {
  const storage = createMemoryStorage()
  let now = new Date('2026-12-28T23:55:00+08:00')
  const store = createDailyPointsStore({ storage, nowProvider: () => now })

  store.earnDailyPoints('poetry', 150, '昨日学习')
  assert.equal(store.isPvzUnlocked.value, true)

  // 切换到次日
  now = new Date('2026-12-29T08:00:00+08:00')
  store.syncForToday()
  assert.equal(store.todayEarnedPoints.value, 0)
  assert.equal(store.isPvzUnlocked.value, false)
})
