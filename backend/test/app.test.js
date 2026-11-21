import assert from 'node:assert/strict'
import { once } from 'node:events'
import { test } from 'node:test'
import { createApp } from '../src/app.js'
import { hashPassword } from '../src/security.js'

function memoryStore(admin) {
  const users = new Map([[admin.id, admin]])
  const sessions = new Map()
  const userProgress = new Map()
  const attempts = new Map()
  const original = { items: [{ id: 'poem-1', title: '春晓' }] }
  let content = { value: original, revision: 1 }
  return {
    health() {},
    takeAttempt(bucket, limit) {
      const count = (attempts.get(bucket) || 0) + 1
      attempts.set(bucket, count)
      return count <= limit
    },
    findUserByPhone(phone) { return [...users.values()].find(user => user.phone === phone) },
    register(phone, passwordHash) {
      if (this.findUserByPhone(phone)) return null
      const user = { id: users.size + 1, phone, role: 'student', status: 'pending' }
      users.set(user.id, { ...user, passwordHash })
      return user
    },
    createSession(digest, userId) {
      const user = users.get(userId)
      if (user.status !== 'approved') return null
      sessions.set(digest, userId)
      return user
    },
    findSession(digest) {
      const user = users.get(sessions.get(digest))
      return user?.status === 'approved' ? user : null
    },
    deleteSession(digest) { sessions.delete(digest) },
    listStudents({ status, query, limit, offset }) {
      return [...users.values()].filter(user => user.role === 'student' && (!status || user.status === status) && (!query || user.phone.includes(query)))
        .slice(offset, offset + limit).map(({ passwordHash, ...user }) => user)
    },
    reviewStudent(id, status) {
      const user = users.get(id)
      if (user?.role !== 'student') return null
      if (user.status !== status) {
        user.status = status
        for (const [digest, userId] of sessions) if (userId === id) sessions.delete(digest)
      }
      const { passwordHash, ...record } = user
      return record
    },
    getProgress(id, requireStudent) {
      if (requireStudent && users.get(id)?.role !== 'student') return null
      return userProgress.get(id) || { records: {}, revision: 0 }
    },
    setProgress(id, records, revision) {
      if (this.getProgress(id).revision !== revision) return null
      const result = { records, revision: revision + 1 }
      userProgress.set(id, result)
      return result
    },
    listContent() { return { poems: content } },
    getContentBaseline(collection) { return collection === 'poems' ? original : null },
    updateContent(_collection, value, revision) {
      if (revision !== content.revision) return null
      content = { value, revision: revision + 1 }
      return content
    }
  }
}

test('registration, role checks, administrator approval, learning records and revocation', async t => {
  const admin = { id: 1, phone: '13800000000', role: 'admin', status: 'approved', passwordHash: await hashPassword('admin-example-password') }
  const store = memoryStore(admin)
  const app = createApp({ store, allowedOrigins: ['https://front.example.test'] })
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise(resolve => server.close(resolve)))
  const base = `http://127.0.0.1:${server.address().port}/api`

  async function call(path, { method = 'GET', body, token, origin } = {}) {
    const headers = {}
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    if (token) headers.Authorization = `Bearer ${token}`
    if (origin) headers.Origin = origin
    const response = await fetch(`${base}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
    return { status: response.status, json: await response.json(), response }
  }

  const credentials = { phone: '13800000001', password: 'student-example-password' }
  const created = await call('/auth/register', { method: 'POST', body: credentials })
  assert.equal(created.status, 201)
  const student = created.json.data.user
  assert.equal(student.status, 'pending')
  assert.deepEqual(Object.keys(student).sort(), ['id', 'phone', 'role', 'status'])
  assert.equal((await call('/auth/register', { method: 'POST', body: credentials })).json.error.code, 'PHONE_EXISTS')
  assert.equal((await call('/auth/login', { method: 'POST', body: credentials })).json.error.code, 'ACCOUNT_PENDING')
  assert.equal((await call('/admin/login', { method: 'POST', body: credentials })).json.error.code, 'INVALID_CREDENTIALS')
  assert.equal((await call('/admin/users')).status, 401)

  const adminLogin = await call('/admin/login', { method: 'POST', body: { phone: admin.phone, password: 'admin-example-password' } })
  assert.equal(adminLogin.status, 200)
  const administrator = adminLogin.json.data.token
  assert.equal((await call('/admin/users?status=pending&q=0001', { token: administrator })).json.data[0].id, student.id)
  assert.equal((await call(`/admin/users/${student.id}/status`, { method: 'PATCH', token: administrator, body: { status: 'approved' } })).json.data.status, 'approved')
  const login = await call('/auth/login', { method: 'POST', body: credentials })
  assert.equal(login.json.data.user.status, 'approved')
  const studentToken = login.json.data.token
  assert.equal((await call('/admin/users', { token: studentToken })).status, 403)
  assert.equal((await call('/progress', { token: administrator })).status, 403)
  assert.deepEqual((await call('/progress', { token: studentToken })).json.data, { records: {}, revision: 0 })

  const records = { big99_kid_profile_v1: { name: '测试', signatureDataUrl: 'data:image/png;base64,YQ==', strokes: [{ x: 1 }] } }
  assert.equal((await call('/progress', { method: 'PUT', token: studentToken, body: { records, revision: 0 } })).json.data.revision, 1)
  assert.equal((await call('/progress', { method: 'PUT', token: studentToken, body: { records, revision: 0 } })).status, 409)
  assert.deepEqual((await call(`/admin/users/${student.id}/progress`, { token: administrator })).json.data.records.big99_kid_profile_v1, { name: '测试' })

  const edited = { items: [{ id: 'poem-1', title: '春晓（孟浩然）' }] }
  assert.equal((await call('/admin/content/poems', { method: 'PUT', token: administrator, body: { value: edited, revision: 1 } })).json.data.revision, 2)
  assert.deepEqual((await call('/content', { origin: 'https://front.example.test' })).json.data.poems.value, edited)
  assert.equal((await call('/admin/content/poems', { method: 'PUT', token: administrator, body: { value: { items: [{ id: 'changed', title: '春晓' }] }, revision: 2 } })).status, 400)
  assert.equal((await call('/content', { origin: 'https://unrelated.test' })).status, 403)

  assert.equal((await call(`/admin/users/${student.id}/status`, { method: 'PATCH', token: administrator, body: { status: 'rejected' } })).json.data.status, 'rejected')
  assert.equal((await call('/auth/me', { token: studentToken })).status, 401)
  assert.equal((await call('/auth/login', { method: 'POST', body: credentials })).json.error.code, 'ACCOUNT_REJECTED')
  await call('/auth/logout', { method: 'POST', token: administrator })
  assert.equal((await call('/auth/me', { token: administrator })).status, 401)
})
