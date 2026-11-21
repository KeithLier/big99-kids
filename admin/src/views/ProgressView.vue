<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { summarizeProgress } from '../progress.js'
import { api } from '../session.js'

const props = defineProps({ id: { type: String, required: true } })
const progress = ref(null)
const error = ref('')
const pending = ref(false)
const entries = computed(() => summarizeProgress(progress.value?.records || {}))
let request

async function load() {
  request?.abort()
  const active = new AbortController()
  request = active
  pending.value = true
  error.value = ''
  try {
    const result = await api(`/admin/users/${encodeURIComponent(props.id)}/progress`, { signal: active.signal })
    if (active === request) progress.value = result
  } catch (failure) {
    if (active === request && failure.name !== 'AbortError') error.value = failure.message
  } finally {
    if (active === request) pending.value = false
  }
}

onMounted(load)
onBeforeUnmount(() => request?.abort())
</script>

<template>
  <section aria-labelledby="progress-title">
    <RouterLink class="back-link" :to="{ name: 'users' }">← 返回学习账号</RouterLink>
    <header class="page-heading">
      <div><p class="eyebrow">账号管理</p><h1 id="progress-title">学习记录</h1><p class="muted">学员编号 {{ id }}<span v-if="progress"> · 数据版本 {{ progress.revision }}</span></p></div>
      <button type="button" class="button button-light" :disabled="pending" @click="load">刷新记录</button>
    </header>
    <p v-if="pending" class="panel empty" role="status">正在读取学习记录…</p>
    <p v-else-if="error" class="notice notice-error" role="alert">{{ error }}</p>
    <p v-else-if="!entries.length" class="panel empty">该学员还没有同步过学习记录。</p>
    <div v-else class="progress-grid">
      <section v-for="entry in entries" :key="entry.key" class="panel progress-card">
        <h2>{{ entry.label }}</h2>
        <p class="progress-value">{{ entry.summary }}</p>
        <details><summary>查看字段</summary><pre>{{ entry.details }}</pre></details>
      </section>
    </div>
  </section>
</template>
