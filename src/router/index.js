import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    return { top: 0 }
  },
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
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
      path: '/pvz',
      alias: ['/plants-vs-zombies'],
      name: 'pvz',
      component: () => import('../views/PvzView.vue'),
      meta: { title: '🌻 植物大战僵尸 · 学习阳光保卫战（10关原版素材）' }
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/'
    }
  ]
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
