import { ref, computed } from 'vue'

export const DAILY_POINTS_KEY = 'kids_daily_sun_ledger_v1'
export const PVZ_UNLOCK_THRESHOLD = 100
export const PVZ_LEVEL_TICKET_COST = 50
export const PVZ_WIN_REWARD_POINTS = 30

export const SUBJECT_LABELS = {
  pinyin: '🔤 拼音启蒙',
  english: '🌈 英语剧场',
  poetry: '📜 古诗词画卷',
  big99: '🎠 大九九速算',
  geo: '🗺️ 中国地理',
  pvz_win: '🌻 僵尸通关奖励',
  bonus: '🔑 家长试玩奖励'
}

export function getTodayDateKey (now = new Date()) {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function createEmptyDailyLedger (dateKey = getTodayDateKey()) {
  return {
    date: dateKey,
    earnedTotal: 0,
    spentTotal: 0,
    sources: {
      pinyin: 0,
      english: 0,
      poetry: 0,
      big99: 0,
      geo: 0,
      pvz_win: 0,
      bonus: 0
    },
    logs: []
  }
}

function getStorage (customStorage) {
  if (customStorage) return customStorage
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage
  }
  return null
}

function loadLedgerFromStorage (storage, now = new Date()) {
  const today = getTodayDateKey(now)
  if (!storage) return createEmptyDailyLedger(today)
  try {
    const raw = storage.getItem(DAILY_POINTS_KEY)
    if (!raw) return createEmptyDailyLedger(today)
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || parsed.date !== today) {
      return createEmptyDailyLedger(today)
    }
    return {
      date: today,
      earnedTotal: Math.max(0, Number(parsed.earnedTotal) || 0),
      spentTotal: Math.max(0, Number(parsed.spentTotal) || 0),
      sources: {
        pinyin: Math.max(0, Number(parsed.sources?.pinyin) || 0),
        english: Math.max(0, Number(parsed.sources?.english) || 0),
        poetry: Math.max(0, Number(parsed.sources?.poetry) || 0),
        big99: Math.max(0, Number(parsed.sources?.big99) || 0),
        geo: Math.max(0, Number(parsed.sources?.geo) || 0),
        pvz_win: Math.max(0, Number(parsed.sources?.pvz_win) || 0),
        bonus: Math.max(0, Number(parsed.sources?.bonus) || 0)
      },
      logs: Array.isArray(parsed.logs) ? parsed.logs.slice(0, 60) : []
    }
  } catch {
    return createEmptyDailyLedger(today)
  }
}

function saveLedgerToStorage (ledger, storage) {
  if (!storage) return
  try {
    storage.setItem(DAILY_POINTS_KEY, JSON.stringify(ledger))
  } catch { }
}

/**
 * 纯函数账本引擎：供 Vue Composable 与 Node 单元测试共用
 */
