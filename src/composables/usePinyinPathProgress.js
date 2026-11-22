import { readonly, ref } from 'vue'
import { PINYIN_PATH } from '../data/pinyinPath.js'

const storageKey = 'kids_pinyin_path_v1'
const lessonIds = [...PINYIN_PATH.preschool, ...PINYIN_PATH.primary].map(lesson => lesson.id)

function readCompletedLessons() {
  try {
    const value = JSON.parse(window.localStorage.getItem(storageKey))
    return Object.fromEntries(lessonIds.filter(id => value?.[id] === true).map(id => [id, true]))
  } catch {
    return {}
  }
}

const completed = ref(readCompletedLessons())
const status = ref('idle')
export const completedPinyinLessons = readonly(completed)
export const pinyinProgressStatus = readonly(status)

export function savePinyinProgress() {
  completed.value = { ...readCompletedLessons(), ...completed.value }
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(completed.value))
    status.value = 'saved'
  } catch {
    status.value = 'error'
  }
}

export function completePinyinLesson(id) {
  if (!lessonIds.includes(id)) return
  if (completed.value[id] === true && status.value !== 'error') return
  completed.value = { ...completed.value, [id]: true }
  savePinyinProgress()
}
