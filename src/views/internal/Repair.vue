<template>
  <PageContainer title="报事报修" subtitle="园区报修任务全流程管理:确认审核 → 分派 → 维修 → 验收">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增报修</el-button>
    </template>

    <!-- 园区任务总览统计卡 -->
    <el-row :gutter="16" class="stat-row">
      <el-col :span="8">
        <div class="stat-card stat-pending">
          <div class="stat-icon"><el-icon><Clock /></el-icon></div>
          <div class="stat-meta">
            <div class="stat-num">{{ stats.pending }}</div>
            <div class="stat-label">待处理</div>
          </div>
        </div>
      </el-col>
      <el-col :span="8">
        <div class="stat-card stat-processing">
          <div class="stat-icon"><el-icon><Loading /></el-icon></div>
          <div class="stat-meta">
            <div class="stat-num">{{ stats.processing }}</div>
            <div class="stat-label">处理中</div>
          </div>
        </div>
      </el-col>
      <el-col :span="8">
        <div class="stat-card stat-completed">
          <div class="stat-icon"><el-icon><CircleCheck /></el-icon></div>
          <div class="stat-meta">
            <div class="stat-num">{{ stats.completed }}</div>
            <div class="stat-label">已完成</div>
          </div>
        </div>
      </el-col>
    </el-row>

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

      <el-table-column prop="repairNo" label="报修号" width="120" />
      <el-table-column prop="title" label="标题" min-width="180" show-overflow-tooltip />
      <el-table-column prop="location" label="位置" width="130" align="center" show-overflow-tooltip />
      <el-table-column prop="reporter" label="报修人" width="110" align="center" />
      <el-table-column prop="stepName" label="当前步骤" width="140" align="center">
        <template #default="{ row }">
          <el-tag size="small" type="primary" effect="plain">
            {{ row.step }}/{{ STEP_NAMES.length }} · {{ row.stepName }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="handler" label="处理人" width="110" align="center">
        <template #default="{ row }">
          <span>{{ row.handler || '—' }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" /></template>
      </el-table-column>
      <el-table-column prop="createTime" label="报修时间" width="120" align="center" />
      <el-table-column label="操作" width="240" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="View" @click="openDetail(row)">详情</el-button>
          <el-button
            link
            type="success"
            :icon="Right"
            :disabled="row.step >= STEP_NAMES.length"
            @click="advance(row)"
          >推进</el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.repairNo)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增/编辑报修抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑报修' : '新增报修'"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="如:A栋301空调维修" maxlength="50" show-word-limit />
        </el-form-item>
        <el-form-item label="位置" prop="location">
          <el-input v-model="form.location" placeholder="如:A栋301室 / 公共区域" />
        </el-form-item>
        <el-form-item label="报修人" prop="reporter">
          <el-input v-model="form.reporter" placeholder="报修企业 / 联系人" />
        </el-form-item>
        <el-form-item label="问题描述" prop="description">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="4"
            placeholder="请描述故障现象、影响范围等"
            maxlength="200"
            show-word-limit
          />
        </el-form-item>
      </el-form>
    </FormDrawer>

    <!-- 详情抽屉:7 步进度 + 处理时间线 -->
    <el-drawer v-model="detailVisible" :title="'报修详情 · ' + (detail.repairNo || '')" size="560px">
      <div v-if="detail.id" class="detail-wrap">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="报修号">{{ detail.repairNo }}</el-descriptions-item>
          <el-descriptions-item label="状态"><DictTag :value="detail.status" /></el-descriptions-item>
          <el-descriptions-item label="标题" :span="2">{{ detail.title }}</el-descriptions-item>
          <el-descriptions-item label="位置">{{ detail.location }}</el-descriptions-item>
          <el-descriptions-item label="报修人">{{ detail.reporter }}</el-descriptions-item>
          <el-descriptions-item label="处理人">{{ detail.handler || '未分派' }}</el-descriptions-item>
          <el-descriptions-item label="报修时间">{{ detail.createTime }}</el-descriptions-item>
          <el-descriptions-item label="问题描述" :span="2">{{ detail.description || '—' }}</el-descriptions-item>
        </el-descriptions>

        <!-- 7 步进度条 -->
        <h4 class="detail-subtitle">处理进度</h4>
        <el-steps :active="detail.step" align-center finish-status="success" process-status="process">
          <el-step v-for="(name, i) in STEP_NAMES" :key="i" :title="name" />
        </el-steps>

        <!-- 推进操作 -->
        <div class="detail-actions">
          <el-button
            type="success"
            :icon="Right"
            :disabled="detail.step >= STEP_NAMES.length"
            @click="advance(detail)"
          >
            推进下一步{{ detail.step < STEP_NAMES.length ? '(' + STEP_NAMES[detail.step] + ')' : '' }}
          </el-button>
        </div>

        <!-- 处理时间线 -->
        <h4 class="detail-subtitle">处理记录</h4>
        <el-timeline v-if="detail.records && detail.records.length">
          <el-timeline-item
            v-for="(rec, i) in detail.records"
            :key="i"
            :timestamp="rec.time"
            placement="top"
            type="primary"
          >
            <span class="rec-step">{{ rec.stepName }}</span>
            <span class="rec-action">{{ rec.action }}</span>
            <span v-if="rec.operator" class="rec-operator">— {{ rec.operator }}</span>
          </el-timeline-item>
        </el-timeline>
        <el-empty v-else description="暂无处理记录" :image-size="80" />
      </div>
    </el-drawer>
  </PageContainer>
</template>

<script setup>
// 报事报修 - 园区报修任务 7 步流程管理页
import { ref, reactive, computed } from 'vue'
import { Plus, Delete, Download, View, Right, Clock, Loading, CircleCheck } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// 7 步流程名(下标 0~6 对应 step 1~7)
const STEP_NAMES = ['待确认', '已审核', '已分派', '维修中', '待验收', '已验收', '已完成']

const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('repairs', {
  keywordFields: ['repairNo', 'title'],
  defaultQuery: { keyword: '', status: '' }
})

// 搜索栏:关键词(报修号/标题)+ 状态
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '报修号 / 标题' },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '待处理', value: 'pending' },
    { label: '处理中', value: 'processing' },
    { label: '已完成', value: 'completed' }
  ] }
]

