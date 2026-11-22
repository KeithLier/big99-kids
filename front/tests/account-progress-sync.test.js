import test from 'node:test'
import assert from 'node:assert/strict'
import { closeProgress, completedPinyinLessons, completePinyinLesson, flushProgress, openProgress, readProgress, writeProgress, progressStatus } from '../src/services/progressStore.js'

const skills = 'kids_pinyin_progress_v1'
const poetry = 'kids_poetry_progress_v1'
const result = (data, status = 200) => Response.json(status === 409 ? { error: { code: 'CONFLICT' } } : { data }, { status })

function prepare(t) {
  const realFetch = globalThis.fetch
  const realWindow = globalThis.window
  const drafts = new Map()
  globalThis.window = { sessionStorage: {
    getItem: key => drafts.get(key),
    setItem: (key, value) => drafts.set(key, value),
    removeItem: key => drafts.delete(key)
  } }
  t.after(() => {
    closeProgress()
    globalThis.fetch = realFetch
    globalThis.window = realWindow
  })
}

test('progress rebases a concurrent change while preserving unrelated course data', async t => {
  prepare(t)
  let server = { records: { [poetry]: { poem1: { stars: 3 } } }, revision: 2 }
  globalThis.fetch = async (_url, request) => {
    assert.equal(request.headers.Authorization, 'Bearer session-one')
    if (request.method === 'GET') return result(server)
    const sent = JSON.parse(request.body)
    if (sent.revision !== server.revision) return result(null, 409)
    server = { records: sent.records, revision: sent.revision + 1 }
    return result(server)
  }
  openProgress(1, 'session-one', { records: {}, revision: 1 })
  writeProgress(skills, { learnedIds: { b: true } })
  assert.equal(await flushProgress(), true)
  assert.deepEqual(server.records, { [poetry]: { poem1: { stars: 3 } }, [skills]: { learnedIds: { b: true } } })
  writeProgress(skills, null)
  assert.equal(await flushProgress(), true)
  assert.equal(skills in server.records, false)
})

test('unsent changes are recovered only for the same account in this tab', async t => {
  prepare(t)
  globalThis.fetch = async () => { throw new Error('offline') }
  openProgress(1, 'session-one', { records: {}, revision: 0 })
  writeProgress(skills, { learnedIds: { a: true } })
  assert.equal(await flushProgress(), false)
  assert.equal(progressStatus.value, 'error')
  closeProgress()
  openProgress(2, 'session-two', { records: {}, revision: 0 })
  assert.deepEqual(readProgress(skills), { enabled: true, value: undefined })
  closeProgress()
  openProgress(1, 'session-one-new', { records: {}, revision: 0 })
  assert.deepEqual(readProgress(skills).value, { learnedIds: { a: true } })
})

test('completing a pinyin lesson preserves completions from another device after a conflict', async t => {
  prepare(t)
  const path = 'kids_pinyin_path_v1'
  const previous = { 'home-sounds': true }
  let server = { records: { [path]: { ...previous, 'school-writing': true } }, revision: 2 }
  globalThis.fetch = async (_url, request) => {
    if (request.method === 'GET') return result(server)
    const { records, revision } = JSON.parse(request.body)
    if (revision !== server.revision) return result(null, 409)
    server = { records, revision: revision + 1 }
    return result(server)
  }
  openProgress(1, 'session-one', { records: { [path]: previous }, revision: 1 })
  completePinyinLesson('home-rhyme')
  assert.equal(await flushProgress(), true)
  const expected = { ...previous, 'school-writing': true, 'home-rhyme': true }
  assert.deepEqual(server.records[path], expected)
  assert.deepEqual(completedPinyinLessons.value, expected)
  closeProgress()
  assert.deepEqual(completedPinyinLessons.value, {})
})
