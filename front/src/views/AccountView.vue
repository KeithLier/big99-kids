<template>
  <section class="account-page" aria-labelledby="account-title">
    <RouterLink to="/">返回成长中心</RouterLink>
    <h1 id="account-title">我的学习账号</h1>
    <p>手机号 {{ account?.phone }}</p>
    <p role="status">{{ statusText }}</p>
    <div class="account-actions">
      <button v-if="progressStatus === 'error'" type="button" :disabled="busy" @click="flushProgress">重试同步</button>
      <button type="button" :disabled="busy" @click="importProgress">导入此设备的旧学习进度</button>
      <button type="button" :disabled="busy" @click="logout">退出登录</button>
    </div>
    <p>导入只填补当前账号缺少的进度。录音和声音设置保留在此浏览器。</p>
    <p v-if="feedback" role="status">{{ feedback }}</p>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { account, logoutAccount } from '../composables/useAccount.js'
import { importLocalLearningProgress } from '../composables/useKidsProfile.js'
import { flushProgress, progressStatus } from '../services/progressStore.js'

const router = useRouter()
const busy = ref(false)
const feedback = ref('')
const statusText = computed(() => ({ saving: '正在同步学习进度…', error: '学习进度尚未同步，可在此重试。', saved: '学习进度已同步。' })[progressStatus.value] || '')

async function importProgress() {
  busy.value = true
  const count = importLocalLearningProgress()
  try {
    feedback.value = !count ? '此设备没有可补充的旧进度。' : await flushProgress() ? `已导入 ${count} 类学习记录。` : '导入的进度尚未同步，请重试。'
  } finally {
    busy.value = false
  }
}

async function logout() {
  busy.value = true
  try {
    if (progressStatus.value !== 'saved' && !await flushProgress()) {
      feedback.value = '当前进度尚未同步，本标签页会保留待同步记录。可重试同步，或再次点击退出。'
      if (!logoutConfirmed.value) { logoutConfirmed.value = true; return }
    }
    await logoutAccount({ sync: false }).catch(() => { /* Local session is closed even when offline. */ })
    await router.replace({ name: 'login' })
  } finally {
    busy.value = false
  }
}
const logoutConfirmed = ref(false)
</script>

<style scoped>
.account-page { width: min(640px, calc(100% - 32px)); margin: 40px auto; padding: 24px; background: white; border: 1px solid #b5d8c1; border-radius: 24px; color: #17392c; }
.account-actions { display: flex; gap: 8px; flex-wrap: wrap; margin: 20px 0; }
.account-actions button, a { min-height: 44px; }
a { display: inline-flex; align-items: center; color: #166348; text-decoration: underline; }
button { border: 1px solid #166348; border-radius: 12px; color: #166348; background: #f3fbf6; padding: 8px 14px; cursor: pointer; font: inherit; }
button:focus-visible, a:focus-visible { outline: 3px solid #166348; outline-offset: 3px; }
</style>
