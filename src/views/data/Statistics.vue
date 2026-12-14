<template>
  <PageContainer title="数据统计" subtitle="工单/预约/咨询/反馈/资源全维度可视化看板">
    <!-- 右上角:导出 / 打印(toast 演示) -->
    <template #actions>
      <el-button :icon="Download" plain @click="onExport">导出</el-button>
      <el-button :icon="Printer" plain @click="onPrint">打印</el-button>
    </template>

    <!-- 顶部:维度切换 + 周期切换 -->
    <div class="legal-card filter-bar">
      <div class="filter-item">
        <span class="filter-label">统计维度</span>
        <el-radio-group v-model="dimension">
          <el-radio-button
            v-for="d in dimensions"
            :key="d.value"
            :value="d.value"
          >{{ d.label }}</el-radio-button>
        </el-radio-group>
      </div>
      <div class="filter-item">
        <span class="filter-label">统计周期</span>
        <!-- 周期仅 UI 演示,不触发请求 -->
        <el-radio-group v-model="period">
          <el-radio-button
            v-for="p in periods"
            :key="p.value"
            :value="p.value"
          >{{ p.label }}</el-radio-button>
        </el-radio-group>
      </div>
    </div>

    <!-- 中部:4 个统计概览卡片 -->
    <div class="overview-grid" v-loading="loading">
      <div
        v-for="card in overviewCards"
        :key="card.key"
        class="legal-card overview-card"
      >
        <div class="overview-label">{{ card.label }}</div>
        <div class="overview-value">
          {{ card.value }}<span class="overview-unit">{{ card.unit }}</span>
        </div>
        <div class="overview-foot" :class="card.up ? 'is-up' : 'is-down'">
          <el-icon><component :is="card.up ? CaretTop : CaretBottom" /></el-icon>
          <span>{{ card.tip }}</span>
        </div>
      </div>
    </div>

    <!-- 图表区:左折线 + 右饼图 -->
    <div class="chart-row" v-loading="loading">
      <div class="legal-card chart-card">
        <div class="chart-title">近 7 天{{ label }}趋势</div>
        <!-- echarts 折线图容器 -->
        <div ref="lineRef" class="chart-box"></div>
      </div>
      <div class="legal-card chart-card chart-card--pie">
        <div class="chart-title">{{ label }}分类占比</div>
        <!-- echarts 饼图容器 -->
        <div ref="pieRef" class="chart-box"></div>
      </div>
    </div>

    <!-- 图表区:各模块对比柱状图(mock) -->
    <div class="legal-card chart-card" v-loading="loading">
      <div class="chart-title">各模块业务量对比</div>
      <!-- echarts 柱状图容器 -->
      <div ref="barRef" class="chart-box chart-box--bar"></div>
    </div>
  </PageContainer>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { Download, Printer, CaretTop, CaretBottom } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'
import PageContainer from '@/components/PageContainer.vue'
import request from '@/api/request'

// 主色系:以法务主色 #1A3A6E 为基调延伸的调色板,供图表统一使用
const PRIMARY = '#1A3A6E'
const COLOR_PALETTE = ['#1A3A6E', '#2F5C9E', '#4E80C4', '#7AA7DD', '#C9A84C', '#A8C4E8']

// 维度选项(对应后端 :dimension)
const dimensions = [
  { label: '工单', value: 'workorder' },
  { label: '预约', value: 'appointment' },
  { label: '咨询', value: 'consult' },
  { label: '反馈', value: 'feedback' },
  { label: '资源', value: 'resource' },
  { label: '法律产品', value: 'product' },
  { label: '产品订单', value: 'productOrder' },
  { label: 'AI咨询', value: 'aiConsult' },
  { label: '活动报名', value: 'activityEnroll' },
  { label: '消息推送', value: 'message' },
  { label: '案件委托', value: 'caseDelegate' }
]
// 周期选项(仅 UI,不触发请求)
const periods = [
  { label: '日', value: 'day' },
  { label: '周', value: 'week' },
  { label: '月', value: 'month' },
  { label: '年', value: 'year' }
]

const dimension = ref('workorder')
const period = ref('week')
const loading = ref(false)

// 当前维度中文名(由接口返回的 label 驱动,用于标题)
const label = ref('工单')

