import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createDailyPointsStore,
  PVZ_UNLOCK_THRESHOLD,
  PVZ_LEVEL_TICKET_COST,
  PVZ_WIN_REWARD_POINTS
} from '../src/composables/useDailyPoints.js'

function createMemoryStorage() {
  const map = new Map()
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, val) => map.set(key, String(val)),
    removeItem: key => map.delete(key)
  }
}

test('每天新增满 100 积分即可解锁植物大战僵尸', () => {
  assert.equal(PVZ_UNLOCK_THRESHOLD, 100)
  assert.equal(PVZ_LEVEL_TICKET_COST, 50)
  assert.equal(PVZ_WIN_REWARD_POINTS, 30)

  const storage = createMemoryStorage()
  const store = createDailyPointsStore({
    storage,
    nowProvider: () => new Date('2026-12-30T09:00:00+08:00')
  })

  assert.equal(store.isPvzUnlocked.value, false)
  assert.equal(store.pointsNeededToUnlock.value, 100)
  assert.equal(store.canAffordPvzRound.value, false)

  store.earnDailyPoints('poetry', 60, '背诵古诗')
  store.earnDailyPoints('english', 39, '英语单词')
  assert.equal(store.todayEarnedPoints.value, 99)
  assert.equal(store.isPvzUnlocked.value, false, '99 分仍未满 100 分必须保持锁定')
  assert.equal(store.pointsNeededToUnlock.value, 1)

  store.earnDailyPoints('big99', 1, '再赚 1 分')
  assert.equal(store.todayEarnedPoints.value, 100)
  assert.equal(store.isPvzUnlocked.value, true, '达到 100 分立即解锁')
  assert.equal(store.pointsNeededToUnlock.value, 0)
  assert.equal(store.canAffordPvzRound.value, true)
})

test('每局消耗 50 积分，挑战成功奖励 +30 积分，失败不加分，积分不足 50 分必须去学习重新获取', () => {
  const storage = createMemoryStorage()
  const store = createDailyPointsStore({
    storage,
    nowProvider: () => new Date('2026-12-30T10:00:00+08:00')
  })

  // 学习新增 100 积分 -> 解锁，可用 100
  store.earnDailyPoints('pinyin', 100, '拼音学习')
  assert.equal(store.todayAvailablePoints.value, 100)
  assert.equal(store.canAffordPvzRound.value, true)

  // 第 1 局开战：消耗 50 -> 剩余 50
  const round1 = store.spendDailyPoints(PVZ_LEVEL_TICKET_COST, '挑战 1-1')
  assert.equal(round1.ok, true)
  assert.equal(store.todayAvailablePoints.value, 50)

  // 第 1 局挑战成功：额外奖励 +30 -> 剩余 80
  store.rewardPvzWin('1-1 初守前院草坪')
  assert.equal(store.todayAvailablePoints.value, 80)
  assert.equal(store.ledger.value.sources.pvz_win, 30)

  // 第 2 局开战：消耗 50 -> 剩余 30
  const round2 = store.spendDailyPoints(PVZ_LEVEL_TICKET_COST, '挑战 1-2')
  assert.equal(round2.ok, true)
  assert.equal(store.todayAvailablePoints.value, 30)

  // 第 2 局挑战失败：不加分 -> 仍剩余 30（不足 50 分，禁止开第 3 局）
  assert.equal(store.canAffordPvzRound.value, false)
  assert.equal(store.pointsNeededForNextRound.value, 20)
  const round3Blocked = store.spendDailyPoints(PVZ_LEVEL_TICKET_COST, '挑战 1-2 重试')
  assert.equal(round3Blocked.ok, false, '可用积分不足 50 分必须拒绝开局')
  assert.equal(store.todayAvailablePoints.value, 30)

  // 返回学习重新赚取 20 分 -> 可用恢复至 50 分，可再次开局
  store.earnDailyPoints('geo', 20, '中国地理学习')
  assert.equal(store.todayAvailablePoints.value, 50)
  assert.equal(store.canAffordPvzRound.value, true)
  const round3Ok = store.spendDailyPoints(PVZ_LEVEL_TICKET_COST, '挑战 1-2 再战')
  assert.equal(round3Ok.ok, true)
  assert.equal(store.todayAvailablePoints.value, 0)
  assert.equal(store.canAffordPvzRound.value, false)
  assert.equal(store.pointsNeededForNextRound.value, 50)

  // 开局初始阳光映射仍在 [75, 300] 区间内
  assert.equal(store.computeInitialSunBudget(), 75)
  store.earnDailyPoints('english', 400, '英语大师')
  assert.equal(store.computeInitialSunBudget(), 300)
})

test('跨自然日自动重置每日学习积分账本', () => {
  const storage = createMemoryStorage()
  let now = new Date('2026-12-29T23:55:00+08:00')
  const store = createDailyPointsStore({ storage, nowProvider: () => now })

  store.earnDailyPoints('poetry', 150, '昨日学习')
  assert.equal(store.isPvzUnlocked.value, true)

  // 切换到次日
  now = new Date('2026-12-30T08:00:00+08:00')
  store.syncForToday()
  assert.equal(store.todayEarnedPoints.value, 0)
  assert.equal(store.todayAvailablePoints.value, 0)
  assert.equal(store.isPvzUnlocked.value, false)
  assert.equal(store.canAffordPvzRound.value, false)
})
