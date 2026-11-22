import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hashPassword, verifyPassword, issueToken, tokenDigest, normalizePhone } from '../src/security.js'
import { collections, parseProgress, publicProgress, validateContentShape } from '../src/validation.js'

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

test('pinyin path progress accepts completion markers and preserves legacy pinyin data', () => {
  const key = 'kids_pinyin_path_v1'
  const records = { [key]: { 'home-sounds': true, 'school-writing': true }, kids_pinyin_progress_v1: { learnedIds: { a: true } } }
  assert.deepEqual(publicProgress(parseProgress({ records, revision: 1 })).records, records)
  for (const path of [{ 'home-sounds': false }, { 'unknown-lesson': true }, Array(3), { 'school-writing': {} }]) {
    assert.throws(() => parseProgress({ records: { [key]: path }, revision: 1 }), { code: 'INVALID_PROGRESS' })
  }
})

test('pinyin path content preserves lesson IDs and a unique offered answer', () => {
  const key = 'pinyin-path'
  assert.ok(collections.includes(key))
  const baseline = { preschool: [{ id: 'home-sounds', questions: [{ options: ['猫', '狗', '鸟'], answer: '猫' }] }] }
  const value = structuredClone(baseline)
  const lesson = value.preschool[0]
  lesson.questions[0].answer = '鸟'
  assert.equal(validateContentShape(key, value, baseline), true)
  lesson.questions[0].options[1] = '鸟'
  assert.equal(validateContentShape(key, value, baseline), false)
  lesson.questions[0].options[1] = '狗'
  lesson.id = 'home-replacement'
  assert.equal(validateContentShape(key, value, baseline), false)
})
