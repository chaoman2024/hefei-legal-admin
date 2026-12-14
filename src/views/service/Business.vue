<template>
  <PageContainer title="业务记录" subtitle="查看业务办理记录,跟踪办理过程与结果">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增业务</el-button>
    </template>

    <!-- 搜索筛选:关键词(业务号/申请人)+ 类型 + 状态 -->
    <SearchForm :fields="searchFields" v-model="query" @search="search" />

    <!-- 分页表格 -->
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

      <el-table-column prop="bizNo" label="业务号" width="120" align="center" />
      <el-table-column prop="type" label="类型" width="120" align="center">
        <template #default="{ row }">
          <el-tag size="small" :type="typeTagType(row.type)">{{ row.type }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="applicant" label="申请人" min-width="120" show-overflow-tooltip />
      <el-table-column prop="progress" label="进度" width="110" align="center">
        <template #default="{ row }">
          <el-tag size="small" type="info" effect="plain">{{ row.progress || '-' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" /></template>
      </el-table-column>
      <el-table-column prop="result" label="结果" min-width="120" show-overflow-tooltip>
        <template #default="{ row }">
          <span>{{ row.result || '—' }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="createTime" label="创建时间" width="120" align="center" />
      <el-table-column label="操作" width="340" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="View" @click="openDetail(row)">详情</el-button>
          <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button link type="warning" :icon="EditPen" @click="openAddRecord(row)">跟踪</el-button>
          <el-button
            link
            type="success"
            :icon="Check"
            :disabled="row.status === 'completed'"
            @click="handleComplete(row)"
          >办结</el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.bizNo)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增/编辑业务抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑业务' : '新增业务'"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="业务号" prop="bizNo">
          <el-input v-model="form.bizNo" placeholder="如 YW001" />
        </el-form-item>
        <el-form-item label="业务类型" prop="type">
          <el-select v-model="form.type" placeholder="请选择业务类型" style="width: 100%">
            <el-option v-for="t in typeOptions" :key="t" :label="t" :value="t" />
          </el-select>
        </el-form-item>
        <el-form-item label="申请人" prop="applicant">
          <el-input v-model="form.applicant" placeholder="请输入申请人" />
        </el-form-item>
        <el-form-item label="办理进度" prop="progress">
          <el-input v-model="form.progress" placeholder="如 受理中 / 已办结" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-select v-model="form.status" placeholder="请选择状态" style="width: 100%">
            <el-option label="处理中" value="processing" />
            <el-option label="已完成" value="completed" />
          </el-select>
        </el-form-item>
        <el-form-item label="办理结果">
          <el-input v-model="form.result" type="textarea" :rows="2" placeholder="办结时填写办理结果" />
        </el-form-item>
      </el-form>
    </FormDrawer>

    <!-- 添加跟踪记录抽屉 -->
    <FormDrawer
      v-model="recordVisible"
      title="添加跟踪记录"
      :size="460"
      :submitting="recordSubmitting"
      submit-text="提交记录"
      @submit="handleAddRecord"
    >
      <el-form ref="recordFormRef" :model="recordForm" :rules="recordRules" label-width="72px">
        <el-form-item label="业务号">
          <el-input :value="recordTarget?.bizNo" disabled />
        </el-form-item>
        <el-form-item label="记录内容" prop="content">
          <el-input
            v-model="recordForm.content"
            type="textarea"
            :rows="4"
            maxlength="200"
            show-word-limit
            placeholder="请输入本次办理过程的跟踪内容"
          />
        </el-form-item>
      </el-form>
    </FormDrawer>

    <!-- 业务详情抽屉:基本信息 + 办理过程时间线 -->
    <el-drawer v-model="detailVisible" title="业务详情" size="560px">
      <template v-if="detailRow">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="业务号">{{ detailRow.bizNo }}</el-descriptions-item>
          <el-descriptions-item label="业务类型">
            <el-tag size="small" :type="typeTagType(detailRow.type)">{{ detailRow.type }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="申请人">{{ detailRow.applicant }}</el-descriptions-item>
          <el-descriptions-item label="办理进度">{{ detailRow.progress || '—' }}</el-descriptions-item>
          <el-descriptions-item label="状态"><DictTag :value="detailRow.status" /></el-descriptions-item>
          <el-descriptions-item label="办理结果">{{ detailRow.result || '—' }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ detailRow.createTime }}</el-descriptions-item>
        </el-descriptions>

        <div class="record-title">办理过程记录</div>
        <el-timeline v-if="detailRow.records && detailRow.records.length" class="record-timeline">
          <el-timeline-item
            v-for="(rec, idx) in detailRow.records"
            :key="idx"
            :timestamp="rec.time"
            placement="top"
            type="primary"
          >
            {{ rec.content }}
          </el-timeline-item>
        </el-timeline>
        <el-empty v-else description="暂无办理过程记录" :image-size="80" />
      </template>
    </el-drawer>
  </PageContainer>
</template>

<script setup>
import { ref, reactive } from 'vue'
// 图标具名 import
import { Plus, Edit, Delete, Download, View, EditPen, Check } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// 业务类型枚举
const typeOptions = ['仲裁申请', '公证办理', '调解受理', '法律援助']

// useCrud:关键词模糊匹配 bizNo/applicant
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('businesses', {
  keywordFields: ['bizNo', 'applicant'],
  defaultQuery: { keyword: '', type: '', status: '' }
})

// 搜索栏字段:关键词 + 类型 + 状态
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '业务号/申请人' },
  { prop: 'type', label: '类型', type: 'select', options: [
    { label: '全部', value: '' }, ...typeOptions.map((t) => ({ label: t, value: t }))
  ] },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' }, { label: '处理中', value: 'processing' }, { label: '已完成', value: 'completed' }
  ] }
]

