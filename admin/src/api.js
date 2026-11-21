export class ApiError extends Error {
  constructor(message, status, code) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export function createApi({ base = '/api', fetcher = fetch, getToken = () => null, onUnauthorized = () => {} } = {}) {
  return async (path, { method = 'GET', body, signal, authenticated = true } = {}) => {
    const token = authenticated ? getToken() : null
    let response
    try {
      response = await fetcher(`${base.replace(/\/$/, '')}${path}`, {
        method, signal, credentials: 'omit',
        headers: {
          Accept: 'application/json',
          ...(body !== undefined && { 'Content-Type': 'application/json' }),
          ...(token && { Authorization: `Bearer ${token}` })
        },
        ...(body !== undefined && { body: JSON.stringify(body) })
      })
    } catch (error) {
      if (error.name === 'AbortError') throw error
      throw new ApiError('无法连接服务，请检查网络后重试。', 0, 'NETWORK_ERROR')
    }
    if (response.status === 401 && token) onUnauthorized(token)
    const payload = await response.json().catch(() => null)
    if (!response.ok) {
      throw new ApiError(payload?.error?.message || '请求未完成，请稍后重试。', response.status, payload?.error?.code)
    }
    if (!payload || !Object.hasOwn(payload, 'data')) {
      throw new ApiError('服务响应无法读取，请检查 API 地址。', response.status, 'INVALID_RESPONSE')
    }
    return payload.data
  }
}
