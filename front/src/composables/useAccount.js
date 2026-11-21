import { shallowRef } from 'vue'
import { api } from '../services/api.js'
import { closeProgress, flushProgress, openProgress } from '../services/progressStore.js'
import { refreshLearningProfile } from './useKidsProfile.js'

const sessionKey = 'kids-study:student-session'
export const account = shallowRef(null)
let sessionToken = ''
let restoration

async function activate(token, user) {
  if (user.role !== 'student' || user.status !== 'approved') throw new Error('仅已通过审核的学习账号可以登录。')
  const [snapshot] = await Promise.all([
    api('/progress', { token }),
    api('/content', { token, timeout: 3500 }).then(async entries => {
      if (Object.keys(entries).length) (await import('../services/catalog.js')).applyCatalog(entries)
    }).catch(() => { /* Bundled course materials remain available. */ })
  ])
  openProgress(user.id, token, snapshot)
  refreshLearningProfile()
  sessionToken = token
  try { sessionStorage.setItem(sessionKey, token) } catch { /* Session stays in memory. */ }
  account.value = user
}

export function restoreAccount() {
  if (restoration) return restoration
  restoration = (async () => {
    try {
      const token = sessionStorage.getItem(sessionKey)
      if (token) await activate(token, await api('/auth/me', { token }))
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        try { sessionStorage.removeItem(sessionKey) } catch { /* Session is already inactive. */ }
      }
    }
  })()
  return restoration
}

export async function loginAccount(credentials) {
  const { token, user } = await api('/auth/login', { body: credentials })
  await activate(token, user)
}

export async function logoutAccount({ sync = true } = {}) {
  const saved = sync ? await flushProgress() : false
  try {
    if (sessionToken) await api('/auth/logout', { method: 'POST', token: sessionToken, timeout: 4000 })
  } finally {
    sessionToken = ''
    closeProgress()
    refreshLearningProfile()
    account.value = null
    try { sessionStorage.removeItem(sessionKey) } catch { /* Session is already inactive. */ }
  }
  return saved
}
