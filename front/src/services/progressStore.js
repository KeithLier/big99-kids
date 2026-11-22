import { ref, shallowRef } from 'vue'
import { api } from './api.js'

export const progressStatus = ref('idle')
const pinyinPathKey = 'kids_pinyin_path_v1'
export const completedPinyinLessons = shallowRef({})
let active = null

const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key)
const snapshotValue = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value))
const makeDraftKey = id => `kids-study:progress-draft:${id}`

function refreshCompletedLessons() {
  completedPinyinLessons.value = {
    ...active?.records[pinyinPathKey],
    ...active?.pending[pinyinPathKey]
  }
}

export function completePinyinLesson(id) {
  if (completedPinyinLessons.value[id] === true) return true
  return writeProgress(pinyinPathKey, { ...active?.pending[pinyinPathKey], [id]: true })
}

function persistDraft(scope) {
  try {
    if (Object.keys(scope.pending).length) {
      window.sessionStorage.setItem(makeDraftKey(scope.id), JSON.stringify(scope.pending))
    } else {
      window.sessionStorage.removeItem(makeDraftKey(scope.id))
    }
  } catch { /* Sync can still complete when local storage is unavailable. */ }
}

export function openProgress(id, token, snapshot) {
  let pending = {}
  try {
    const draft = JSON.parse(window.sessionStorage.getItem(makeDraftKey(id)) || '{}')
    if (draft && typeof draft === 'object' && !Array.isArray(draft)) pending = draft
  } catch { /* No recoverable tab draft. */ }
  active = { id, token, records: snapshot.records, revision: snapshot.revision, pending, timer: null, inflight: null }
  refreshCompletedLessons()
  progressStatus.value = 'saved'
  if (Object.keys(pending).length) schedule(active)
}

export function closeProgress() {
  if (active) clearTimeout(active.timer)
  active = null
  refreshCompletedLessons()
  progressStatus.value = 'idle'
}

export function readProgress(key) {
  return active ? { enabled: true, value: snapshotValue(has(active.pending, key) ? active.pending[key] : active.records[key]) } : { enabled: false }
}

export function writeProgress(key, value) {
  if (!active) return false
  // Capture a plain snapshot so Vue mutations cannot change a queued write.
  active.pending[key] = value === null ? null : JSON.parse(JSON.stringify(value))
  if (key === pinyinPathKey) refreshCompletedLessons()
  persistDraft(active)
  schedule(active)
  return true
}

function schedule(scope) {
  progressStatus.value = 'saving'
  clearTimeout(scope.timer)
  scope.timer = setTimeout(() => { void flushProgress() }, 250)
}

async function send(scope) {
  for (let attempt = 0; active === scope && Object.keys(scope.pending).length; attempt++) {
    const patch = { ...scope.pending }
    const records = { ...scope.records }
    for (const [key, value] of Object.entries(patch)) {
      if (value === null) delete records[key]
      else records[key] = key === pinyinPathKey ? { ...records[key], ...value } : value
    }
    try {
      const saved = await api('/progress', { token: scope.token, method: 'PUT', body: { records, revision: scope.revision } })
      scope.records = saved.records
      scope.revision = saved.revision
    } catch (error) {
      if (error.status !== 409 || attempt >= 2) throw error
      const latest = await api('/progress', { token: scope.token })
      scope.records = latest.records
      scope.revision = latest.revision
      continue
    }
    for (const key of Object.keys(patch)) {
      if (scope.pending[key] === patch[key]) delete scope.pending[key]
    }
    persistDraft(scope)
    if (active === scope && has(patch, pinyinPathKey)) refreshCompletedLessons()
  }
}

export async function flushProgress() {
  const scope = active
  if (!scope) return true
  clearTimeout(scope.timer)
  if (!scope.inflight) {
    progressStatus.value = 'saving'
    scope.inflight = send(scope).then(() => true, () => false).finally(() => { scope.inflight = null })
  }
  const saved = await scope.inflight
  if (active === scope) progressStatus.value = saved ? 'saved' : 'error'
  return saved
}
