<template>
  <div class="layout-root">
    <Sidebar :collapsed="appStore.sidebarCollapsed" />
    <div class="layout-main" :class="{ collapsed: appStore.sidebarCollapsed }">
      <Header />
      <TabsBar />
      <Breadcrumb />
      <main class="layout-content">
        <router-view v-if="routerAlive" v-slot="{ Component, route }">
          <keep-alive :max="10">
            <component :is="Component" :key="route.fullPath" />
          </keep-alive>
        </router-view>
      </main>
    </div>
  </div>
</template>

<script setup>
import { watch, ref, nextTick, provide } from 'vue'
import { useRoute } from 'vue-router'
import Sidebar from './Sidebar.vue'
import Header from './Header.vue'
import TabsBar from './TabsBar.vue'
import Breadcrumb from './Breadcrumb.vue'
import { useAppStore } from '@/stores/app'
import { useTabsStore } from '@/stores/tabs'

const appStore = useAppStore()
const tabsStore = useTabsStore()
const route = useRoute()

// 路由变化时,同步 tab
watch(() => route.fullPath, () => { tabsStore.add(route) }, { immediate: true })

// 页面刷新:销毁再重建 router-view,让当前页重新走 onMounted 拉数据
// 通过 provide 暴露给 TabsBar 的右键「刷新」菜单调用
const routerAlive = ref(true)
function reloadPage() {
  routerAlive.value = false
  nextTick(() => { routerAlive.value = true })
}
provide('reloadPage', reloadPage)
</script>

<style scoped>
/* 侧栏为 fixed 定位,不参与 root 流式布局;layout-main 用 margin-left 让位,
   宽度 = 视口 - 侧栏宽,避免 flex:1 基准全宽 + margin 叠加导致右侧溢出 */
.layout-root { height: 100vh; overflow: hidden; }
.layout-main {
  height: 100vh;
  display: flex;
  flex-direction: column;
  margin-left: var(--legal-sidebar-w);
  width: calc(100% - var(--legal-sidebar-w));
  transition: margin-left 0.2s, width 0.2s;
}
.layout-main.collapsed {
  margin-left: var(--legal-sidebar-w-collapsed);
  width: calc(100% - var(--legal-sidebar-w-collapsed));
}
.layout-content {
  flex: 1;
  min-width: 0;          /* 关键:允许内部宽内容收缩而非撑破容器 */
  overflow-x: hidden;    /* 横向不溢出,由内部表格自行滚动 */
  overflow-y: auto;
  background: var(--legal-bg);
}
</style>
