import { createRouter, createWebHistory } from 'vue-router'
import { restoreSession } from './session.js'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/reviews' },
    { path: '/login', name: 'login', component: () => import('./views/LoginView.vue'), meta: { title: '后台登录' } },
    { path: '/reviews', name: 'reviews', component: () => import('./views/UsersView.vue'), props: { reviewOnly: true }, meta: { title: '注册审核' } },
    { path: '/users', name: 'users', component: () => import('./views/UsersView.vue'), meta: { title: '学习账号' } },
    { path: '/users/:id/progress', name: 'progress', component: () => import('./views/ProgressView.vue'), props: true, meta: { title: '学习记录' } },
    { path: '/content', name: 'content', component: () => import('./views/ContentView.vue'), meta: { title: '课程内容' } },
    { path: '/:pathMatch(.*)*', redirect: '/reviews' }
  ],
  scrollBehavior: () => ({ top: 0 })
})

router.beforeEach(async to => {
  if (to.name === 'login') return true
  try {
    if (await restoreSession()) return true
    return { name: 'login', query: { next: to.fullPath } }
  } catch {
    return { name: 'login', query: { next: to.fullPath, connection: 'unavailable' } }
  }
})
router.afterEach(to => { document.title = `${to.meta.title || '管理后台'} · 成长乐园` })

export default router
