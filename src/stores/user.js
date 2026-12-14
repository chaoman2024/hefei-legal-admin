import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

const TOKEN_KEY = 'legal-admin.token'
const USER_KEY = 'legal-admin.user'

// 用户与权限
export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem(TOKEN_KEY) || '')
  const userInfo = ref(JSON.parse(localStorage.getItem(USER_KEY) || 'null'))

  const isLogin = computed(() => !!token.value)
  const username = computed(() => userInfo.value?.username || '')
  const roles = computed(() => userInfo.value?.roles || [])
  const permissions = computed(() => userInfo.value?.permissions || [])

  // 检查是否拥有某权限(支持通配 *)
  function hasPerm(key) {
    if (!key) return true
    if (permissions.value.includes('*')) return true
    return permissions.value.includes(key)
  }

  // 检查是否拥有某角色
  function hasRole(role) {
    return roles.value.includes(role)
  }

  // 登录:写 token + 用户信息
  function login(payload) {
    token.value = payload.token
    userInfo.value = {
      username: payload.username,
      name: payload.name || payload.username,
      avatar: payload.avatar || '',
      roles: payload.roles || ['operator'],
      permissions: payload.permissions || ['*']
    }
    localStorage.setItem(TOKEN_KEY, token.value)
    localStorage.setItem(USER_KEY, JSON.stringify(userInfo.value))
  }

  function logout() {
    token.value = ''
    userInfo.value = null
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  }

  function updateProfile(patch) {
    userInfo.value = { ...userInfo.value, ...patch }
    localStorage.setItem(USER_KEY, JSON.stringify(userInfo.value))
  }

  return {
    token, userInfo,
    isLogin, username, roles, permissions,
    hasPerm, hasRole,
    login, logout, updateProfile
  }
})
