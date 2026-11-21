import express from 'express'
import { ApiError } from './errors.js'
import { bearerToken, dummyPasswordHash, hashPassword, issueToken, tokenDigest, verifyPassword } from './security.js'
import { collections, parseContent, parseCredentials, parseProgress, parseUserId, publicProgress, validateContentShape } from './validation.js'

const hour = 60 * 60 * 1000
const localOrigins = ['localhost', '127.0.0.1'].flatMap(host => [4173, 4174, 5173, 5174].map(port => `http://${host}:${port}`))
const allStatuses = ['pending', 'approved', 'rejected']

function success(res, payload, status = 200) {
  return res.status(status).json({ data: payload })
}

function studentStatusError(status) {
  if (status === 'pending') return new ApiError(403, 'ACCOUNT_PENDING', '账号正在等待管理员审核')
  if (status === 'rejected') return new ApiError(403, 'ACCOUNT_REJECTED', '账号未通过审核，请联系管理员')
  return new ApiError(401, 'INVALID_CREDENTIALS', '手机号或密码有误')
}

const authRequired = () => new ApiError(401, 'UNAUTHENTICATED', '请先登录')
const stale = () => new ApiError(409, 'CONFLICT', '数据已更新，请重新加载后再保存')
const userNotFound = () => new ApiError(404, 'USER_NOT_FOUND', '未找到该学生')

function userInfo({ id, phone, role, status }) {
  return { id, phone, role, status }
}

function pageNumber(value, fallback, min, max) {
  if (value === undefined) return fallback
  if (typeof value !== 'string' || !/^\d{1,9}$/.test(value) || Number(value) < min || Number(value) > max) {
    throw new ApiError(400, 'INVALID_FILTER', '分页参数无效')
  }
  return Number(value)
}

