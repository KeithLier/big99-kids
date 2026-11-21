<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { collections, describeChild, parseSelection, replaceAt, valueAt } from '../content.js'
import { api } from '../session.js'

const entries = ref({})
const collection = ref('poems')
const path = ref([])
const draft = ref('')
const childQuery = ref('')
const loading = ref(false)
const saving = ref(false)
const conflict = ref(false)
const pageError = ref('')
const editorError = ref('')
const notice = ref('')
let request

const entry = computed(() => entries.value[collection.value])
const selected = computed(() => valueAt(entry.value?.value, path.value))
const isText = computed(() => typeof selected.value === 'string')
const baseline = computed(() => isText.value ? selected.value : JSON.stringify(selected.value, null, 2) ?? '')
const dirty = computed(() => draft.value !== baseline.value)
const children = computed(() => {
  if (!selected.value || typeof selected.value !== 'object') return []
  const filter = childQuery.value.trim().toLocaleLowerCase()
  return Object.entries(selected.value).map(([key, value]) => ({
    key, label: path.value.length === 0 && collections[collection.value].sections[key]
      ? collections[collection.value].sections[key] : describeChild(value, key)
  })).filter(({ label }) => !filter || label.toLocaleLowerCase().includes(filter))
})
const breadcrumbs = computed(() => [collections[collection.value].label, ...path.value.map((key, index) => {
  if (index === 0) return collections[collection.value].sections[key] || key
  return describeChild(valueAt(entry.value?.value, path.value.slice(0, index + 1)), key)
})])

function canLeaveDraft() {
  if (saving.value) return false
  return !dirty.value || window.confirm('当前修改尚未保存。放弃这些修改？')
}

function refreshDraft() {
  draft.value = baseline.value
  childQuery.value = ''
  editorError.value = ''
}

function goTo(next) {
  if (!canLeaveDraft()) return
  path.value = next
  notice.value = ''
  refreshDraft()
}

function pickCollection(id) {
  if (collection.value === id || !canLeaveDraft()) return
  collection.value = id
  path.value = []
  conflict.value = false
  notice.value = ''
  refreshDraft()
}

async function load(ask = false) {
  if (ask && !canLeaveDraft()) return
  request?.abort()
  const active = new AbortController()
  request = active
  loading.value = true
  pageError.value = ''
  try {
    const result = await api('/admin/content', { signal: active.signal })
    if (request !== active) return
    entries.value = result
    if (selected.value === undefined) path.value = []
    conflict.value = false
    notice.value = ask ? '已读取服务器上的最新内容。' : ''
    refreshDraft()
  } catch (failure) {
    if (request === active && failure.name !== 'AbortError') pageError.value = failure.message
  } finally {
    if (request === active) loading.value = false
  }
}

async function save() {
  if (!entry.value || !dirty.value || loading.value || saving.value || conflict.value) return
  editorError.value = ''
  notice.value = ''
  const id = collection.value
  const current = entry.value
  try {
    const edited = isText.value ? draft.value : parseSelection(draft.value, selected.value)
    const value = replaceAt(current.value, path.value, edited)
    saving.value = true
    entries.value = { ...entries.value, [id]: await api(`/admin/content/${id}`, {
      method: 'PUT', body: { value, revision: current.revision }
    }) }
    refreshDraft()
    notice.value = '内容已保存。学员下次读取课程时将看到更新。'
  } catch (failure) {
    conflict.value = failure.status === 409
    editorError.value = conflict.value ? '内容已被其他操作更新。请先复制当前草稿，再读取最新版本。' : failure.message
  } finally { saving.value = false }
}

function onWindowExit(event) {
  if (dirty.value || saving.value) {
    event.preventDefault()
    event.returnValue = true
  }
}

onMounted(() => { load(); window.addEventListener('beforeunload', onWindowExit) })
onBeforeUnmount(() => { request?.abort(); window.removeEventListener('beforeunload', onWindowExit) })
onBeforeRouteLeave(to => to.name === 'login' || canLeaveDraft())
</script>

<template>
  <section aria-labelledby="content-title">
    <header class="page-heading">
      <div><p class="eyebrow">课程维护</p><h1 id="content-title">课程内容</h1><p class="muted">选择一门课程和需要修改的条目。保存前会校验内容结构。</p></div>
      <button type="button" class="button button-light" :disabled="loading || saving" @click="load(true)">{{ conflict ? '读取最新版本' : '刷新内容' }}</button>
    </header>
    <p v-if="pageError" class="notice notice-error" role="alert">{{ pageError }}</p>
    <p v-if="loading" class="panel empty" role="status">正在读取课程内容…</p>
    <div v-else class="content-grid">
      <nav aria-label="课程分类" class="panel content-subjects">
        <h2>课程</h2>
        <button v-for="(item, id) in collections" :key="id" type="button" class="subject-button" :disabled="saving" :aria-pressed="id === collection" @click="pickCollection(id)">{{ item.label }}<span aria-hidden="true">›</span></button>
      </nav>
      <section v-if="entry" class="panel editor-panel" aria-labelledby="editor-title">
        <div class="editor-heading"><h2 id="editor-title">{{ collections[collection].label }}</h2><span class="muted">版本 {{ entry.revision }}</span></div>
        <nav v-if="path.length" class="breadcrumbs" aria-label="内容位置">
          <template v-for="(part, index) in breadcrumbs" :key="index">
            <span v-if="index" aria-hidden="true">/</span>
            <button v-if="index < breadcrumbs.length - 1" type="button" class="back-link" :disabled="saving" @click="goTo(path.slice(0, index))">{{ part }}</button>
            <span v-else aria-current="location">{{ part }}</span>
          </template>
        </nav>
        <div v-if="children.length || childQuery" class="child-picker">
          <label for="content-filter">查找子条目<input id="content-filter" v-model="childQuery" type="search" placeholder="按标题或字段查找" /></label>
          <div class="child-list" role="group" aria-label="子条目">
            <button v-for="child in children" :key="child.key" type="button" class="button button-light" :disabled="saving" @click="goTo([...path, child.key])">{{ child.label }} ›</button>
            <p v-if="!children.length" class="muted">没有匹配的子条目。</p>
          </div>
        </div>
        <form class="form-stack" @submit.prevent="save">
          <label for="content-json">{{ isText ? '字段文本' : path.length ? '当前条目 JSON' : '完整课程 JSON' }}
            <textarea id="content-json" v-model="draft" :class="{ 'plain-text': isText }" :disabled="saving" :spellcheck="isText" :rows="isText ? 5 : 14" aria-describedby="content-hint" :aria-invalid="Boolean(editorError && !conflict)"></textarea>
          </label>
          <p id="content-hint" class="muted">{{ isText ? '编辑后保存可更新课程文本。' : '可以继续打开子条目，直接编辑其中的文本字段。' }}课程 ID、编码及结构由服务端保护。</p>
          <p v-if="editorError" class="notice notice-error" role="alert">{{ editorError }}</p>
          <p v-if="notice" class="notice notice-success" role="status">{{ notice }}</p>
          <div class="actions editor-actions">
            <button type="button" class="button button-light" :disabled="!dirty || saving" @click="refreshDraft">撤销草稿</button>
            <button class="button button-primary" :disabled="!dirty || saving || conflict">{{ saving ? '保存中…' : '保存到课程' }}</button>
          </div>
        </form>
      </section>
      <p v-else-if="!pageError" class="panel empty">课程数据尚未导入。请完成后端内容初始化后刷新。</p>
    </div>
  </section>
</template>
