<template>
  <PageContainer title="智能合同审查" subtitle="查看用户合同审查记录与风险分析">
    <!-- 顶部收费模式配置区:演示用,保存仅 toast -->
    <div class="charge-config">
      <div class="charge-config__label">
        <el-icon><Setting /></el-icon>
        <span>收费模式配置</span>
      </div>
      <el-radio-group v-model="chargeConfig">
        <el-radio value="full">全程收费</el-radio>
        <el-radio value="freeFirst">前期免费后期收费</el-radio>
      </el-radio-group>
      <el-button type="primary" :icon="Check" @click="saveChargeConfig">保存配置</el-button>
    </div>

    <!-- 搜索筛选:关键词(用户/文件名)+ 风险等级 + 状态 -->
    <SearchForm :fields="searchFields" v-model="query" @search="search" />

    <DataTable
      :data="list"
      :loading="loading"
      :total="total"
      :page="page"
      :page-size="pageSize"
      selectable
      @update:page="onPageChange"
      @update:pageSize="onPageSizeChange"
      @selection-change="onSelectionChange"
      @refresh="fetchList"
    >
      <template #toolbar>
        <el-button type="danger" plain :icon="Delete" :disabled="!selection.length" @click="batchRemove">
          批量删除
        </el-button>
        <el-button :icon="Download" plain @click="onExport">导出</el-button>
      </template>

      <el-table-column prop="user" label="用户" width="120" />
      <el-table-column prop="fileName" label="文件名" min-width="220" show-overflow-tooltip>
        <template #default="{ row }">
          <el-icon style="margin-right: 6px; vertical-align: -2px"><Document /></el-icon>
          <span>{{ row.fileName }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="riskLevel" label="风险等级" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.riskLevel" :map="riskMap" /></template>
      </el-table-column>
      <el-table-column prop="riskCount" label="风险点数" width="100" align="center" sortable>
        <template #default="{ row }">
          <span :class="{ 'risk-count--warn': row.riskCount > 0 }">{{ row.riskCount }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="chargeMode" label="收费模式" width="100" align="center">
        <template #default="{ row }">
          <el-tag size="small" :type="row.chargeMode === '收费' ? 'warning' : 'success'">{{ row.chargeMode }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="amount" label="金额" width="110" align="right">
        <template #default="{ row }">{{ formatMoney(row.amount) }}</template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" /></template>
      </el-table-column>
      <el-table-column prop="createTime" label="审查时间" width="160" align="center" />
      <el-table-column label="操作" width="180" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="View" @click="openReport(row)">查看报告</el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.fileName)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 审查报告抽屉:只读展示 -->
    <el-drawer v-model="reportVisible" title="合同审查报告" size="560">
      <div v-if="current" class="report">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="文件名">{{ current.fileName }}</el-descriptions-item>
          <el-descriptions-item label="送审用户">{{ current.user }}</el-descriptions-item>
          <el-descriptions-item label="风险等级">
            <DictTag :value="current.riskLevel" :map="riskMap" />
          </el-descriptions-item>
          <el-descriptions-item label="风险点数">{{ current.riskCount }} 项</el-descriptions-item>
          <el-descriptions-item label="收费模式">
            <el-tag size="small" :type="current.chargeMode === '收费' ? 'warning' : 'success'">
              {{ current.chargeMode }}
            </el-tag>
            <span style="margin-left: 8px">{{ formatMoney(current.amount) }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="审查状态">
            <DictTag :value="current.status" />
          </el-descriptions-item>
          <el-descriptions-item label="审查时间">{{ current.createTime }}</el-descriptions-item>
        </el-descriptions>

        <div class="report__section-title">风险点明细</div>
        <el-timeline v-if="riskPoints.length">
          <el-timeline-item
            v-for="(item, idx) in riskPoints"
            :key="idx"
            :type="item.type"
            :hollow="true"
          >
            <div class="report__risk-title">
              <el-tag size="small" :type="item.type">{{ item.levelText }}</el-tag>
              <span>{{ item.title }}</span>
            </div>
            <div class="report__risk-desc">{{ item.desc }}</div>
          </el-timeline-item>
        </el-timeline>
        <el-empty v-else description="未发现明显风险点" :image-size="80" />
      </div>
    </el-drawer>
  </PageContainer>
</template>

<script setup>
// 智能合同审查 - 查看用户合同审查记录、风险分析与收费模式配置
import { ref, computed } from 'vue'
import { Delete, Download, View, Document, Setting, Check } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'
import { formatMoney } from '@/utils/format'

// 列表 CRUD:资源名 contractReviews,关键词匹配 用户/文件名
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  remove, batchRemove, onSelectionChange
} = useCrud('contractReviews', {
  keywordFields: ['user', 'fileName'],
  defaultQuery: { keyword: '', riskLevel: '', status: '' }
})

// 风险等级标签映射(覆盖内置 medium=中评)
const riskMap = {
  high: { label: '高', type: 'danger' },
  medium: { label: '中', type: 'warning' },
  low: { label: '低', type: 'info' }
}

// 搜索字段:关键词 + 风险等级 + 状态
const searchFields = ref([
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '用户/文件名' },
  { prop: 'riskLevel', label: '风险等级', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '高', value: 'high' },
    { label: '中', value: 'medium' },
    { label: '低', value: 'low' }
  ] },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '已完成', value: 'completed' },
    { label: '处理中', value: 'processing' }
  ] }
])