export function createDailyPointsStore ({
  storage = null,
  nowProvider = () => new Date(),
  unlockThreshold = PVZ_UNLOCK_THRESHOLD,
  ticketCost = PVZ_LEVEL_TICKET_COST,
  winReward = PVZ_WIN_REWARD_POINTS
} = {}) {
  const storeStorage = () => getStorage(storage)
  const ledger = ref(loadLedgerFromStorage(storeStorage(), nowProvider()))

  function syncForToday () {
    const today = getTodayDateKey(nowProvider())
    if (ledger.value.date !== today) {
      ledger.value = loadLedgerFromStorage(storeStorage(), nowProvider())
      saveLedgerToStorage(ledger.value, storeStorage())
    }
    return ledger.value
  }

  function refreshDailyPoints () {
    ledger.value = loadLedgerFromStorage(storeStorage(), nowProvider())
    return ledger.value
  }

  function earnDailyPoints (subject, delta, reason = '') {
    const amount = Math.round(Number(delta) || 0)
    if (amount <= 0) return ledger.value
    const current = syncForToday()
    const key = Object.prototype.hasOwnProperty.call(current.sources, subject) ? subject : 'bonus'
    const now = nowProvider()
    const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    const next = {
      ...current,
      earnedTotal: current.earnedTotal + amount,
      sources: {
        ...current.sources,
        [key]: (current.sources[key] || 0) + amount
      },
      logs: [
        {
          time: hm,
          subject: key,
          delta: amount,
          reason: reason || `${SUBJECT_LABELS[key] || '每日学习'}奖励`
        },
        ...current.logs
      ].slice(0, 60)
    }
    ledger.value = next
    saveLedgerToStorage(next, storeStorage())
    return next
  }

  function spendDailyPoints (delta, reason = '开启植物大战僵尸关卡') {
    const amount = Math.round(Number(delta) || 0)
    if (amount <= 0) return { ok: true, spent: 0, remaining: Math.max(0, ledger.value.earnedTotal - ledger.value.spentTotal) }
    const current = syncForToday()
    const available = Math.max(0, current.earnedTotal - current.spentTotal)
    if (available < amount) {
      return { ok: false, spent: 0, remaining: available }
    }
    const now = nowProvider()
    const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    const next = {
      ...current,
      spentTotal: current.spentTotal + amount,
      logs: [
        {
          time: hm,
          subject: 'pvz',
          delta: -amount,
          reason
        },
        ...current.logs
      ].slice(0, 60)
    }
    ledger.value = next
    saveLedgerToStorage(next, storeStorage())
    return { ok: true, spent: amount, remaining: Math.max(0, next.earnedTotal - next.spentTotal) }
  }

  function rewardPvzWin (levelLabel = '') {
    const reason = levelLabel
      ? `挑战成功 ${levelLabel} 额外奖励 +${winReward} 积分`
      : `植物大战僵尸挑战成功奖励 +${winReward} 积分`
    return earnDailyPoints('pvz_win', winReward, reason)
  }

  function computeInitialSunBudget () {
    const current = syncForToday()
    const available = Math.max(0, current.earnedTotal - current.spentTotal)
    // 将今日可用学习积分映射为开局初始阳光（最低保底 75，最高 300），兼顾激励感与原版节奏
    return Math.min(300, Math.max(75, available))
  }

  function resetDailyPointsForTest () {
    const next = createEmptyDailyLedger(getTodayDateKey(nowProvider()))
    ledger.value = next
    saveLedgerToStorage(next, storeStorage())
    return next
  }

  const todayEarnedPoints = computed(() => {
    syncForToday()
    return ledger.value.earnedTotal
  })

  const todaySpentPoints = computed(() => {
    syncForToday()
    return ledger.value.spentTotal
  })

  const todayAvailablePoints = computed(() => {
    syncForToday()
    return Math.max(0, ledger.value.earnedTotal - ledger.value.spentTotal)
  })

  // 每天新增满 unlockThreshold（默认 100 分）即可解锁植物大战僵尸
  const isPvzUnlocked = computed(() => todayEarnedPoints.value >= unlockThreshold)

  const pointsNeededToUnlock = computed(() =>
    Math.max(0, unlockThreshold - todayEarnedPoints.value)
  )

  const unlockProgressPercent = computed(() =>
    Math.min(100, Math.round((todayEarnedPoints.value / Math.max(1, unlockThreshold)) * 100))
  )

  // 已解锁且当日剩余可用积分满足每局门票消耗（默认 50 分）才能开局
  const canAffordPvzRound = computed(() =>
    isPvzUnlocked.value && todayAvailablePoints.value >= ticketCost
  )

  const pointsNeededForNextRound = computed(() =>
    Math.max(0, ticketCost - todayAvailablePoints.value)
  )

  return {
    ledger,
    todayEarnedPoints,
    todaySpentPoints,
    todayAvailablePoints,
    isPvzUnlocked,
    pointsNeededToUnlock,
    unlockProgressPercent,
    canAffordPvzRound,
    pointsNeededForNextRound,
    syncForToday,
    refreshDailyPoints,
    earnDailyPoints,
    spendDailyPoints,
    rewardPvzWin,
    computeInitialSunBudget,
    resetDailyPointsForTest
  }
}

const singletonStore = createDailyPointsStore()

export function useDailyPoints () {
  return singletonStore
}
