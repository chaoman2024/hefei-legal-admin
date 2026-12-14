<template>
  <header class="header">
    <div class="header-left">
      <el-icon class="collapse-btn" :size="20" @click="appStore.toggleSidebar()">
        <Fold v-if="!appStore.sidebarCollapsed" />
        <Expand v-else />
      </el-icon>
    </div>
    <div class="header-right">
      <el-tooltip content="刷新">
        <el-icon class="header-icon" :size="18" @click="reload"><Refresh /></el-icon>
      </el-tooltip>
      <el-tooltip content="全屏">
        <el-icon class="header-icon" :size="18" @click="toggleFullscreen"><FullScreen /></el-icon>
      </el-tooltip>
      <el-dropdown @command="onCommand" trigger="click">
        <div class="user-trigger">
          <el-avatar :size="28" class="user-avatar">{{ initial }}</el-avatar>
          <span class="user-name">{{ userStore.username || '管理员' }}</span>
          <el-icon><ArrowDown /></el-icon>
        </div>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="profile">
              <el-icon><User /></el-icon>个人中心
            </el-dropdown-item>
            <el-dropdown-item command="logout" divided>
              <el-icon><SwitchButton /></el-icon>退出登录
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </header>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { useAppStore } from '@/stores/app'
import { useUserStore } from '@/stores/user'

const appStore = useAppStore()
const userStore = useUserStore()
const router = useRouter()

const initial = computed(() => (userStore.username || 'A')[0].toUpperCase())

function onCommand(cmd) {
  if (cmd === 'profile') router.push('/profile')
  else if (cmd === 'logout') {
    ElMessageBox.confirm('确认退出登录?', '提示', { type: 'warning' }).then(() => {
      userStore.logout()
      router.push('/login')
    }).catch(() => {})
  }
}
function reload() { window.location.reload() }
function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen()
  else document.documentElement.requestFullscreen()
}
</script>

<style scoped>
.header {
  height: var(--legal-header-h); background: #fff;
  display: flex; align-items: center; justify-content: space-between; padding: 0 20px;
  flex-shrink: 0;
  box-shadow: 0 1px 6px rgba(26,58,110,0.06);
  position: relative; z-index: 10;
}
.collapse-btn { cursor: pointer; color: #4b5563; }
.collapse-btn:hover { color: var(--legal-primary); }
.header-right { display: flex; align-items: center; gap: 18px; }
.header-icon { cursor: pointer; color: #6b7280; transition: color 0.15s; }
.header-icon:hover { color: var(--legal-primary); }
.user-trigger { display: flex; align-items: center; gap: 8px; cursor: pointer; padding: 6px 10px; border-radius: 8px; transition: background 0.15s; }
.user-trigger:hover { background: #f0f5ff; }
.user-avatar { background: linear-gradient(135deg, var(--legal-primary), var(--legal-primary-light)); color: #fff; font-weight: 600; }
.user-name { font-size: 13px; color: #1f2937; }
</style>
