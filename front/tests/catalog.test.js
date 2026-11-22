import test from 'node:test'
import assert from 'node:assert/strict'
import { applyCatalog, catalogBaseline } from '../src/services/catalog.js'
import { ALL_POEMS, getPoemById } from '../src/data/index.js'
import { ALL_PINYIN_ITEMS, PINYIN_SPELL_RECIPES } from '../src/data/pinyinData.js'
import { PINYIN_PATH } from '../src/data/pinyinPath.js'
import { CHINA_PROVINCES, getCityEncyclopedia } from '../src/data/chinaGeoData.js'
import { ENGLISH_WORDS } from '../src/data/englishData.js'

test('published text updates the content already consumed by each learning view', () => {
  const baseline = catalogBaseline()
  const published = catalogBaseline()
  published.poems.items[0].title = '咏鹅 · 课文更新'
  published.pinyin.initials[0].tones[0].word = '新例词'
  published.pinyin.recipes[0].ruleTip = '新拼读提示'
  published.english.words.animals[0].cn = '动物新译名'
  published.geography.provinces[0].cities[0].sceneryName = '景观 A & B <儿童版>'
  published.geography.provinces[0].cities[0].scenery = '一'.repeat(15) + '🌈与美景\ud800'
  const entries = Object.fromEntries(Object.entries(published).map(([key, value]) => [key, { value, revision: 2 }]))
  try {
    assert.deepEqual(applyCatalog(entries), ['poems', 'pinyin', 'pinyin-path', 'english', 'geography'])
    assert.equal(getPoemById(ALL_POEMS[0].id).title, published.poems.items[0].title)
    assert.equal(ALL_PINYIN_ITEMS[0].tones[0].word, '新例词')
    assert.equal(PINYIN_SPELL_RECIPES[0].tones[0].word, '新例词')
    assert.equal(PINYIN_SPELL_RECIPES[0].ruleTip, '新拼读提示')
    assert.equal(ENGLISH_WORDS.animals[0].cn, '动物新译名')
    const city = getCityEncyclopedia(CHINA_PROVINCES[0], CHINA_PROVINCES[0].cities[0].name)
    assert.equal(city.sceneryName, '景观 A & B <儿童版>')
    assert.ok(decodeURIComponent(city.images[0].url).includes('景观 A &amp; B &lt;儿童版&gt;'))
    assert.ok(decodeURIComponent(city.images[0].url).includes('🌈'))
    assert.deepEqual(catalogBaseline(), baseline)
  } finally {
    applyCatalog(Object.fromEntries(Object.entries(baseline).map(([key, value]) => [key, { value }])))
  }
})

test('pinyin path has stable stage identities and playable questions, and accepts published lesson text', () => {
  const seed = catalogBaseline()['pinyin-path']
  const ids = new Set()
  for (const [stage, lessons] of Object.entries(seed)) {
    for (const lesson of lessons) {
      assert.match(lesson.id, stage === 'preschool' ? /^home-/ : /^school-/)
      assert.equal(ids.has(lesson.id), false)
      ids.add(lesson.id)
      assert.ok(lesson.examples.length > 0)
      assert.ok(lesson.questions.length > 0)
      for (const question of lesson.questions) {
        assert.equal(new Set(question.options).size, question.options.length)
        assert.ok(question.options.includes(question.answer))
      }
    }
  }
  const value = catalogBaseline()['pinyin-path']
  value.preschool[0].title = '新版听音活动'
  try {
    assert.deepEqual(applyCatalog({ 'pinyin-path': { value } }), ['pinyin-path'])
    assert.equal(PINYIN_PATH.preschool[0].title, '新版听音活动')
    value.preschool[0].questions[0].options[0] = value.preschool[0].questions[0].options[1]
    assert.deepEqual(applyCatalog({ 'pinyin-path': { value } }), [])
  } finally {
    applyCatalog({ 'pinyin-path': { value: seed } })
  }
})

test('quiz edits are accepted only when the replacement answer is offered', () => {
  const { geography } = catalogBaseline()
  geography.quiz[0].answer = '全新的答案'
  assert.deepEqual(applyCatalog({ geography: { value: geography } }), [])
  geography.quiz[0].options[0] = geography.quiz[0].answer
  try {
    assert.deepEqual(applyCatalog({ geography: { value: geography } }), ['geography'])
  } finally {
    applyCatalog({ geography: { value: catalogBaseline().geography } })
  }
})

test('a malformed collection or changed route identity leaves the collection unchanged', () => {
  const baseline = catalogBaseline()
  const broken = catalogBaseline()
  broken.poems.items[0].title = '不能部分应用'
  broken.poems.items[1].id = 'invalid-route'
  broken.pinyin.initials.pop()
  broken['pinyin-path'].preschool[0].id = 'home-replacement'
  broken.english.words.animals[0].cn = 123
  broken.geography.provinces[0].cities[0].name = '改变城市标识'
  assert.deepEqual(applyCatalog(Object.fromEntries(Object.entries(broken).map(([key, value]) => [key, { value }]))), [])
  assert.equal(ALL_POEMS[0].title, baseline.poems.items[0].title)
  assert.equal(ALL_PINYIN_ITEMS[0].id, baseline.pinyin.initials[0].id)
  assert.equal(ENGLISH_WORDS.animals[0].cn, baseline.english.words.animals[0].cn)
  assert.equal(CHINA_PROVINCES[0].cities[0].name, baseline.geography.provinces[0].cities[0].name)
})