// 接口原始数据
const trendData = ref([]) // [{date, value}]
const pieData = ref([])   // [{name, value}]

// echarts 容器 ref
const lineRef = ref(null)
const pieRef = ref(null)
const barRef = ref(null)
// echarts 实例(普通变量,避免被响应式 Proxy 包裹导致渲染异常)
let lineChart = null
let pieChart = null
let barChart = null

// 概览卡片:总量 / 同比 / 环比 / 完成率(mock 数字,随维度变化)
const overviewCards = computed(() => {
  const total = trendData.value.reduce((sum, item) => sum + item.value, 0)
  // 基于维度名长度做一点伪随机,保证切换维度时数字有变化
  const seed = dimension.value.length
  const yoy = (((seed * 7) % 30) - 10)   // 同比 -10% ~ +20%
  const mom = (((seed * 5) % 24) - 8)    // 环比 -8% ~ +16%
  const rate = 78 + ((seed * 3) % 18)    // 完成率 78% ~ 96%
  return [
    { key: 'total', label: '总量', value: total, unit: '件', up: true, tip: '累计统计' },
    { key: 'yoy', label: '同比', value: Math.abs(yoy), unit: '%', up: yoy >= 0, tip: (yoy >= 0 ? '高于' : '低于') + '去年同期' },
    { key: 'mom', label: '环比', value: Math.abs(mom), unit: '%', up: mom >= 0, tip: (mom >= 0 ? '高于' : '低于') + '上一周期' },
    { key: 'rate', label: '完成率', value: rate, unit: '%', up: rate >= 85, tip: rate >= 85 ? '达标' : '待提升' }
  ]
})

// 初始化三个 echarts 实例
function initCharts() {
  if (lineRef.value) lineChart = echarts.init(lineRef.value)
  if (pieRef.value) pieChart = echarts.init(pieRef.value)
  if (barRef.value) barChart = echarts.init(barRef.value)
}

// 渲染折线图(近 7 天趋势)
function renderLine() {
  if (!lineChart) return
  lineChart.setOption({
    color: [PRIMARY],
    tooltip: { trigger: 'axis' },
    grid: { left: 40, right: 24, top: 30, bottom: 30 },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: trendData.value.map((item) => item.date),
      axisLine: { lineStyle: { color: '#d0d7e2' } },
      axisLabel: { color: '#6b7280' }
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: '#eef1f6' } },
      axisLabel: { color: '#6b7280' }
    },
    series: [{
      name: label.value,
      type: 'line',
      smooth: true,
      symbolSize: 7,
      data: trendData.value.map((item) => item.value),
      lineStyle: { width: 3 },
      areaStyle: {
        // 主色渐变填充
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(26,58,110,0.28)' },
          { offset: 1, color: 'rgba(26,58,110,0.02)' }
        ])
      }
    }]
  })
}

// 渲染饼图(分类占比)
function renderPie() {
  if (!pieChart) return
  pieChart.setOption({
    color: COLOR_PALETTE,
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: { bottom: 0, textStyle: { color: '#6b7280' } },
    series: [{
      name: label.value + '占比',
      type: 'pie',
      radius: ['42%', '68%'],
      center: ['50%', '46%'],
      avoidLabelOverlap: true,
      itemStyle: { borderColor: '#fff', borderWidth: 2 },
      label: { formatter: '{b}\n{d}%', color: '#6b7280' },
      data: pieData.value
    }]
  })
}

// 各模块对比数据(从接口拉取)
const modulesData = ref([])

// 渲染柱状图(各模块对比,用真实数据)
function renderBar() {
  if (!barChart || modulesData.value.length === 0) return
  const modules = modulesData.value.map(m => m.name)
  const created = modulesData.value.map(m => m.created)
  const finished = modulesData.value.map(m => m.finished)
  barChart.setOption({
    color: [PRIMARY, '#C9A84C'],
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { data: ['新增量', '完成量'], top: 0, textStyle: { color: '#6b7280' } },
    grid: { left: 48, right: 24, top: 40, bottom: 30 },
    xAxis: {
      type: 'category',
      data: modules,
      axisLine: { lineStyle: { color: '#d0d7e2' } },
      axisLabel: { color: '#6b7280', rotate: 15 }
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: '#eef1f6' } },
      axisLabel: { color: '#6b7280' }
    },
    series: [
      { name: '新增量', type: 'bar', barWidth: 18, data: created, itemStyle: { borderRadius: [4, 4, 0, 0] } },
      { name: '完成量', type: 'bar', barWidth: 18, data: finished, itemStyle: { borderRadius: [4, 4, 0, 0] } }
    ]
  })
}

