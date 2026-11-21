<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { login, restoreSession } from '../session.js'

const route = useRoute()
const router = useRouter()
const phone = ref('')
const password = ref('')
const pending = ref(false)
const error = ref('')
const notice = computed(() => route.query.connection === 'unavailable'
  ? '暂时无法验证会话。你可以重试连接，或重新登录。'
  : route.query.logout === 'local' ? '已退出当前页面。服务器暂未确认退出，请稍后重试连接。' : '')

function destination() {
  const value = route.query.next
  return typeof value === 'string' && /^\/(reviews|users|content)(?:[/?]|$)/.test(value) ? value : '/reviews'
}

async function submit() {
  pending.value = true
  error.value = ''
  try {
    await login({ phone: phone.value.trim(), password: password.value })
    password.value = ''
    await router.replace(destination())
  } catch (failure) { error.value = failure.message }
  finally { pending.value = false }
}

async function retry() {
  pending.value = true
  error.value = ''
  try {
    if (await restoreSession()) await router.replace(destination())
    else error.value = '会话已失效，请登录。'
  } catch (failure) { error.value = failure.message }
  finally { pending.value = false }
}
</script>

<template>
  <main class="login-page">
    <section class="login-intro" aria-labelledby="login-brand">
      <span class="login-emblem" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2"><rect x="11" y="13" width="42" height="38" rx="8"/><path d="M23 13v38M41 13v38M29 24h6M29 31h6M29 38h6M16 21h2M46 43h2"/></svg></span>
      <p class="eyebrow">成长乐园</p>
      <h1 id="login-brand">学习运营工作台</h1>
      <p>处理新账号申请，了解学员的学习进展，维护课程内容。</p>
    </section>
    <section class="login-card" aria-labelledby="login-title">
      <h2 id="login-title">管理员登录</h2>
      <p class="muted">请使用分配给你的后台账号。</p>
      <form class="form-stack" @submit.prevent="submit">
        <label for="admin-phone">手机号码
          <input id="admin-phone" v-model="phone" name="phone" type="tel" inputmode="tel" autocomplete="username" required maxlength="20" placeholder="输入手机号码" />
        </label>
        <label for="admin-password">密码
          <input id="admin-password" v-model="password" name="password" type="password" autocomplete="current-password" required placeholder="输入密码" />
        </label>
        <p v-if="notice" class="notice" role="status">{{ notice }}</p>
        <p v-if="error" class="notice notice-error" role="alert">{{ error }}</p>
        <button class="button button-primary" :disabled="pending">{{ pending ? '正在验证…' : '登录后台' }}</button>
        <button v-if="route.query.connection" type="button" class="button button-light" :disabled="pending" @click="retry">重试已有会话</button>
      </form>
    </section>
  </main>
</template>