// 园区任务总览(基于当前页数据统计)
const stats = computed(() => {
  const s = { pending: 0, processing: 0, completed: 0 }
  for (const r of list.value) {
    if (s[r.status] !== undefined) s[r.status]++
  }
  return s
})

// 根据步骤推导状态:第 1 步待处理,最后一步已完成,其余处理中
function deriveStatus(step) {
  if (step <= 1) return 'pending'
  if (step >= STEP_NAMES.length) return 'completed'
  return 'processing'
}

// 当前时间字符串(yyyy-MM-dd HH:mm:ss)
function now() {
  return new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
}

// ===== 新增/编辑表单 =====
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, repairNo: '', title: '', location: '', reporter: '', description: '',
  step: 1, stepName: STEP_NAMES[0], handler: '', status: 'pending', records: []
})
const form = reactive(emptyForm())

const rules = {
  title: [{ required: true, message: '请输入报修标题', trigger: 'blur' }],
  location: [{ required: true, message: '请输入报修位置', trigger: 'blur' }],
  reporter: [{ required: true, message: '请输入报修人', trigger: 'blur' }],
  description: [{ required: true, message: '请输入问题描述', trigger: 'blur' }]
}

function resetForm(data) {
  Object.assign(form, emptyForm(), data || {})
}
function openCreate() {
  resetForm()
  drawerVisible.value = true
}

async function handleSubmit() {
  await formRef.value.validate()
  submitting.value = true
  try {
    const payload = { ...form }
    if (!payload.id) {
      // 新建:初始化为第 1 步并写入首条记录
      payload.step = 1
      payload.stepName = STEP_NAMES[0]
      payload.status = 'pending'
      payload.createTime = now().slice(0, 10)
      payload.records = [{ time: now(), stepName: STEP_NAMES[0], action: '提交报修', operator: payload.reporter }]
    }
    await save(payload)
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

// ===== 推进下一步:step+1,更新 stepName 与 status,追加记录 =====
async function advance(row) {
  if (row.step >= STEP_NAMES.length) {
    ElMessage.info('该报修已到达最后步骤')
    return
  }
  const nextStep = row.step + 1
  const nextName = STEP_NAMES[nextStep - 1]
  const records = Array.isArray(row.records) ? [...row.records] : []
  records.push({ time: now(), stepName: nextName, action: '推进至「' + nextName + '」', operator: row.handler || '运营组' })
  const payload = {
    ...row,
    step: nextStep,
    stepName: nextName,
    status: deriveStatus(nextStep),
    records
  }
  await update(row.id, payload)
  // 详情抽屉打开时同步刷新展示
  if (detailVisible.value && detail.id === row.id) Object.assign(detail, payload)
}

// ===== 详情抽屉 =====
const detailVisible = ref(false)
const detail = reactive({})
function openDetail(row) {
  Object.assign(detail, JSON.parse(JSON.stringify(row)))
  detailVisible.value = true
}

// ===== CSV 导出 =====
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('报事报修', list.value.map((r) => ({
    报修号: r.repairNo, 标题: r.title, 位置: r.location, 报修人: r.reporter,
    当前步骤: r.step + '/' + STEP_NAMES.length + ' ' + r.stepName,
    处理人: r.handler || '', 状态: r.status, 报修时间: r.createTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>

<style scoped>
.stat-row {
  margin-bottom: 16px;
}
.stat-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 18px 22px;
  border-radius: 8px;
  background: #fff;
  border: 1px solid #ebeef5;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}
.stat-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 10px;
  font-size: 24px;
  color: #fff;
}
.stat-pending .stat-icon { background: #e6a23c; }
.stat-processing .stat-icon { background: var(--legal-primary, #409eff); }
.stat-completed .stat-icon { background: #67c23a; }
.stat-num {
  font-size: 26px;
  font-weight: 700;
  line-height: 1.2;
  color: #1f2937;
}
.stat-label {
  font-size: 13px;
  color: #6b7280;
  margin-top: 2px;
}
.detail-wrap {
  padding: 4px 4px 24px;
}
.detail-subtitle {
  margin: 24px 0 16px;
  font-size: 14px;
  color: var(--legal-primary, #409eff);
  font-weight: 600;
}
.detail-actions {
  margin: 20px 0 4px;
  text-align: center;
}
.rec-step {
  font-weight: 600;
  margin-right: 8px;
  color: #1f2937;
}
.rec-action {
  color: #4b5563;
}
.rec-operator {
  margin-left: 8px;
  color: #9ca3af;
  font-size: 12px;
}
</style>