// 拉取各模块对比数据
async function fetchModulesComparison() {
  try {
    const res = await request.get('/statistics/modules/comparison')
    modulesData.value = res?.modules || []
    renderBar()
  } catch (err) {
    console.error('拉取模块对比数据失败:', err)
  }
}

// 按当前维度拉取统计数据并刷新折线 / 饼图
async function fetchStatistics() {
  loading.value = true
  try {
    // GET /api/statistics/:dimension -> { trend, pie, label }
    const res = await request.get(`/statistics/${dimension.value}`)
    trendData.value = res?.trend || []
    pieData.value = res?.pie || []
    label.value = res?.label || ''
    // 数据就绪后更新图表(确保实例已初始化)
    renderLine()
    renderPie()
  } finally {
    loading.value = false
  }
}

// 窗口尺寸变化时,三个图表自适应重绘
function handleResize() {
  lineChart?.resize()
  pieChart?.resize()
  barChart?.resize()
}

// 导出 / 打印:toast 演示
function onExport() {
  ElMessage.success(`已导出「${label.value}」统计数据(演示)`)
}
function onPrint() {
  ElMessage.success('已发送至打印队列(演示)')
}

// 监听维度变化:重新 fetch 并更新折线 / 饼图(柱状图为模块对比,不随维度变)
watch(dimension, () => {
  fetchStatistics()
})

onMounted(async () => {
  // 等待 DOM 渲染完成再初始化容器
  await nextTick()
  initCharts()
  await fetchModulesComparison() // 拉取模块对比数据并渲染柱状图
  await fetchStatistics() // 拉取首个维度数据并渲染折线 / 饼图
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  // 释放监听与 echarts 实例,避免内存泄漏
  window.removeEventListener('resize', handleResize)
  lineChart?.dispose()
  pieChart?.dispose()
  barChart?.dispose()
  lineChart = pieChart = barChart = null
})
</script>

<style scoped>
/* 顶部筛选栏:维度 + 周期 */
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 24px 48px;
  align-items: center;
  padding: 18px 20px;
  margin-bottom: 16px;
}
.filter-item {
  display: flex;
  align-items: center;
  gap: 12px;
}
.filter-label {
  font-size: 14px;
  font-weight: 600;
  color: #374151;
}

/* 概览卡片网格 */
.overview-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 16px;
}
.overview-card {
  padding: 20px;
  border-left: 4px solid var(--legal-primary);
}
.overview-label {
  font-size: 13px;
  color: #6b7280;
  margin-bottom: 10px;
}
.overview-value {
  font-size: 30px;
  font-weight: 700;
  color: var(--legal-primary);
  line-height: 1.1;
}
.overview-unit {
  font-size: 14px;
  font-weight: 500;
  color: #9ca3af;
  margin-left: 4px;
}
.overview-foot {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 12px;
  font-size: 12px;
}
.overview-foot.is-up { color: #16a34a; }
.overview-foot.is-down { color: #dc2626; }

/* 图表区 */
.chart-row {
  display: grid;
  grid-template-columns: 3fr 2fr;
  gap: 16px;
  margin-bottom: 16px;
}
.chart-card {
  padding: 18px 20px;
}
.chart-title {
  font-size: 15px;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 12px;
  padding-left: 10px;
  border-left: 3px solid var(--legal-gold);
}
/* 容器宽度自适应,高度固定;echarts 跟随容器 100% 宽度 */
.chart-box {
  width: 100%;
  height: 320px;
}
.chart-box--bar {
  height: 360px;
}

/* 响应式:窄屏下卡片与图表纵向堆叠 */
@media (max-width: 1100px) {
  .overview-grid { grid-template-columns: repeat(2, 1fr); }
  .chart-row { grid-template-columns: 1fr; }
}
@media (max-width: 640px) {
  .overview-grid { grid-template-columns: 1fr; }
}
</style>