// 收费模式配置(演示):全程收费 / 前期免费后期收费
const chargeConfig = ref('freeFirst')
function saveChargeConfig() {
  const text = chargeConfig.value === 'full' ? '全程收费' : '前期免费后期收费'
  ElMessage.success('收费模式已保存:' + text + '(演示)')
}

// 审查报告抽屉
const reportVisible = ref(false)
const current = ref(null)

function openReport(row) {
  current.value = row
  reportVisible.value = true
}

// 根据风险等级与风险点数生成 mock 风险点明细
const riskPointBank = [
  { title: '违约责任约定不明', desc: '合同未明确约定违约金计算方式及上限,存在争议隐患。', level: 'high' },
  { title: '付款条款缺乏时间节点', desc: '付款义务未绑定明确时间或里程碑,易引发履约纠纷。', level: 'high' },
  { title: '管辖与争议解决条款缺失', desc: '未约定争议解决方式及管辖法院/仲裁机构。', level: 'medium' },
  { title: '保密条款范围过宽', desc: '保密义务范围与期限界定模糊,可能加重一方负担。', level: 'medium' },
  { title: '知识产权归属未明确', desc: '成果物的知识产权归属约定不够清晰。', level: 'medium' },
  { title: '通知送达地址未列明', desc: '建议补充双方有效送达地址与联系方式。', level: 'low' },
  { title: '附件清单不完整', desc: '正文引用的附件未随合同一并列示。', level: 'low' }
]

const levelTextMap = { high: '高风险', medium: '中风险', low: '低风险' }
const levelTagMap = { high: 'danger', medium: 'warning', low: 'info' }

// 抽屉内展示的风险点列表(取若干条,数量与 riskCount 对齐)
const riskPoints = computed(() => {
  if (!current.value) return []
  const count = Math.min(current.value.riskCount || 0, riskPointBank.length)
  // 高风险记录优先展示高风险点
  const sorted = [...riskPointBank].sort((a, b) => {
    const order = { high: 0, medium: 1, low: 2 }
    return order[a.level] - order[b.level]
  })
  return sorted.slice(0, count).map((item) => ({
    ...item,
    levelText: levelTextMap[item.level],
    type: levelTagMap[item.level]
  }))
})

// 导出当前页为 CSV
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('合同审查记录', list.value.map((r) => ({
    用户: r.user,
    文件名: r.fileName,
    风险等级: riskMap[r.riskLevel]?.label || r.riskLevel,
    风险点数: r.riskCount,
    收费模式: r.chargeMode,
    金额: r.amount,
    状态: r.status === 'completed' ? '已完成' : '处理中',
    审查时间: r.createTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>

<style scoped>
/* 收费模式配置区 */
.charge-config {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 20px;
  margin-bottom: 16px;
  background: #fff;
  border: 1px solid #ebeef5;
  border-left: 3px solid var(--legal-primary);
  border-radius: 6px;
}
.charge-config__label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  color: var(--legal-primary);
}
.charge-config__label .el-icon { font-size: 16px; }

.risk-count--warn { color: var(--legal-gold); font-weight: 600; }

/* 审查报告 */
.report__section-title {
  margin: 24px 0 12px;
  font-size: 15px;
  font-weight: 600;
  color: var(--legal-primary);
  border-left: 3px solid var(--legal-gold);
  padding-left: 10px;
}
.report__risk-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: #303133;
}
.report__risk-desc {
  margin-top: 4px;
  font-size: 13px;
  color: #6b7280;
  line-height: 1.7;
}
</style>
