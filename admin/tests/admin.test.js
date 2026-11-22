import test from 'node:test'
import assert from 'node:assert/strict'
import { createApi } from '../src/api.js'
import { parseSelection, replaceAt, valueAt } from '../src/content.js'
import { summarizeProgress } from '../src/progress.js'

test('saving an edited nested lesson preserves sibling data and revision conflicts are actionable', async () => {
  const original = { words: { fruit: [{ id: 'apple', zh: '苹果' }, { id: 'pear', zh: '梨' }] } }
  const path = ['words', 'fruit', '1', 'zh']
  const value = replaceAt(original, path, parseSelection('"雪梨"', valueAt(original, path)))
  assert.equal(valueAt(value, path), '雪梨')
  assert.equal(valueAt(original, path), '梨')
  assert.equal(value.words.fruit[0], original.words.fruit[0])
  assert.throws(() => parseSelection('["雪梨"]', valueAt(original, path)), /数据类型/)
  const api = createApi({
    base: 'https://api.example.test/api/',
    getToken: () => 'local-test-session',
    fetcher: async (url, options) => {
      assert.equal(url, 'https://api.example.test/api/admin/content/english')
      assert.equal(options.headers.Authorization, 'Bearer local-test-session')
      assert.equal(JSON.parse(options.body).revision, 7)
      return Response.json({ error: { code: 'REVISION_CONFLICT', message: '内容已经更新。' } }, { status: 409 })
    }
  })
  await assert.rejects(api('/admin/content/english', { method: 'PUT', body: { value, revision: 7 } }), { status: 409, code: 'REVISION_CONFLICT', message: '内容已经更新。' })
})

test('an expired authenticated operation clears its own token, while login does not send it', async () => {
  const tokens = []
  const api = createApi({
    getToken: () => 'old-session',
    onUnauthorized: token => tokens.push(token),
    fetcher: async (_, options) => {
      if (options.method === 'POST') assert.equal(options.headers.Authorization, undefined)
      return Response.json({ error: { code: 'UNAUTHORIZED', message: '请登录。' } }, { status: 401 })
    }
  })
  await assert.rejects(api('/auth/me'), { status: 401 })
  await assert.rejects(api('/admin/login', { method: 'POST', authenticated: false }), { status: 401 })
  assert.deepEqual(tokens, ['old-session'])
})

test('learning records show progress without embedding handwritten images or stroke data', () => {
  const records = summarizeProgress({
    big99_kid_profile_v1: { name: '学员', signatureDataUrl: 'data:image/png;base64,abc', strokes: [[1, 2]] },
    kids_english_progress_v1: { learnedWords: { apple: true, bear: true } }
  })
  assert.equal(records[0].summary, '学员')
  assert.equal(records[1].summary, '2 个单词')
  assert.deepEqual(JSON.parse(records[0].details), { name: '学员' })
})

test('pinyin path summary counts each stage independently from toolbox cards', () => {
  const records = summarizeProgress({
    kids_pinyin_progress_v1: { learnedIds: { a: true } },
    kids_pinyin_path_v1: { 'home-sounds': true, 'home-beats': true, 'school-writing': true }
  })
  assert.deepEqual(records.map(({ summary }) => summary), ['1 个', '大班启蒙 2 节 · 小学衔接 1 节'])
})
