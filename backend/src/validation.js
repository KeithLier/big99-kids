import { ApiError } from './errors.js'
import { normalizePhone, validPassword } from './security.js'

export const progressKeys = [
  'big99_kid_profile_v1', 'big99_completed_cells_v3', 'kids_poetry_progress_v1',
  'kids_pinyin_progress_v1', 'kids_english_progress_v1', 'kids_geo_progress_v1',
  'big99_daily_history_v1', 'kids_pinyin_path_v1'
]
export const collections = ['poems', 'pinyin', 'pinyin-path', 'english', 'geography']
const blockedKeys = new Set(['__proto__', 'constructor', 'prototype'])

export function isObject(value) {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}

// Validate iteratively so deeply nested request bodies cannot exhaust the call stack.
function safeTree(value) {
  const remaining = [[value, 0]]
  while (remaining.length) {
    const [item, depth] = remaining.pop()
    if (depth > 20) return false
    if (!item || typeof item !== 'object') continue
    for (const [key, child] of Object.entries(item)) {
      if (blockedKeys.has(key)) return false
      remaining.push([child, depth + 1])
    }
  }
  return true
}

export function parseCredentials(body) {
  const phone = normalizePhone(body?.phone)
  if (!phone) throw new ApiError(400, 'INVALID_PHONE', '请输入有效的中国大陆手机号')
  if (!validPassword(body?.password)) throw new ApiError(400, 'INVALID_PASSWORD', '密码长度应为 8–128 个字符')
  return { phone, password: body.password }
}

export function parseRevision(value) {
  if (!Number.isSafeInteger(value) || value < 0 || value >= 2 ** 32 - 1) {
    throw new ApiError(400, 'INVALID_REVISION', '数据版本无效')
  }
  return value
}

export function parseProgress(body) {
  const revision = parseRevision(body?.revision)
  const records = body?.records
  if (!isObject(records) || !Object.keys(records).every(key => progressKeys.includes(key)) || !safeTree(records)) {
    throw new ApiError(400, 'INVALID_PROGRESS', '学习记录格式无效')
  }
  for (const [key, value] of Object.entries(records)) {
    if (!isObject(value) && !(key === 'big99_kid_profile_v1' && value === null)) {
      throw new ApiError(400, 'INVALID_PROGRESS', '学习记录格式无效')
    }
  }
  const pinyinPath = records.kids_pinyin_path_v1
  if (pinyinPath && (Object.keys(pinyinPath).length > 64 ||
    !Object.entries(pinyinPath).every(([id, completed]) => /^(home|school)-[a-z0-9-]{1,48}$/.test(id) && completed === true))) {
    throw new ApiError(400, 'INVALID_PROGRESS', '拼音课程记录格式无效')
  }
  const profile = records.big99_kid_profile_v1
  if (profile) {
    for (const key of ['name', 'nameText', 'avatar']) {
      if (profile[key] !== undefined && (typeof profile[key] !== 'string' || profile[key].length > 200)) {
        throw new ApiError(400, 'INVALID_PROGRESS', '学习档案中的文字字段无效')
      }
    }
    if (profile.signatureDataUrl && (typeof profile.signatureDataUrl !== 'string' || !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(profile.signatureDataUrl))) {
      throw new ApiError(400, 'INVALID_PROGRESS', '签名图片格式无效')
    }
  }
  return { records, revision }
}

export function publicProgress({ records, revision }) {
  const publicRecords = Object.fromEntries(Object.entries(records).filter(([key]) => progressKeys.includes(key)))
  const profile = publicRecords.big99_kid_profile_v1
  if (isObject(profile)) {
    publicRecords.big99_kid_profile_v1 = Object.fromEntries(
      ['name', 'nameText', 'avatar', 'updatedAt'].filter(key => typeof profile[key] === 'string').map(key => [key, profile[key]])
    )
  }
  return { records: publicRecords, revision }
}

export function parseUserId(value) {
  if (!/^[1-9]\d{0,14}$/.test(value) || !Number.isSafeInteger(Number(value))) {
    throw new ApiError(400, 'INVALID_ID', '用户编号无效')
  }
  return Number(value)
}

export function parseContent(body) {
  const revision = parseRevision(body?.revision)
  if (!isObject(body?.value) || !safeTree(body.value)) {
    throw new ApiError(400, 'INVALID_CONTENT', '课程内容格式无效')
  }
  return { value: body.value, revision }
}

const fixedFields = new Set([
  'id', 'key', 'adcode', 'code', 'keyCode', 'category', 'subGroup', 'group', 'sm', 'jm', 'ym', 'tone',
  'upper', 'lower', 'role', 'type', 'theme', 'stage', 'region', 'capital', 'shortName', 'badgeBg',
  'badgeColor', 'accent', 'cardBg', 'pageBg', 'borderColor', 'themeBg', 'color', 'fill', 'stroke'
])

export function validateContentShape(collection, value, baseline) {
  const remaining = [[value, baseline, collection]]
  while (remaining.length) {
    const [item, original, path] = remaining.pop()
    if (Array.isArray(original)) {
      if (!Array.isArray(item) || item.length !== original.length) return false
      original.forEach((child, index) => remaining.push([item[index], child, `${path}.${index}`]))
    } else if (isObject(original)) {
      const keys = Object.keys(original)
      if (!isObject(item) || Object.keys(item).length !== keys.length || !keys.every(key => Object.hasOwn(item, key))) return false
      if (typeof item.answer === 'string' && Array.isArray(item.options)
        && !item.options.some(option => option === item.answer || option?.word === item.answer || option?.en === item.answer)) return false
      if (collection === 'pinyin-path' && Array.isArray(item.options)
        && new Set(item.options).size !== item.options.length) return false
      keys.forEach(key => remaining.push([item[key], original[key], `${path}.${key}`]))
    } else {
      const field = path.slice(path.lastIndexOf('.') + 1)
      const fixed = fixedFields.has(field) || /^geography\.provinces\.\d+(?:\.cities\.\d+)?\.name$/.test(path)
        || path.startsWith('english.games.letterPairsGroups.')
      if (fixed && item !== original) return false
      if (original === null ? item !== null : typeof item !== typeof original) return false
      if (typeof item === 'number' && !Number.isFinite(item)) return false
    }
  }
  return true
}
