import { createRouter, createWebHistory } from 'vue-router'
import { account, restoreAccount } from '../composables/useAccount.js'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    return { top: 0 }
  },
  routes: [
    { path: '/login', name: 'login', component: () => import('../views/AuthView.vue'), meta: { guest: true, title: '登录 · 萌娃智慧成长乐园' } },
    { path: '/register', name: 'register', component: () => import('../views/AuthView.vue'), meta: { guest: true, title: '注册 · 萌娃智慧成长乐园' } },
    { path: '/account', name: 'account', component: () => import('../views/AccountView.vue'), meta: { title: '学习账号 · 萌娃智慧成长乐园' } },
    {
      path: '/',
      name: 'home',
      component: () => import('../views/HomeView.vue'),
      meta: { title: '🌟 萌娃智慧成长乐园 - 幼小衔接与快乐启蒙首页' }
    },
    {
      path: '/pinyin',
      name: 'pinyin',
      component: () => import('../views/PinyinPathView.vue'),
      meta: { title: '拼音学习 · 大班启蒙与小学衔接' }
    },
    {
      path: '/pinyin/toolbox',
      name: 'pinyin-toolbox',
      component: () => import('../views/PinyinView.vue'),
      meta: { title: '🔤 汉语拼音启蒙乐园 - 四线三格与趣味闯关' }
    },
    {
      path: '/english',
      name: 'english',
      component: () => import('../views/EnglishView.vue'),
      meta: { title: '🌈 英语启蒙乐园 - 字母单词与亲子情景对话剧场' }
    },
    {
      path: '/voice-studio',
      alias: ['/voice-settings', '/settings'],
      name: 'voice-studio',
      component: () => import('../views/VoiceStudioView.vue'),
      meta: { title: '⚙️ 声音与音色设置中心 - 试听切换浏览器声音 & 录入个人音色' }
    },
    {
      path: '/big99',
      name: 'big99',
      component: () => import('../views/Big99View.vue'),
      meta: { title: '🎠 大九九乘法口诀表 - 趣味闯关乐园' }
    },
    {
      path: '/poetry',
      name: 'poetry-list',
      component: () => import('../views/PoetryListView.vue'),
      meta: { title: '📜 中小学必背古诗词宝库 - 趣味国学馆' }
    },
    {
      path: '/poetry/:id',
      name: 'poetry-detail',
      component: () => import('../views/PoetryDetailView.vue'),
      meta: { title: '🎨 古诗词沉浸学习与互动闯关' }
    },
    {
      path: '/geography',
      alias: ['/china-geo', '/geo'],
      name: 'geography',
      component: () => import('../views/ChinaGeoView.vue'),
      meta: { title: '🗺️ 中国地理百科乐园 - 34省市区标准地图' }
    },
    {
      path: '/geography/:adcode',
      name: 'geo-province',
      component: () => import('../views/GeoProvinceView.vue'),
      meta: { title: '🗺️ 省份城市地图与百科详情' }
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/'
    }
  ]
})

router.beforeEach(async to => {
  await restoreAccount()
  if (to.meta.guest) return account.value ? { name: 'home' } : true
  if (!account.value) return { name: 'login', query: { next: to.fullPath } }
})

router.afterEach((to, from) => {
  if (to.meta && to.meta.title) {
    document.title = to.meta.title
  }
  if (to.path !== from.path && typeof window !== 'undefined') {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }
})

export default router
