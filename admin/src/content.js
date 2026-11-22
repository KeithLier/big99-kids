export const collections = {
  poems: { label: '古诗词', sections: { items: '诗词篇目', themes: '主题', stages: '学段' } },
  'pinyin-path': { label: '拼音课程', sections: { preschool: '大班启蒙', primary: '小学衔接' } },
  pinyin: { label: '拼音工具箱', sections: { initials: '声母', finals: '韵母', special: '整体认读', recipes: '拼读例组', sounds: '发音表' } },
  english: { label: '英语', sections: { alphabet: '字母', categories: '词汇分类', words: '词汇', scenes: '对话场景', games: '游戏题目' } },
  geography: { label: '地理', sections: { regions: '区域', provinces: '省份和城市', cityHighlights: '城市特色', quiz: '地理问答' } }
}

export function valueAt(value, path) {
  return path.reduce((part, key) => part && Object.hasOwn(part, key) ? part[key] : undefined, value)
}

export function replaceAt(value, [key, ...remaining], replacement) {
  if (key === undefined) return replacement
  if (!value || !Object.hasOwn(value, key)) throw new Error('当前字段已不存在，请重新选择。')
  const updated = replaceAt(value[key], remaining, replacement)
  if (Array.isArray(value)) return value.map((item, index) => index === Number(key) ? updated : item)
  return { ...value, [key]: updated }
}

export function describeChild(value, key) {
  const humanLabel = value && typeof value === 'object'
    ? [value.title, value.name, value.label, value.question, value.en, value.word, value.code, value.id].find(item => typeof item === 'string' && item.length)
    : typeof value === 'string' ? value : ''
  const keyLabel = /^\d+$/.test(key) ? `第 ${Number(key) + 1} 项` : key
  return humanLabel && humanLabel !== key ? `${keyLabel} · ${humanLabel.slice(0, 48)}` : keyLabel
}

function valueType(value) {
  if (value === null) return 'null'
  return Array.isArray(value) ? 'array' : typeof value
}

export function parseSelection(source, original) {
  let value
  try { value = JSON.parse(source) }
  catch { throw new Error('JSON 格式有误，请检查引号、括号和逗号。') }
  if (valueType(value) !== valueType(original)) {
    throw new Error('请保留原字段的数据类型。')
  }
  return value
}
