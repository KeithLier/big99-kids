import { ALL_POEMS, POETRY_THEMES, STAGE_CATEGORIES } from '../data/index.js'
import {
  SHENGMU_LIST, YUNMU_LIST, ZHENGTI_LIST, PINYIN_SPELL_RECIPES, PINYIN_SOUND_MAP
} from '../data/pinyinData.js'
import { PINYIN_PATH } from '../data/pinyinPath.js'
import {
  ALPHABET_LIST, ENGLISH_WORD_CATEGORIES, ENGLISH_WORDS, PARENT_KID_SCENES, ENGLISH_GAMES
} from '../data/englishData.js'
import { GEO_REGIONS, CHINA_PROVINCES, EXTRA_CITY_HIGHLIGHTS, GEO_QUIZ_QUESTIONS } from '../data/chinaGeoData.js'

const collections = {
  poems: { items: ALL_POEMS, themes: POETRY_THEMES, stages: STAGE_CATEGORIES },
  pinyin: {
    initials: SHENGMU_LIST, finals: YUNMU_LIST, special: ZHENGTI_LIST,
    recipes: PINYIN_SPELL_RECIPES, sounds: PINYIN_SOUND_MAP
  },
  'pinyin-path': PINYIN_PATH,
  english: {
    alphabet: ALPHABET_LIST, categories: ENGLISH_WORD_CATEGORIES, words: ENGLISH_WORDS,
    scenes: PARENT_KID_SCENES, games: ENGLISH_GAMES
  },
  geography: {
    regions: GEO_REGIONS, provinces: CHINA_PROVINCES,
    cityHighlights: EXTRA_CITY_HIGHLIGHTS, quiz: GEO_QUIZ_QUESTIONS
  }
}

// Some recipes reference tone arrays from lessons or preceding recipes. Publish
// each shared array once so an edit cannot be overwritten by another copy.
const publishedTones = new Set(
  [...SHENGMU_LIST, ...YUNMU_LIST, ...ZHENGTI_LIST].map(item => item.tones)
)
const recipeTemplate = PINYIN_SPELL_RECIPES.map(recipe => {
  const { tones, ...details } = recipe
  if (publishedTones.has(tones)) return details
  publishedTones.add(tones)
  return recipe
})

const baseline = JSON.stringify({
  ...collections,
  pinyin: { ...collections.pinyin, recipes: recipeTemplate }
})

const lockedFields = new Set([
  'id', 'key', 'adcode', 'code', 'keyCode', 'category', 'subGroup', 'group',
  'sm', 'jm', 'ym', 'tone', 'upper', 'lower', 'role', 'type', 'theme', 'stage',
  'region', 'capital', 'shortName', 'badgeBg', 'badgeColor', 'accent', 'cardBg',
  'pageBg', 'borderColor', 'themeBg', 'color', 'fill', 'stroke'
])

export function catalogBaseline() {
  return JSON.parse(baseline)
}

function isLocked(path) {
  const field = path[path.length - 1]
  return lockedFields.has(field) ||
    (path[0] === 'geography' && path[1] === 'provinces' && field === 'name') ||
    (path[0] === 'english' && path[1] === 'games' && path[2] === 'letterPairsGroups')
}

function matchesSeed(seed, value, path) {
  if (Array.isArray(seed)) {
    return Array.isArray(value) && seed.length === value.length &&
      seed.every((item, index) => matchesSeed(item, value[index], [...path, index]))
  }
  if (seed !== null && typeof seed === 'object') {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return false
    const keys = Object.keys(seed)
    const validFields = keys.length === Object.keys(value).length && keys.every(key => (
      Object.prototype.hasOwnProperty.call(value, key) && matchesSeed(seed[key], value[key], [...path, key])
    ))
    if (!validFields) return false
    if (typeof seed.answer !== 'string' || !Array.isArray(seed.options)) return true
    return value.options.some(option => [option, option?.en, option?.word].includes(value.answer)) &&
      (path[0] !== 'pinyin-path' || new Set(value.options).size === value.options.length)
  }
  if (seed === null || isLocked(path)) return value === seed
  return typeof value === typeof seed && (typeof value !== 'number' || Number.isFinite(value))
}

function updateLeaves(target, value) {
  for (const [key, item] of Object.entries(value)) {
    if (item !== null && typeof item === 'object') updateLeaves(target[key], item)
    else target[key] = item
  }
}

/** Apply server snapshots before mounting the pages that consume the collections. */
export function applyCatalog(entries) {
  const applied = []
  const seed = catalogBaseline()
  for (const [name, target] of Object.entries(collections)) {
    const value = entries?.[name]?.value
    if (!matchesSeed(seed[name], value, [name])) continue
    updateLeaves(target, value)
    applied.push(name)
  }
  return applied
}
