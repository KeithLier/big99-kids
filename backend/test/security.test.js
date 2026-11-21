import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hashPassword, verifyPassword, issueToken, tokenDigest, normalizePhone } from '../src/security.js'
import { parseProgress, publicProgress } from '../src/validation.js'

test('canonicalizes mainland numbers and rejects invalid identifiers', () => {
  assert.equal(normalizePhone(' +8613800000000 '), '13800000000')
  assert.equal(normalizePhone('19800000001'), '19800000001')
  assert.equal(normalizePhone('12345678901'), null)
  assert.equal(normalizePhone(13800000000), null)
})

test('salts password hashes and verifies in constant-time comparison', async () => {
  const first = await hashPassword('my-test-password')
  assert.notEqual(first, await hashPassword('my-test-password'))
  assert.equal(await verifyPassword('my-test-password', first), true)
  assert.equal(await verifyPassword('different-password', first), false)
  assert.equal(await verifyPassword('my-test-password', 'corrupt'), false)
})

test('stores a deterministic digest rather than an issued token', () => {
  const token = issueToken()
  assert.match(token, /^[A-Za-z0-9_-]{43}$/)
  assert.match(tokenDigest(token), /^[0-9a-f]{64}$/)
  assert.notEqual(tokenDigest(token), token)
  assert.notEqual(tokenDigest(token), tokenDigest(issueToken()))
})

test('allowlists progress keys and strips handwriting data from admin progress', () => {
  const records = { big99_kid_profile_v1: { name: '测试', signatureDataUrl: 'data:image/png;base64,YQ==', strokes: [{ x: 1 }] } }
  const parsed = parseProgress({ revision: 0, records })
  assert.deepEqual(parsed.records, records)
  assert.deepEqual(publicProgress(parsed), { revision: 0, records: { big99_kid_profile_v1: { name: '测试' } } })
  assert.throws(() => parseProgress({ revision: 0, records: { unknown: {} } }), { code: 'INVALID_PROGRESS' })
  assert.throws(() => parseProgress({ revision: -1, records }), { code: 'INVALID_REVISION' })
})
