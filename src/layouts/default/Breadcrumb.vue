<template>
  <div class="breadcrumb-bar">
    <el-breadcrumb separator="/">
      <el-breadcrumb-item :to="{ path: '/dashboard/index' }">首页</el-breadcrumb-item>
      <el-breadcrumb-item v-for="(item, i) in items" :key="i">{{ item }}</el-breadcrumb-item>
    </el-breadcrumb>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { moduleRoutes } from '@/router/modules'

const route = useRoute()

// 根据当前路由查出分组标题 + 页面标题
const items = computed(() => {
  const list = []
  for (const g of moduleRoutes) {
    const child = (g.children || []).find((c) => g.path + '/' + c.path === route.path)
    if (child) {
      if (g.children.length > 1) list.push(g.meta.title)
      list.push(child.meta.title || '')
      return list
    }
  }
  if (route.meta?.title) list.push(route.meta.title)
  return list
})
</script>

<style scoped>
.breadcrumb-bar {
  height: 36px; background: #fff; border-bottom: 1px solid var(--legal-border-light, #f0f2f5);
  display: flex; align-items: center; padding: 0 16px; flex-shrink: 0;
}
:deep(.el-breadcrumb__item) { font-size: 13px; }
</style>
