<script setup>
import { nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { logout, user } from './session.js'

const route = useRoute()
const router = useRouter()
const signingOut = ref(false)
const workArea = ref(null)
watch(user, account => {
  if (!account && !signingOut.value && route.name && route.name !== 'login') {
    router.replace({ name: 'login', query: { next: route.fullPath } })
  }
})
watch(() => route.path, async () => {
  await nextTick()
  workArea.value?.focus()
})

async function signOut() {
  signingOut.value = true
  let failure = false
  try { await logout() } catch { failure = true }
  await router.replace({ name: 'login', query: failure ? { logout: 'local' } : {} })
  signingOut.value = false
}
</script>

<template>
  <RouterView v-if="route.name === 'login'" />
  <div v-else-if="user" class="app-frame">
    <a href="#admin-main" class="skip-link">跳到主要内容</a>
    <header class="workspace-bar">
      <RouterLink :to="{ name: 'reviews' }" class="brand" aria-label="成长乐园管理后台首页">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 18V7l4 2 4-2 4 2 4-2v11l-4 2-4-2-4 2-4-2Z"/><path d="M8 9v11M16 9v11"/></svg>
        </span>
        <span><strong>成长乐园</strong><small>管理后台</small></span>
      </RouterLink>
      <div class="account">
        <span class="account-id">{{ user.phone }}</span>
        <button type="button" class="button button-light" :disabled="signingOut" @click="signOut">{{ signingOut ? '退出中…' : '退出登录' }}</button>
      </div>
    </header>
    <aside class="sidebar">
      <p class="sidebar-kicker">工作台</p>
      <nav aria-label="后台导航">
        <RouterLink :to="{ name: 'reviews' }"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="6" y="4" width="12" height="16" rx="2"/><path d="m9 12 2 2 4-4"/></svg>注册审核</RouterLink>
        <RouterLink :to="{ name: 'users' }" :class="{ 'router-link-active': route.name === 'progress' }"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="8" r="3"/><path d="M5 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2"/></svg>学习账号</RouterLink>
        <RouterLink :to="{ name: 'content' }"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 6v14M4 4h4a4 4 0 0 1 4 4 4 4 0 0 1 4-4h4v14h-4a4 4 0 0 0-4 2 4 4 0 0 0-4-2H4V4Z"/></svg>课程内容</RouterLink>
      </nav>
    </aside>
    <main id="admin-main" ref="workArea" class="workspace" tabindex="-1">
      <RouterView :key="route.path" />
    </main>
  </div>
  <main v-else class="initial-state" role="status">正在打开管理后台…</main>
</template>
