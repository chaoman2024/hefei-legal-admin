import { createRouter, createWebHashHistory } from 'vue-router'
import { moduleRoutes, extraRoutes, publicRoutes } from './modules'
import { useUserStore } from '@/stores/user'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/dashboard/index' },
    ...publicRoutes,
    ...moduleRoutes,
    ...extraRoutes
  ],
  scrollBehavior: () => ({ top: 0 })
})

// 路由守卫:登录态 + 文档标题
router.beforeEach((to) => {
  const userStore = useUserStore()
  const isLogin = userStore.token

  // 设置文档标题
  if (to.meta && to.meta.title) {
    document.title = to.meta.title + ' - 合肥法务区管理平台'
  }

  // 公开路由放行
  if (to.meta && to.meta.public) {
    // 已登录访问登录页 → 重定向到工作台
    if (to.path === '/login' && isLogin) return '/dashboard/index'
    return true
  }

  // 未登录 → 拉登录页
  if (!isLogin) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  return true
})

export default router
