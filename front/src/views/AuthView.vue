<template>
  <div class="auth-page">
    <section class="auth-intro" aria-labelledby="portal-title">
      <div class="learning-mark" aria-hidden="true">
        <svg viewBox="0 0 40 40" fill="none"><path d="M20 11c-4-4-10-4-16-2v20c6-2 12-2 16 2 4-4 10-4 16-2V9c-6-2-12-2-16 2Zm0 0v20" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/></svg>
      </div>
      <p class="intro-brand">萌娃智慧成长乐园</p>
      <h1 id="portal-title">每天学一点，<br>发现更多乐趣。</h1>
      <p>从拼音到地理，用互动练习积累学习足迹。</p>
      <ul class="course-tags" aria-label="学习课程">
        <li>拼音</li><li>英语</li><li>古诗词</li><li>乘法</li><li>地理</li>
      </ul>
    </section>
    <section class="auth-card" aria-labelledby="auth-title">
      <h2 id="auth-title">{{ submitted ? '等待管理员审核' : registering ? '创建学习账号' : '登录学习账号' }}</h2>
      <template v-if="submitted">
        <p role="status">申请已提交。管理员审核通过后，你就可以用手机号和密码登录。</p>
        <RouterLink class="primary-action" :to="{ name: 'login' }">返回登录</RouterLink>
      </template>
      <template v-else>
        <p>{{ registering ? '填写手机号并设置密码，提交后由管理员审核。' : '用已通过审核的手机号登录，继续上次学习。' }}</p>
        <form @submit.prevent="submit">
          <div class="field">
            <label for="student-phone">手机号</label>
            <input id="student-phone" v-model.trim="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="14" placeholder="请输入中国大陆手机号" :aria-invalid="Boolean(phoneError)" :aria-describedby="phoneError ? 'phone-error' : undefined" @input="phoneError = ''">
            <span v-if="phoneError" id="phone-error" class="field-error" role="alert">{{ phoneError }}</span>
          </div>
          <div class="field">
            <label for="student-password">密码</label>
            <input id="student-password" v-model="password" type="password" :autocomplete="registering ? 'new-password' : 'current-password'" required maxlength="128" :minlength="registering ? 8 : undefined" :aria-describedby="registering ? 'pass-hint' : undefined">
            <span v-if="registering" id="pass-hint">至少 8 个字符。</span>
          </div>
          <p v-if="failure" class="form-error" role="alert">{{ failure }}</p>
          <button class="primary-action" type="submit" :disabled="busy">{{ busy ? '处理中…' : registering ? '提交注册申请' : '登录' }}</button>
        </form>
        <p class="auth-switch">
          {{ registering ? '已有账号？' : '还没有账号？' }}
          <RouterLink :to="{ name: registering ? 'login' : 'register', query: route.query }">{{ registering ? '返回登录' : '手机号注册' }}</RouterLink>
        </p>
      </template>
    </section>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { loginAccount } from '../composables/useAccount.js'
import { api } from '../services/api.js'

const route = useRoute()
const router = useRouter()
const registering = computed(() => route.name === 'register')
const phone = ref('')
const password = ref('')
const busy = ref(false)
const failure = ref('')
const phoneError = ref('')
const submitted = ref(false)

watch(registering, () => {
  password.value = ''
  failure.value = ''
  phoneError.value = ''
  submitted.value = false
})

async function submit() {
  if (busy.value) return
  if (!/^(?:\+86)?1[3-9]\d{9}$/.test(phone.value)) {
    phoneError.value = '请输入 11 位中国大陆手机号，可带 +86。'
    document.getElementById('student-phone')?.focus()
    return
  }
  const submittedRoute = route.name
  busy.value = true
  failure.value = ''
  try {
    const credentials = { phone: phone.value, password: password.value }
    if (registering.value) {
      await api('/auth/register', { body: credentials })
      if (route.name === submittedRoute) submitted.value = true
    } else {
      await loginAccount(credentials)
      const next = route.query.next
      const target = typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') && !next.includes('\\') ? next : '/'
      await router.replace(target)
    }
  } catch (error) {
    if (route.name === submittedRoute) failure.value = ({ ACCOUNT_PENDING: '你的账号正在等待审核，通过后即可登录。', ACCOUNT_REJECTED: '注册申请未通过，请联系管理员。' })[error.code] || error.message
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.auth-page {
  --ink: #17392c;
  --muted: #405a4d;
  --green: #166348;
  --focus: #146343;
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  gap: clamp(24px, 5vw, 72px);
  align-items: center;
  width: min(1024px, 100%);
  min-height: 100dvh;
  margin: 0 auto;
  padding: clamp(20px, 5vw, 64px);
  color: var(--ink);
}
.auth-intro { padding: clamp(24px, 4vw, 48px); border: 1px solid #bbddca; border-radius: 32px; background: radial-gradient(circle at 95% 5%, #f8e8b4, transparent 46%), #e3f4e9; }
.learning-mark { display: grid; place-items: center; width: 64px; height: 64px; border-radius: 20px; color: var(--green); background: #fff; box-shadow: 0 4px 0 #b5d8c1; }
.learning-mark svg { width: 36px; }
.intro-brand { font-weight: 750; margin: 20px 0 8px; }
h1 { margin: 0 0 10px; font-size: clamp(2rem, 4vw, 3.5rem); line-height: 1.14; letter-spacing: -.045em; }
h2 { margin: 0 0 8px; font-size: clamp(1.55rem, 3vw, 2rem); }
p { line-height: 1.6; color: var(--muted); }
.course-tags { margin: 24px 0 0; padding: 0; list-style: none; display: flex; flex-wrap: wrap; gap: 8px; }
.course-tags li { padding: 4px 12px; border-radius: 100px; background: #f8fffa; color: var(--ink); font-weight: 650; }
.auth-card { padding: clamp(20px, 4vw, 40px); border: 1px solid #d9e8df; border-radius: 24px; background: #fff; box-shadow: 0 18px 38px #24403112; }
form, .field { display: grid; gap: 8px; }
form { margin-top: 24px; gap: 16px; }
label { font-weight: 700; }
input { width: 100%; min-height: 48px; padding: 10px 12px; background: #fbfefc; border: 1px solid #789789; border-radius: 12px; color: var(--ink); font: inherit; }
.field span { color: var(--muted); font-size: .875rem; }
.field .field-error, .form-error { color: #9f261d; }
.primary-action { min-height: 48px; display: grid; place-items: center; margin-top: 8px; padding: 9px 16px; border: 0; border-radius: 12px; background: var(--green); color: #fff; text-align: center; text-decoration: none; font: inherit; font-weight: 750; cursor: pointer; transition: background-color .18s; }
.primary-action:hover { background: #104c36; }
.primary-action:disabled { opacity: .68; cursor: wait; }
.auth-switch a { min-height: 44px; display: inline-flex; align-items: center; color: var(--green); font-weight: 750; text-decoration: underline; }
:focus-visible { outline: 3px solid var(--focus); outline-offset: 3px; }
.primary-action:focus-visible { outline-offset: 4px; }
@media (max-width: 720px) {
  .auth-page { grid-template-columns: 1fr; align-content: start; gap: 16px; }
  .auth-intro { border-radius: 24px; }
  .learning-mark { width: 48px; height: 48px; }
  .intro-brand { margin-top: 10px; }
  .course-tags { margin-top: 12px; }
}
@media (prefers-reduced-motion: reduce) { .primary-action { transition: none; } }
</style>