// 类型对应标签颜色
function typeTagType(type) {
  return ({ 仲裁申请: 'danger', 公证办理: 'primary', 调解受理: 'warning', 法律援助: 'success' })[type] || 'info'
}

// 当前时间字符串(yyyy-MM-dd HH:mm:ss)
function now() {
  return new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
}

// ===== 新增/编辑业务 =====
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, bizNo: '', type: '仲裁申请', applicant: '',
  progress: '受理中', status: 'processing', result: '', records: []
})
const form = reactive(emptyForm())

const rules = {
  bizNo: [{ required: true, message: '请输入业务号', trigger: 'blur' }],
  type: [{ required: true, message: '请选择业务类型', trigger: 'change' }],
  applicant: [{ required: true, message: '请输入申请人', trigger: 'blur' }],
  progress: [{ required: true, message: '请输入办理进度', trigger: 'blur' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
}

function resetForm(data) {
  Object.assign(form, emptyForm(), data || {})
  // 保证 records 为独立数组,避免编辑时引用污染列表数据
  form.records = data?.records ? [...data.records] : []
}
function openCreate() {
  resetForm()
  drawerVisible.value = true
}
function openEdit(row) {
  resetForm(row)
  drawerVisible.value = true
}

async function handleSubmit() {
  await formRef.value.validate()
  submitting.value = true
  try {
    if (!form.id) form.createTime = now().slice(0, 10)
    await save({ ...form })
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

// ===== 添加跟踪记录 =====
const recordVisible = ref(false)
const recordSubmitting = ref(false)
const recordFormRef = ref()
const recordTarget = ref(null)
const recordForm = reactive({ content: '' })
const recordRules = {
  content: [{ required: true, message: '请输入跟踪记录内容', trigger: 'blur' }]
}

function openAddRecord(row) {
  recordTarget.value = row
  recordForm.content = ''
  recordVisible.value = true
}

async function handleAddRecord() {
  await recordFormRef.value.validate()
  recordSubmitting.value = true
  try {
    const row = recordTarget.value
    // 往 records 推一条:含时间 + 内容
    const records = [...(row.records || []), { time: now(), content: recordForm.content }]
    await update(row.id, { ...row, records })
    recordVisible.value = false
    ElMessage.success('跟踪记录已添加')
  } finally {
    recordSubmitting.value = false
  }
}

// ===== 办结 =====
async function handleComplete(row) {
  const records = [...(row.records || []), { time: now(), content: '业务已办结' }]
  await update(row.id, {
    ...row,
    status: 'completed',
    progress: '已办结',
    result: row.result || '办理完成',
    records
  })
}

// ===== 详情抽屉 =====
const detailVisible = ref(false)
const detailRow = ref(null)
function openDetail(row) {
  detailRow.value = row
  detailVisible.value = true
}

// ===== CSV 导出 =====
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('业务记录', list.value.map((r) => ({
    业务号: r.bizNo, 类型: r.type, 申请人: r.applicant, 进度: r.progress,
    状态: r.status === 'completed' ? '已完成' : '处理中',
    结果: r.result, 创建时间: r.createTime, 记录数: (r.records || []).length
  })))
  ElMessage.success('已导出当前页数据')
}
</script>

<style scoped>
.record-title {
  margin: 20px 0 12px;
  font-size: 14px;
  font-weight: 600;
  color: var(--legal-primary);
  border-left: 3px solid var(--legal-gold);
  padding-left: 8px;
}
.record-timeline {
  padding-left: 4px;
}
</style>
