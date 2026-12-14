// MSW 浏览器 worker
import { setupWorker } from 'msw/browser'
import { handlers } from './handlers/index'

export const worker = setupWorker(...handlers)

// 启动 mock
// 开发环境默认启用;生产环境(GitHub Pages 演示)通过 VITE_ENABLE_MOCK=true 启用
// 注意:GitHub Pages 子路径部署时,需显式指定 mockServiceWorker.js 的完整路径
export async function startMock() {
  const vBase = String(import.meta.env.BASE_URL || '/')
  // 确保结尾有 /
  const baseUrl = vBase.endsWith('/') ? vBase : vBase + '/'
  const swUrl = baseUrl + 'mockServiceWorker.js'

  await worker.start({
    serviceWorker: {
      url: swUrl
    },
    onUnhandledRequest: 'bypass', // 未拦截的请求放行(静态资源等)
    quiet: false
  })
  // eslint-disable-next-line no-console
  console.log('%c[Mock] MSW 已启动,SW=' + swUrl + ',所有 /api 请求由本地 mock 处理', 'color:#1A3A6E;font-weight:bold')
}
