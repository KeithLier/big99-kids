import { shallowRef } from 'vue'
import { ApiError, createApi } from './api.js'

const tokenKey = 'kids-study-admin-session'
const user = shallowRef(null)
let token = readToken()
let restoreRequest

function readToken() {
  try { return sessionStorage.getItem(tokenKey) } catch { return null }
}

function setToken(value) {
  token = value
  try {
    if (value) sessionStorage.setItem(tokenKey, value)
    else sessionStorage.removeItem(tokenKey)
  } catch { /* In restricted browser contexts the session lives in memory. */ }
}

export function clearSession() {
  setToken(null)
  user.value = null
}

export const api = createApi({
  base: import.meta.env.VITE_API_BASE_URL || '/api',
  getToken: () => token,
  onUnauthorized: sentToken => { if (sentToken === token) clearSession() }
})

function assertAdmin(account) {
  if (account?.role !== 'admin' || account?.status !== 'approved') {
    throw new ApiError('当前账号没有后台访问权限。', 403, 'ADMIN_REQUIRED')
  }
}

export async function login(credentials) {
  const result = await api('/admin/login', { method: 'POST', body: credentials, authenticated: false })
  assertAdmin(result?.user)
  if (typeof result.token !== 'string' || !result.token) throw new Error('服务未返回有效会话。')
  setToken(result.token)
  user.value = result.user
}

export async function restoreSession() {
  if (user.value || !token) return user.value
  if (!restoreRequest) {
    const startingToken = token
    restoreRequest = api('/auth/me')
      .then(account => {
        if (startingToken === token) {
          assertAdmin(account)
          user.value = account
        }
        return user.value
      })
      .catch(error => {
        if (startingToken === token && (error.status === 401 || error.status === 403)) clearSession()
        if (error.status === 401 || error.status === 403) return null
        throw error
      })
      .finally(() => { restoreRequest = null })
  }
  return restoreRequest
}

export async function logout() {
  const previousToken = token
  try { if (previousToken) await api('/auth/logout', { method: 'POST' }) }
  finally { if (previousToken === token) clearSession() }
}

export { user }
