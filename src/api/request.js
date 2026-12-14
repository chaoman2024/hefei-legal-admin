import axios from 'axios'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'

// axios 实例 + 拦截器
// MSW 拦截 baseURL,真实环境改 .env 的 VITE_API_BASE 即可对接真实后端
const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' }
})

// 请求拦截:挂 token
request.interceptors.request.use((config) => {
  const userStore = useUserStore()
  if (userStore.token) {
    config.headers.Authorization = 'Bearer ' + userStore.token
  }
  return config
}, (err) => Promise.reject(err))

// 响应拦截:统一处理 code/data
request.interceptors.response.use((res) => {
  const data = res.data
  if (data && typeof data === 'object' && 'code' in data) {
    if (data.code === 0) return data.data
    if (data.code === 401) {
      ElMessage.error('登录已过期,请重新登录')
      useUserStore().logout()
      window.location.hash = '#/login'
      return Promise.reject(data)
    }
    ElMessage.error(data.msg || '请求失败')
    return Promise.reject(data)
  }
  return data
}, (err) => {
  if (err.code === 'ECONNABORTED') ElMessage.error('请求超时')
  else if (err.response?.status === 404) ElMessage.error('接口不存在')
  else if (err.response?.status >= 500) ElMessage.error('服务器错误')
  else ElMessage.error(err.message || '网络错误')
  return Promise.reject(err)
})

export default request
