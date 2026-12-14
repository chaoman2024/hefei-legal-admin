import { defineStore } from 'pinia'
import { ref } from 'vue'

// 顶部 tab 多页签管理
export const useTabsStore = defineStore('tabs', () => {
  const tabs = ref([])      // [{ path, fullPath, title, name }]
  const activePath = ref('')

  function add(route) {
    if (!route.name || route.meta?.hidden) return
    activePath.value = route.fullPath
    if (tabs.value.find((t) => t.fullPath === route.fullPath)) return
    tabs.value.push({
      path: route.path,
      fullPath: route.fullPath,
      title: route.meta?.title || route.name,
      name: route.name
    })
  }

  function close(fullPath, router) {
    const idx = tabs.value.findIndex((t) => t.fullPath === fullPath)
    if (idx < 0) return
    tabs.value.splice(idx, 1)
    if (activePath.value === fullPath) {
      const next = tabs.value[idx] || tabs.value[idx - 1]
      if (next) {
        activePath.value = next.fullPath
        router && router.push(next.fullPath)
      } else {
        activePath.value = ''
        router && router.push('/dashboard/index')
      }
    }
  }

  function closeOthers(fullPath) {
    tabs.value = tabs.value.filter((t) => t.fullPath === fullPath)
    activePath.value = fullPath
  }

  function closeAll(router) {
    tabs.value = []
    activePath.value = ''
    router && router.push('/dashboard/index')
  }

  return { tabs, activePath, add, close, closeOthers, closeAll }
})