export function createApp({ store, app = express(), allowedOrigins, env = process.env }) {
  const origins = new Set(allowedOrigins ?? (env.CORS_ORIGINS?.split(',').map(value => value.trim()).filter(Boolean)
    ?? (env.NODE_ENV === 'production' ? [] : localOrigins)))
  app.disable('x-powered-by')
  app.set('trust proxy', env.VERCEL === '1' ? 1 : false)
  app.use((req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
    res.vary('Origin')
    const origin = req.get('Origin')
    if (origin && !origins.has(origin)) return next(new ApiError(403, 'ORIGIN_NOT_ALLOWED', '此站点无法访问接口'))
    if (origin) {
      res.set({
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, OPTIONS',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type'
      })
      if (req.method === 'OPTIONS') return res.sendStatus(204)
    }
    next()
  })
  app.use(express.json({ limit: '2mb' }))

  async function throttle(scope, phone, ip, perPhone, perIp) {
    const ipAccepted = await store.takeAttempt(tokenDigest(`${scope}:ip:${ip || 'unknown'}`), perIp)
    const phoneAccepted = ipAccepted && await store.takeAttempt(tokenDigest(`${scope}:phone:${phone}`), perPhone)
    if (!phoneAccepted) throw new ApiError(429, 'RATE_LIMITED', '尝试次数过多，请稍后重试')
  }

  const requireRole = role => async (req, _res, next) => {
    const token = bearerToken(req.get('Authorization'))
    if (!token) throw authRequired()
    const digest = tokenDigest(token)
    const user = await store.findSession(digest)
    if (!user) throw authRequired()
    if (role && user.role !== role) throw new ApiError(403, 'FORBIDDEN', '没有权限执行此操作')
    req.account = user
    req.sessionDigest = digest
    next()
  }

  const login = role => async (req, res) => {
    const { phone, password } = parseCredentials(req.body)
    await throttle(`login:${role}`, phone, req.ip, 10, 100)
    const user = await store.findUserByPhone(phone)
    const valid = await verifyPassword(password, user?.passwordHash ?? dummyPasswordHash)
    if (!user || !valid || user.role !== role) throw studentStatusError()
    if (user.status !== 'approved') throw role === 'student' ? studentStatusError(user.status) : studentStatusError()
    const token = issueToken()
    const expiry = Date.now() + (role === 'admin' ? 12 : 7 * 24) * hour
    const active = await store.createSession(tokenDigest(token), user.id, new Date(expiry))
    if (!active) throw authRequired()
    return success(res, { token, user: userInfo(active) })
  }

  app.get('/api/health', async (_req, res) => {
    try {
      await store.health()
      return success(res, { status: 'ok' })
    } catch {
      throw new ApiError(503, 'DB_UNAVAILABLE', '数据库暂不可用')
    }
  })

  app.post('/api/auth/register', async (req, res) => {
    const { phone, password } = parseCredentials(req.body)
    await throttle('register', phone, req.ip, 4, 35)
    const user = await store.register(phone, await hashPassword(password))
    if (!user) throw new ApiError(409, 'PHONE_EXISTS', '该手机号已注册')
    return success(res, { user }, 201)
  })
  app.post('/api/auth/login', login('student'))
  app.post('/api/admin/login', login('admin'))
  app.get('/api/auth/me', requireRole(), (req, res) => success(res, userInfo(req.account)))
  app.post('/api/auth/logout', requireRole(), async (req, res) => {
    await store.deleteSession(req.sessionDigest)
    return success(res, { loggedOut: true })
  })

  app.get('/api/admin/users', requireRole('admin'), async (req, res) => {
    const { status, q, limit, offset } = req.query
    if (status && !allStatuses.includes(status)) throw new ApiError(400, 'INVALID_FILTER', '审核状态筛选无效')
    if (q && (typeof q !== 'string' || !/^\d{1,11}$/.test(q))) throw new ApiError(400, 'INVALID_FILTER', '手机号筛选无效')
    return success(res, await store.listStudents({
      status, query: q, limit: pageNumber(limit, 100, 1, 200), offset: pageNumber(offset, 0, 0, 1000000)
    }))
  })
  app.patch('/api/admin/users/:id/status', requireRole('admin'), async (req, res) => {
    const id = parseUserId(req.params.id)
    const status = req.body?.status
    if (!['approved', 'rejected'].includes(status)) throw new ApiError(400, 'INVALID_STATUS', '只能通过或驳回审核')
    const user = await store.reviewStudent(id, status, req.account.id)
    if (!user) throw userNotFound()
    return success(res, user)
  })
  app.get('/api/admin/users/:id/progress', requireRole('admin'), async (req, res) => {
    const progress = await store.getProgress(parseUserId(req.params.id), true)
    if (!progress) throw userNotFound()
    return success(res, publicProgress(progress))
  })
  app.get('/api/progress', requireRole('student'), async (req, res) => {
    return success(res, await store.getProgress(req.account.id))
  })
  app.put('/api/progress', requireRole('student'), async (req, res) => {
    const { records, revision } = parseProgress(req.body)
    const progress = await store.setProgress(req.account.id, records, revision)
    if (!progress) throw stale()
    return success(res, progress)
  })

  app.get('/api/content', async (_req, res) => success(res, await store.listContent()))
  app.get('/api/admin/content', requireRole('admin'), async (_req, res) => success(res, await store.listContent()))
  app.put('/api/admin/content/:collection', requireRole('admin'), async (req, res) => {
    const { collection } = req.params
    if (!collections.includes(collection)) throw new ApiError(404, 'CONTENT_NOT_FOUND', '未找到该课程内容')
    const baseline = await store.getContentBaseline(collection)
    if (!baseline) throw new ApiError(404, 'CONTENT_NOT_FOUND', '课程内容尚未导入')
    const { revision, value } = parseContent(req.body)
    if (!validateContentShape(collection, value, baseline)) {
      throw new ApiError(400, 'INVALID_CONTENT', '请保留已有条目、标识和字段结构')
    }
    const content = await store.updateContent(collection, value, revision)
    if (!content) throw stale()
    return success(res, content)
  })

  app.use((_req, _res, next) => next(new ApiError(404, 'NOT_FOUND', '未找到接口')))
  app.use((error, _req, res, _next) => {
    if (error instanceof ApiError) {
      if (error.status === 429) res.set('Retry-After', '900')
      return res.status(error.status).json({ error: { code: error.code, message: error.message } })
    }
    if (error.type === 'entity.too.large') return res.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE', message: '提交的数据过大' } })
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: { code: 'INVALID_JSON', message: '请求 JSON 格式无效' } })
    console.error('[kids-study-backend] request_failed')
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: '服务暂不可用，请稍后重试' } })
  })
  return app
}
