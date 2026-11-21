const base = (import.meta.env?.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(message, code, status) {
    super(message)
    this.code = code
    this.status = status
  }
}

export async function api(path, { token, body, method = body === undefined ? 'GET' : 'POST', timeout = 10000 } = {}) {
  let response
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    response = await fetch(`${base}${path}`, {
      method,
      cache: 'no-store',
      signal: controller.signal,
      credentials: 'omit',
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {})
    })
  } catch {
    throw new ApiError('无法连接学习服务，请稍后重试。', 'NETWORK', 0)
  } finally {
    clearTimeout(timer)
  }
  const payload = await response.json().catch(() => null)
  if (!response.ok || !payload || !Object.prototype.hasOwnProperty.call(payload, 'data')) {
    throw new ApiError(payload?.error?.message || '学习服务暂时无法响应。', payload?.error?.code || 'BAD_RESPONSE', response.status)
  }
  return payload.data
}
