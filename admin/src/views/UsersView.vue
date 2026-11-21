<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { api } from '../session.js'

const props = defineProps({ reviewOnly: Boolean })
const query = ref('')
const status = ref('')
const users = ref([])
const page = ref(0)
const hasNext = ref(false)
const pageSize = 25
const pending = ref(false)
const notice = ref('')
const error = ref('')
const decision = ref(null)
const saving = ref(false)
let request
let filters = new URLSearchParams()

const title = computed(() => props.reviewOnly ? '注册审核' : '学习账号')
const statusLabels = { pending: '待审核', approved: '已通过', rejected: '已拒绝' }
const resultLabel = computed(() => props.reviewOnly ? '本页待审核申请' : '本页匹配账号')

function dateLabel(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.valueOf()) ? '—' : new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function applyFilters() {
  filters = new URLSearchParams()
  const filter = props.reviewOnly ? 'pending' : status.value
  if (filter) filters.set('status', filter)
  if (query.value.trim()) filters.set('q', query.value.trim())
  notice.value = ''
  return load(0)
}

async function load(index = page.value) {
  request?.abort()
  const active = new AbortController()
  request = active
  pending.value = true
  error.value = ''
  const params = new URLSearchParams(filters)
  params.set('limit', String(pageSize + 1))
  params.set('offset', String(index * pageSize))
  try {
    const result = await api(`/admin/users?${params}`, { signal: active.signal })
    if (active !== request) return
    if (index && !result.length) return load(index - 1)
    page.value = index
    hasNext.value = result.length > pageSize
    users.value = result.slice(0, pageSize)
  } catch (failure) {
    if (active === request && failure.name !== 'AbortError') error.value = failure.message
  } finally {
    if (active === request) pending.value = false
  }
}

function choose(account, next) {
  notice.value = ''
  decision.value = { account, next }
}

async function saveDecision() {
  if (saving.value || !decision.value) return
  const { account, next } = decision.value
  saving.value = true
  error.value = ''
  try {
    await api(`/admin/users/${encodeURIComponent(account.id)}/status`, { method: 'PATCH', body: { status: next } })
    decision.value = null
    users.value = users.value.filter(row => row.id !== account.id)
    notice.value = `已${next === 'approved' ? '通过' : '拒绝'} ${account.phone} 的注册申请。`
    await load()
  } catch (failure) { error.value = failure.message }
  finally { saving.value = false }
}

onMounted(applyFilters)
onBeforeUnmount(() => request?.abort())
</script>

<template>
  <section aria-labelledby="users-title">
    <header class="page-heading">
      <div>
        <p class="eyebrow">账号管理</p>
        <h1 id="users-title">{{ title }}</h1>
        <p class="muted">{{ reviewOnly ? '审核新注册申请。通过后，学员即可使用手机号登录。' : '按手机号或审核状态查询账号，查看各学科的学习记录。' }}</p>
      </div>
      <div class="count-card" aria-live="polite"><span>{{ resultLabel }}</span><strong>{{ pending || error ? '—' : users.length }}</strong></div>
    </header>

    <div class="panel">
      <form class="filter-bar" aria-label="筛选账号" @submit.prevent="applyFilters">
        <label for="account-search">手机号
          <input id="account-search" v-model="query" type="search" inputmode="numeric" pattern="[0-9]{1,11}" placeholder="输入手机号查找" maxlength="11" />
        </label>
        <label v-if="!reviewOnly" for="account-status">审核状态
          <select id="account-status" v-model="status">
            <option value="">全部状态</option>
            <option v-for="(label, value) in statusLabels" :key="value" :value="value">{{ label }}</option>
          </select>
        </label>
        <button class="button button-light" :disabled="pending || saving">{{ pending ? '查询中…' : '查询' }}</button>
      </form>
      <p v-if="notice" class="notice notice-success" role="status">{{ notice }}</p>
      <p v-if="error" class="notice notice-error" role="alert">{{ error }}</p>
      <section v-if="decision" aria-label="确认审核决定" class="notice notice-confirm">
        <p>确认{{ decision.next === 'approved' ? '通过' : '拒绝' }} <strong>{{ decision.account.phone }}</strong> 的注册申请？</p>
        <div class="actions">
          <button type="button" class="button button-light" :disabled="saving" @click="decision = null">取消</button>
          <button type="button" class="button" :class="decision.next === 'approved' ? 'button-primary' : 'button-danger'" :disabled="saving" @click="saveDecision">{{ saving ? '提交中…' : '确认提交' }}</button>
        </div>
      </section>
      <p v-if="pending" class="empty" role="status">正在读取账号…</p>
      <p v-else-if="!error && !users.length" class="empty">{{ reviewOnly && !query ? '当前没有待审核申请。' : '没有匹配的学员账号。' }}</p>
      <div v-else-if="users.length" class="table-scroll" tabindex="0" role="region" aria-label="学员账号列表">
        <table>
          <thead><tr><th scope="col">手机号</th><th scope="col">审核状态</th><th scope="col">注册时间</th><th scope="col">操作</th></tr></thead>
          <tbody>
            <tr v-for="account in users" :key="account.id">
              <th scope="row" class="account-id">{{ account.phone }}</th>
              <td><span class="status-pill" :data-status="account.status">{{ statusLabels[account.status] || '未知' }}</span></td>
              <td>{{ dateLabel(account.createdAt ?? account.created_at) }}</td>
              <td>
                <div class="actions">
                  <button v-if="account.status === 'pending'" type="button" class="button button-primary" :disabled="saving" :aria-label="`通过 ${account.phone} 的申请`" @click="choose(account, 'approved')">通过</button>
                  <button v-if="account.status === 'pending'" type="button" class="button button-light" :disabled="saving" :aria-label="`拒绝 ${account.phone} 的申请`" @click="choose(account, 'rejected')">拒绝</button>
                  <RouterLink v-if="!reviewOnly" class="button button-light" :to="{ name: 'progress', params: { id: account.id } }" :aria-label="`查看 ${account.phone} 的学习记录`">学习记录</RouterLink>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <nav v-if="page || hasNext" class="pagination actions" aria-label="账号分页">
        <button type="button" class="button button-light" :disabled="!page || pending || saving" @click="load(page - 1)">上一页</button>
        <span aria-live="polite">第 {{ page + 1 }} 页</span>
        <button type="button" class="button button-light" :disabled="!hasNext || pending || saving" @click="load(page + 1)">下一页</button>
      </nav>
    </div>
  </section>
</template>
