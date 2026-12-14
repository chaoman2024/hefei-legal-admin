<template>
  <div class="tabs-bar">
    <el-scrollbar>
      <div class="tabs-inner">
        <div
          v-for="tab in tabsStore.tabs"
          :key="tab.fullPath"
          class="tab-item"
          :class="{ active: tabsStore.activePath === tab.fullPath }"
          @click="goto(tab)"
          @contextmenu.prevent="openMenu($event, tab)"
        >
          <span class="tab-title">{{ tab.title }}</span>
          <el-icon
            v-if="tabsStore.tabs.length > 1"
            class="tab-close"
            @click.stop="closeTab(tab)"
          ><Close /></el-icon>
        </div>
      </div>
    </el-scrollbar>
    <el-dropdown @command="onCommand" trigger="click">
      <el-button text :icon="ArrowDown" size="small" class="tabs-action">操作</el-button>
      <template #dropdown>
        <el-dropdown-menu>
          <el-dropdown-item command="refresh">刷新当前</el-dropdown-item>
          <el-dropdown-item command="closeOthers">关闭其他</el-dropdown-item>
          <el-dropdown-item command="closeAll">关闭全部</el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>

    <!-- 右键浮层菜单:针对被右键的那个 tab 操作 -->
    <ul
      v-show="menu.visible"
      class="ctx-menu"
      :style="{ left: menu.left + 'px', top: menu.top + 'px' }"
    >
      <li @click="ctx('refresh')">
        <el-icon><Refresh /></el-icon><span>刷新</span>
      </li>
      <li :class="{ disabled: !menu.tab || tabsStore.tabs.length <= 1 }" @click="ctx('close')">
        <el-icon><Close /></el-icon><span>关闭</span>
      </li>
      <li :class="{ disabled: tabsStore.tabs.length <= 1 }" @click="ctx('closeOthers')">
        <el-icon><CircleClose /></el-icon><span>关闭其他</span>
      </li>
      <li @click="ctx('closeAll')">
        <el-icon><FolderDelete /></el-icon><span>关闭全部</span>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { reactive, inject, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowDown, Close, Refresh, CircleClose, FolderDelete } from '@element-plus/icons-vue'
import { useTabsStore } from '@/stores/tabs'

const router = useRouter()
const tabsStore = useTabsStore()
// 由 layouts/default/index.vue provide,用于「刷新」时重建 router-view
const reloadPage = inject('reloadPage', null)

// 右键菜单状态:位置 + 当前被右键的 tab
const menu = reactive({ visible: false, left: 0, top: 0, tab: null })

function goto(tab) {
  if (tabsStore.activePath !== tab.fullPath) router.push(tab.fullPath)
}
function closeTab(tab) {
  tabsStore.close(tab.fullPath, router)
}

// 顶部「操作」下拉:始终作用于当前激活页
function onCommand(cmd) {
  if (cmd === 'refresh') doRefresh()
  else if (cmd === 'closeOthers') tabsStore.closeOthers(tabsStore.activePath)
  else if (cmd === 'closeAll') tabsStore.closeAll(router)
}

// 打开右键浮层:记录被右键的 tab 与鼠标位置
function openMenu(e, tab) {
  menu.tab = tab
  // 限制在视口内,避免贴边溢出
  menu.left = Math.min(e.clientX, window.innerWidth - 160)
  menu.top = e.clientY + 4
  menu.visible = true
}
function closeMenu() {
  menu.visible = false
}

// 右键菜单各项:作用于被右键的那个 tab(而非当前页)
async function ctx(cmd) {
  const tab = menu.tab
  closeMenu()
  if (!tab) return
  if (cmd === 'refresh') {
    // 若右键的不是当前页,先切过去再刷新
    if (tabsStore.activePath !== tab.fullPath) {
      await router.push(tab.fullPath)
    }
    doRefresh()
  } else if (cmd === 'close') {
    if (tabsStore.tabs.length > 1) tabsStore.close(tab.fullPath, router)
  } else if (cmd === 'closeOthers') {
    if (tabsStore.activePath !== tab.fullPath) await router.push(tab.fullPath)
    tabsStore.closeOthers(tab.fullPath)
  } else if (cmd === 'closeAll') {
    tabsStore.closeAll(router)
  }
}

// 触发当前页重新挂载;布局未提供 reload 时降级为路由原地刷新
function doRefresh() {
  if (reloadPage) reloadPage()
  else router.replace({ path: '/redirect' + tabsStore.activePath }).catch(() => {})
}

// 点击空白处 / 滚动 / ESC 关闭浮层
onMounted(() => {
  document.addEventListener('click', closeMenu)
  document.addEventListener('contextmenu', onGlobalContextmenu, true)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', closeMenu)
  document.removeEventListener('contextmenu', onGlobalContextmenu, true)
})
// 在 tab 外右键时关闭浮层(tab 内的 contextmenu 已 stop 在 openMenu)
function onGlobalContextmenu(e) {
  if (!e.target.closest('.tab-item')) closeMenu()
}
</script>

<style scoped>
.tabs-bar {
  display: flex; align-items: center;
  height: var(--legal-tabs-h); background: #fff; border-bottom: 1px solid var(--legal-border);
  padding: 0 14px; flex-shrink: 0;
}
.tabs-inner { display: flex; align-items: center; gap: 6px; padding: 5px 0; }
.tab-item {
  display: flex; align-items: center; gap: 6px;
  padding: 5px 14px; font-size: 13px; color: #5b6472;
  border-radius: 16px; cursor: pointer;
  white-space: nowrap; transition: all 0.15s;
}
.tab-item:hover { color: var(--legal-primary); background: #f0f5ff; }
.tab-item.active {
  color: #fff; background: linear-gradient(135deg, var(--legal-primary), var(--legal-primary-light));
  box-shadow: 0 2px 6px rgba(26,58,110,0.25);
}
.tab-close { font-size: 12px; opacity: 0.7; border-radius: 50%; }
.tab-close:hover { opacity: 1; background: rgba(255,255,255,0.25); }
.tabs-action { margin-left: 8px; flex-shrink: 0; }

/* 右键浮层菜单 */
.ctx-menu {
  position: fixed; z-index: 3000; min-width: 132px;
  margin: 0; padding: 5px; list-style: none;
  background: #fff; border: 1px solid var(--legal-border);
  border-radius: 8px; box-shadow: 0 6px 20px rgba(0,0,0,0.12);
}
.ctx-menu li {
  display: flex; align-items: center; gap: 8px;
  padding: 8px 12px; font-size: 13px; color: #5b6472;
  border-radius: 6px; cursor: pointer; transition: background 0.15s;
}
.ctx-menu li:hover { background: #f0f5ff; color: var(--legal-primary); }
.ctx-menu li.disabled {
  color: #c0c4cc; cursor: not-allowed; pointer-events: none;
}
.ctx-menu .el-icon { font-size: 14px; }
</style>
