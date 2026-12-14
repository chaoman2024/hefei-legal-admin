import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

import App from './App.vue'
import router from './router'
import { registerDirectives } from './directives/perm'

// 全局样式(顺序重要:Element 默认 → 主题覆盖 → 业务样式)
import 'element-plus/dist/index.css'
import './styles/element-theme.css'
import './styles/index.css'

const app = createApp(App)

// 注册 Element 图标(全局可用)
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

app.use(createPinia())
app.use(router)
app.use(ElementPlus, { locale: zhCn, size: 'default' })
registerDirectives(app)

// 启动 MSW mock(等 worker 就绪再挂载,避免首屏请求漏拦截)
// 开发环境默认启用;生产环境 VITE_ENABLE_MOCK=true 时也启用(GitHub Pages 演示)
// 注意:MSW 启动失败(如 SW 注册超时)不阻断 app 挂载,仅打印日志
async function bootstrap() {
  if (import.meta.env.DEV || import.meta.env.VITE_ENABLE_MOCK === 'true') {
    try {
      const { startMock } = await import('../mock/browser')
      await startMock()
    } catch (e) {
      console.error('[Mock] MSW 启动失败,应用将以无 Mock 模式运行', e)
    }
  }
  app.mount('#app')
}

bootstrap()
