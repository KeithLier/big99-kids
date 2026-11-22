const recordTypes = [
  ['big99_kid_profile_v1', '学习档案', record => typeof record?.name === 'string' && record.name.trim() ? record.name : '已保存'],
  ['big99_completed_cells_v3', '大九九', record => `${count(record)} 格`],
  ['kids_poetry_progress_v1', '古诗词', record => `${count(record)} 首`],
  ['kids_pinyin_progress_v1', '拼音', record => `${count(record?.learnedIds)} 个`],
  ['kids_pinyin_path_v1', '拼音课程', record => {
    const ids = Object.keys(record).filter(id => record[id] === true)
    return `大班启蒙 ${ids.filter(id => id.startsWith('home-')).length} 节 · 小学衔接 ${ids.filter(id => id.startsWith('school-')).length} 节`
  }],
  ['kids_english_progress_v1', '英语', record => `${count(record?.learnedWords)} 个单词`],
  ['kids_geo_progress_v1', '地理', record => `${count(record?.exploredProvinces)} 个省份`],
  ['big99_daily_history_v1', '学习历史', record => `${count(record?.days)} 天`]
]

function count(record) {
  return record && typeof record === 'object' ? Object.keys(record).length : 0
}

function omitImages(key, value) {
  if (key === 'signatureDataUrl' || key === 'strokes') return undefined
  return value
}

export function summarizeProgress(records = {}) {
  return recordTypes.filter(([key]) => records[key] != null).map(([key, label, summarize]) => ({
    key, label, summary: summarize(records[key]), details: JSON.stringify(records[key], omitImages, 2)
  }))
}
