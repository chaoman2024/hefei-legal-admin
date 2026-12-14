<template>
  <div class="legal-page dashboard">
    <!-- 顶部欢迎语 -->
    <div class="legal-card welcome">
      <div class="welcome-left">
        <div class="welcome-title">
          {{ greeting }},{{ userName }}
          <el-tag class="role-tag" type="warning" effect="dark" size="small">{{ roleLabel }}</el-tag>
        </div>
        <div class="welcome-sub">今天是 {{ todayText }},祝你工作顺利。</div>
      </div>
      <div class="welcome-right">
        <el-button type="primary" :icon="Bell" plain @click="handleNotice">查看公告</el-button>
        <el-button type="warning" :icon="Promotion" @click="goRoute('/operation/news')">发布资讯</el-button>
      </div>
    </div>

    <!-- 数据卡片 -->
    <div class="stat-grid">
      <div v-for="s in stats" :key="s.key" class="stat-card" :style="{ '--card-c': s.color }">
        <div class="stat-deco"></div>
        <div class="stat-main">
          <div class="stat-title">{{ s.title }}</div>
          <div class="stat-num">{{ s.value }}</div>
          <div class="stat-foot">
            <span :class="['trend', s.trend === 'up' ? 'trend-up' : 'trend-down']">
              {{ s.trend === 'up' ? '▲' : '▼' }} {{ s.delta }}
            </span>
            <span class="stat-compare">{{ s.compare }}</span>
          </div>
        </div>
        <div class="stat-ico-wrap">
          <el-icon class="stat-icon"><component :is="s.icon" /></el-icon>
        </div>
      </div>
    </div>

    <!-- 中部左右分栏 -->
    <div class="middle-grid">
      <!-- 左侧待办 -->
      <div class="legal-card todo-card">
        <div class="card-head">
          <span class="card-title">待办事项</span>
          <el-button text type="primary" @click="goRoute('/service/workorder')">查看全部</el-button>
        </div>
        <el-table :data="todoList" stripe size="default" style="width:100%">
          <el-table-column label="类型" width="100">
            <template #default="{ row }">
              <el-tag :type="row.tagType" size="small">{{ row.type }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="title" label="标题" min-width="200" show-overflow-tooltip />
          <el-table-column prop="time" label="时间" width="160" />
          <el-table-column label="操作" width="100" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" link size="small" @click="handleTodo(row)">处理</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- 右侧快捷入口 -->
      <div class="legal-card quick-card">
        <div class="card-head">
          <span class="card-title">快捷入口</span>
        </div>
        <div class="quick-grid">
          <div
            v-for="q in quickEntries"
            :key="q.path"
            class="quick-item"
            @click="goRoute(q.path)"
          >
            <div class="quick-ico" :style="{ background: q.bg }">
              <el-icon><component :is="q.icon" /></el-icon>
            </div>
            <div class="quick-label">{{ q.label }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部时间线 -->
    <div class="legal-card timeline-card">
      <div class="card-head">
        <span class="card-title">近期动态</span>
        <el-button text type="primary" @click="goRoute('/system/log')">日志中心</el-button>
      </div>
      <el-timeline>
        <el-timeline-item
          v-for="(t, i) in timeline"
          :key="i"
          :timestamp="t.time"
          :type="t.color"
          placement="top"
        >
          <div class="tl-title">{{ t.title }}</div>
          <div class="tl-desc">{{ t.desc }}</div>
        </el-timeline-item>
      </el-timeline>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  Bell, Promotion, Tickets, Calendar, ChatDotRound, ChatLineRound,
  Document, OfficeBuilding, User, Files, Search, DataAnalysis, Setting
} from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import request from '@/api/request'

const router = useRouter()
const userStore = useUserStore()

// 欢迎语
const userName = computed(() => userStore.userInfo?.name || userStore.username || '管理员')
const roleLabel = computed(() => {
  const map = { admin: '系统管理员', operator: '运营人员', auditor: '审核员' }
  const r = userStore.roles?.[0]
  return map[r] || '运营人员'
})
const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 6) return '夜深了'
  if (h < 9) return '早上好'
  if (h < 12) return '上午好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
})
const todayText = computed(() => {
  const d = new Date()
  const wd = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()]
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 星期${wd}`
})

// 数据卡片(从接口拉取真实数据)
const stats = ref([
  { key: 'workorder', title: '待办工单', value: 0, icon: Tickets, color: '#1A3A6E',
    trend: 'up', delta: '0%', compare: '较昨日' },
  { key: 'appointment', title: '今日预约', value: 0, icon: Calendar, color: '#16a34a',
    trend: 'up', delta: '0%', compare: '较昨日' },
  { key: 'consult', title: '本月咨询', value: 0, icon: ChatDotRound, color: '#C9A84C',
    trend: 'up', delta: '0%', compare: '较上月' },
  { key: 'feedback', title: '本月反馈', value: 0, icon: ChatLineRound, color: '#dc2626',
    trend: 'up', delta: '0%', compare: '较上月' }
])

// 拉取工作台汇总数据
async function fetchDashboardSummary() {
  try {
    const res = await request.get('/dashboard/summary')
    if (res?.cards && Array.isArray(res.cards)) {
      res.cards.forEach(card => {
        const stat = stats.value.find(s => s.key === card.key)
        if (stat) {
          stat.value = card.value
          stat.trend = card.up ? 'up' : 'down'
          stat.delta = Math.abs(card.trend) + '%'
        }
      })
    }
  } catch (err) {
    console.error('拉取工作台汇总失败:', err)
  }
}

// 待办列表
const todoList = [
  { type: '工单', tagType: 'danger', title: '企业法律咨询工单待审批 - 安徽某科技有限公司', time: '2026-05-30 09:12' },
  { type: '预约', tagType: 'warning', title: '调解服务预约确认 - 王某某', time: '2026-05-30 08:45' },
  { type: '审核', tagType: 'primary', title: '新闻资讯发布审核 - 法务区周报第22期', time: '2026-05-29 17:30' },
  { type: '反馈', tagType: 'info', title: '用户反馈待回复 - 关于停车位预约的建议', time: '2026-05-29 15:08' },
  { type: '工单', tagType: 'danger', title: '合同审查申请 - 房屋租赁合同模板调整', time: '2026-05-29 11:22' },
  { type: '报修', tagType: 'success', title: 'B 座 3 楼会议室空调报修', time: '2026-05-28 16:40' },
  { type: '审核', tagType: 'primary', title: '入驻企业资质审核 - 合肥某律所分所', time: '2026-05-28 10:15' }
]

// 快捷入口
const quickEntries = [
  { label: '工单管理', icon: Tickets, path: '/service/workorder', bg: '#eef2ff' },
  { label: '预约记录', icon: Calendar, path: '/service/appointment', bg: '#ecfdf5' },
  { label: '咨询记录', icon: ChatDotRound, path: '/service/consult', bg: '#fef3c7' },
  { label: '新闻资讯', icon: Document, path: '/operation/news', bg: '#fee2e2' },
  { label: '入驻企业', icon: OfficeBuilding, path: '/internal/company', bg: '#e0f2fe' },
  { label: '专业人才', icon: User, path: '/resource/talent', bg: '#f3e8ff' },
  { label: '案例公开', icon: Files, path: '/resource/case', bg: '#fce7f3' },
  { label: '数据统计', icon: DataAnalysis, path: '/data/statistics', bg: '#dcfce7' }
]

// 时间线
const timeline = [
  { time: '2026-05-30 09:30', color: 'primary', title: '系统维护通知',
    desc: '本周日凌晨 02:00-04:00 进行系统例行维护,届时部分功能不可用。' },
  { time: '2026-05-29 18:12', color: 'success', title: '新增入驻企业',
    desc: '安徽思齐律师事务所合肥分所完成入驻审核,正式进入园区。' },
  { time: '2026-05-29 14:05', color: 'warning', title: '工单超时预警',
    desc: '工单 #WO20260528003 已超过 24 小时未处理,请尽快跟进。' },
  { time: '2026-05-28 10:48', color: 'primary', title: '资讯发布',
    desc: '《合肥法务区 2026 第一季度运行报告》已发布到门户首页。' },
  { time: '2026-05-27 16:20', color: 'info', title: '权限调整',
    desc: '运营人员角色新增"banner 编辑"权限,共影响 6 名用户。' }
]

// 行为
function goRoute(path) {
  router.push(path)
}
function handleNotice() {
  router.push('/operation/notice')
}
function handleTodo(row) {
  ElMessage.success(`即将处理:${row.title}(演示)`)
}

// 挂载时拉取数据
onMounted(() => {
  fetchDashboardSummary()
})
</script>

<style scoped>
.dashboard { display: flex; flex-direction: column; gap: 16px; }

/* 欢迎区 */
.welcome {
  display: flex; align-items: center; justify-content: space-between;
  background: linear-gradient(120deg, var(--legal-primary), var(--legal-primary-light));
  border: none;
}
.welcome-title { font-size: 20px; font-weight: 700; color: #fff; }
.welcome-title .role-tag { margin-left: 8px; vertical-align: middle; }
.welcome-sub { margin-top: 6px; color: rgba(255,255,255,0.8); font-size: 13px; }
.welcome-right { display: flex; gap: 8px; }

/* 数据卡片 - 驾驶舱大数字风 */
.stat-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.stat-card {
  position: relative; display: flex; align-items: center; justify-content: space-between;
  background: var(--legal-card); border-radius: var(--legal-radius); padding: 22px 24px;
  box-shadow: var(--legal-shadow); overflow: hidden;
  transition: box-shadow .2s, transform .2s;
}
.stat-card:hover { box-shadow: var(--legal-shadow-hover); transform: translateY(-2px); }
.stat-deco {
  position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--card-c);
}
.stat-main { display: flex; flex-direction: column; gap: 8px; }
.stat-title { color: #6b7280; font-size: 13px; }
.stat-num { font-size: 32px; font-weight: 700; color: #111827; line-height: 1; }
.stat-foot { display: flex; align-items: center; gap: 8px; font-size: 12px; }
.trend { font-weight: 600; }
.trend-up { color: #16a34a; }
.trend-down { color: #dc2626; }
.stat-compare { color: #9ca3af; }
.stat-ico-wrap {
  width: 56px; height: 56px; border-radius: 14px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  background: color-mix(in srgb, var(--card-c) 12%, #fff);
}
.stat-icon { font-size: 28px; color: var(--card-c); }

/* 中部 */
.middle-grid { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 16px; }
.card-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.card-title { font-size: 16px; font-weight: 600; color: var(--legal-primary); }

/* 快捷入口 */
.quick-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.quick-item { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 14px 4px; border-radius: 10px; cursor: pointer; transition: background .2s; }
.quick-item:hover { background: #f0f5ff; }
.quick-ico { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; color: var(--legal-primary); font-size: 24px; }
.quick-label { font-size: 12px; color: #374151; }

/* 时间线 */
.tl-title { font-weight: 600; color: #111827; }
.tl-desc { color: #6b7280; font-size: 13px; margin-top: 2px; }

@media (max-width: 1100px) {
  .stat-grid { grid-template-columns: repeat(2, 1fr); }
  .middle-grid { grid-template-columns: 1fr; }
  .quick-grid { grid-template-columns: repeat(4, 1fr); }
}
</style>
