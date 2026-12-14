<template>
  <aside class="sidebar" :class="{ collapsed }">
    <div class="sidebar-brand">
      <img class="brand-logo" :src="baseUrl + 'logo.png'" alt="合肥法务区" />
      <div v-show="!collapsed" class="brand-text">
        <div class="brand-title">合肥法务区</div>
        <div class="brand-sub">管理平台</div>
      </div>
    </div>
    <el-scrollbar class="sidebar-scroll">
      <el-menu
        class="legal-sidebar-menu"
        :default-active="activeMenu"
        :collapse="collapsed"
        :collapse-transition="false"
        unique-opened
        background-color="#1A3A6E"
        text-color="#cbd5e1"
        active-text-color="#C9A84C"
        router
      >
        <template v-for="group in visibleRoutes" :key="group.path">
          <!-- 单页(直接链接) -->
          <el-menu-item
            v-if="group.children && group.children.length === 1"
            :index="group.path + '/' + group.children[0].path"
          >
            <el-icon><component :is="group.children[0].meta.icon" /></el-icon>
            <template #title>{{ group.children[0].meta.title }}</template>
          </el-menu-item>
          <!-- 多页分组 -->
          <el-sub-menu v-else :index="group.path">
            <template #title>
              <el-icon><component :is="group.meta.icon" /></el-icon>
              <span>{{ group.meta.title }}</span>
            </template>
            <el-menu-item
              v-for="sub in group.children"
              :key="sub.path"
              :index="group.path + '/' + sub.path"
            >
              <el-icon><component :is="sub.meta.icon" /></el-icon>
              <template #title>{{ sub.meta.title }}</template>
            </el-menu-item>
          </el-sub-menu>
        </template>
      </el-menu>
    </el-scrollbar>
  </aside>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { moduleRoutes } from '@/router/modules'
import { useUserStore } from '@/stores/user'
const baseUrl = import.meta.env.BASE_URL || '/'

defineProps({ collapsed: Boolean })

const route = useRoute()
const userStore = useUserStore()

// 当前选中菜单
const activeMenu = computed(() => route.path)

// 按权限过滤可见路由
const visibleRoutes = computed(() => {
  return moduleRoutes
    .filter((g) => !g.meta?.hidden)
    .map((g) => ({
      ...g,
      children: (g.children || []).filter((c) => !c.meta?.hidden && userStore.hasPerm(c.meta?.perm))
    }))
    .filter((g) => g.children.length > 0)
})
</script>

<style scoped>
.sidebar {
  position: fixed; left: 0; top: 0; bottom: 0;
  width: var(--legal-sidebar-w);
  background: var(--legal-primary);
  color: #fff; z-index: 100;
  display: flex; flex-direction: column;
  transition: width 0.2s;
}
.sidebar.collapsed { width: var(--legal-sidebar-w-collapsed); }
.sidebar-brand {
  height: 64px; display: flex; align-items: center; padding: 0 18px;
  background: var(--legal-primary-dark); border-bottom: 1px solid rgba(255,255,255,0.06);
  flex-shrink: 0;
}
.brand-logo {
  width: 40px; height: 40px; flex-shrink: 0;
  border-radius: 50%; object-fit: cover;
  box-shadow: 0 2px 8px rgba(201,168,76,0.35);
}
.sidebar.collapsed .sidebar-brand { padding: 0; justify-content: center; }
.brand-text { margin-left: 10px; line-height: 1.2; }
.brand-title { font-size: 19px; font-weight: 700; letter-spacing: 1px; }
.brand-sub { font-size: 11px; opacity: 0.55; letter-spacing: 3px; margin-top: 2px; }
.sidebar-scroll { flex: 1; }
:deep(.el-menu) { border-right: none; }
:deep(.el-menu-item.is-active) {
  background: var(--legal-primary-dark) !important;
  border-right: 3px solid var(--legal-gold);
  font-weight: 600;
}
:deep(.el-sub-menu__title:hover),
:deep(.el-menu-item:hover) {
  background: var(--legal-primary-dark) !important;
}
:deep(.el-menu-item), :deep(.el-sub-menu__title) {
  height: 48px; line-height: 48px;
}
</style>
