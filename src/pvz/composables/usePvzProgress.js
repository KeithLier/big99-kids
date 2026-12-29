import { ref, computed } from 'vue'
import { ADVENTURE_PLANT_ORDER } from '../config/plants.js'

export const PVZ_PROGRESS_KEY = 'kids_pvz_adventure_progress_v1'

function createDefaultProgress() {
  return {
    maxClearedLevel: 0,
    themeId: 'auto', // 'auto' 表示每关自动匹配专属场景（8 大场景轮换），也可手动锁定某主题
    hasTrophy: false,
    clearedLevels: {} // { [levelId]: { clearedAt, bestKills } }
  }
}

function loadProgress() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createDefaultProgress()
  }
  try {
    const raw = window.localStorage.getItem(PVZ_PROGRESS_KEY)
    if (!raw) return createDefaultProgress()
    const parsed = JSON.parse(raw)
    return {
      maxClearedLevel: Math.min(10, Math.max(0, Number(parsed.maxClearedLevel) || 0)),
      themeId: parsed.themeId || 'auto',
      hasTrophy: Boolean(parsed.hasTrophy),
      clearedLevels: parsed.clearedLevels && typeof parsed.clearedLevels === 'object' ? parsed.clearedLevels : {}
    }
  } catch {
    return createDefaultProgress()
  }
}

function saveProgress(data) {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    window.localStorage.setItem(PVZ_PROGRESS_KEY, JSON.stringify(data))
  } catch {}
}

const progress = ref(loadProgress())

export function usePvzProgress() {
  function markLevelCleared(levelId, kills = 0) {
    const id = Number(levelId)
    const nextMax = Math.max(progress.value.maxClearedLevel, id)
    const prevRec = progress.value.clearedLevels[id] || {}
    const next = {
      ...progress.value,
      maxClearedLevel: Math.min(10, nextMax),
      hasTrophy: progress.value.hasTrophy || id >= 10,
      clearedLevels: {
        ...progress.value.clearedLevels,
        [id]: {
          clearedAt: new Date().toISOString(),
          bestKills: Math.max(Number(prevRec.bestKills) || 0, kills)
        }
      }
    }
    progress.value = next
    saveProgress(next)
    return next
  }

  function setThemeId(themeId) {
    const next = { ...progress.value, themeId }
    progress.value = next
    saveProgress(next)
  }

  function unlockAllLevelsForDemo() {
    const cleared = { ...progress.value.clearedLevels }
    for (let i = 1; i <= 10; i++) {
      if (!cleared[i]) cleared[i] = { clearedAt: new Date().toISOString(), bestKills: 10 }
    }
    const next = {
      ...progress.value,
      maxClearedLevel: 10,
      clearedLevels: cleared
    }
    progress.value = next
    saveProgress(next)
  }

  // 已解锁植物：默认第 1 关自带豌豆射手，每通关 1 关多解锁 1 种（共 10 种）
  const unlockedPlantIds = computed(() => {
    const count = Math.min(ADVENTURE_PLANT_ORDER.length, progress.value.maxClearedLevel + 1)
    return ADVENTURE_PLANT_ORDER.slice(0, count)
  })

  const highestPlayableLevel = computed(() => Math.min(10, progress.value.maxClearedLevel + 1))

  return {
    progress,
    unlockedPlantIds,
    highestPlayableLevel,
    markLevelCleared,
    setThemeId,
    unlockAllLevelsForDemo
  }
}
