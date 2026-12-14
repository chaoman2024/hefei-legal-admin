<template>
  <PageContainer title="工单管理" subtitle="法务咨询/调解工单全生命周期管理(发起→受理→分派→办结)">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增工单</el-button>
    </template>

    <!-- 搜索筛选:关键词 + 类型 + 状态 + 优先级 -->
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

      <el-table-column prop="orderNo" label="工单号" width="160" />
      <el-table-column prop="type" label="类型" width="100" align="center">
        <template #default="{ row }">
          <el-tag size="small" :type="row.type === '咨询类' ? 'primary' : 'success'">{{ row.type }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="title" label="标题" min-width="200" show-overflow-tooltip />
      <el-table-column prop="applicant" label="申请人" width="100" align="center" />
      <el-table-column prop="priority" label="优先级" width="90" align="center">
        <template #default="{ row }"><DictTag :value="row.priority" :map="priorityMap" /></template>
      </el-table-column>
      <el-table-column prop="handler" label="处理人" width="100" align="center">
        <template #default="{ row }">{{ row.handler || '—' }}</template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" /></template>
      </el-table-column>
      <el-table-column prop="createTime" label="创建时间" width="160" align="center" />
      <el-table-column label="操作" width="320" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="View" @click="openDetail(row)">详情</el-button>
          <el-button v-if="row.status === 'pending'" link type="success" :icon="Check" @click="accept(row)">受理</el-button>
          <el-button v-if="['assigned', 'processing'].includes(row.status)" link type="warning" :icon="Promotion" @click="openAssign(row)">分派</el-button>
          <el-button v-if="row.status !== 'completed'" link type="info" :icon="CircleCheck" @click="complete(row)">办结</el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.orderNo)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增/编辑工单抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑工单' : '新增工单'"
      :size="600"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="工单类型" prop="type">
          <el-select v-model="form.type" placeholder="请选择类型" style="width: 100%">
            <el-option label="咨询类" value="咨询类" />
            <el-option label="调解类" value="调解类" />
          </el-select>
        </el-form-item>
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入工单标题" maxlength="60" show-word-limit />
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="申请人" prop="applicant">
              <el-input v-model="form.applicant" placeholder="申请人姓名" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="联系电话" prop="phone">
              <el-input v-model="form.phone" placeholder="手机号码" maxlength="11" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="优先级" prop="priority">
          <el-radio-group v-model="form.priority">
            <el-radio-button value="high">高</el-radio-button>
            <el-radio-button value="medium">中</el-radio-button>
            <el-radio-button value="low">低</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="工单内容" prop="content">
          <el-input v-model="form.content" type="textarea" :rows="4" placeholder="请描述工单具体诉求/问题" maxlength="500" show-word-limit />
        </el-form-item>
      </el-form>
    </FormDrawer>

    <!-- 分派处理人对话框 -->
    <el-dialog v-model="assignVisible" title="分派处理人" width="420px">
      <el-form ref="assignFormRef" :model="assignForm" :rules="assignRules" label-width="80px">
        <el-form-item label="处理人" prop="handler">
          <el-input v-model="assignForm.handler" placeholder="请输入处理人姓名" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="assignVisible = false">取消</el-button>
        <el-button type="primary" :loading="assigning" @click="confirmAssign">确认分派</el-button>
      </template>
    </el-dialog>

    <!-- 工单详情抽屉:工单信息 + 处理记录时间线 -->
    <el-drawer v-model="detailVisible" title="工单详情" size="560px" :destroy-on-close="true">
      <template v-if="detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="工单号">{{ detail.orderNo }}</el-descriptions-item>
          <el-descriptions-item label="类型">
            <el-tag size="small" :type="detail.type === '咨询类' ? 'primary' : 'success'">{{ detail.type }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="标题" :span="2">{{ detail.title }}</el-descriptions-item>
          <el-descriptions-item label="申请人">{{ detail.applicant }}</el-descriptions-item>
          <el-descriptions-item label="联系电话">{{ detail.phone }}</el-descriptions-item>
          <el-descriptions-item label="优先级">
            <DictTag :value="detail.priority" :map="priorityMap" />
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            <DictTag :value="detail.status" />
          </el-descriptions-item>
          <el-descriptions-item label="处理人">{{ detail.handler || '未分派' }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ detail.createTime }}</el-descriptions-item>
          <el-descriptions-item label="工单内容" :span="2">{{ detail.content }}</el-descriptions-item>
        </el-descriptions>

        <h4 class="detail-subtitle">处理记录</h4>
        <el-timeline v-if="detail.records && detail.records.length">
          <el-timeline-item
            v-for="(rec, idx) in detail.records"
            :key="idx"
            :timestamp="rec.time"
            placement="top"
            :type="recordDotType(rec.action)"
          >
            <div class="record-action">{{ rec.action }}</div>
            <div v-if="rec.operator" class="record-meta">操作人:{{ rec.operator }}</div>
            <div v-if="rec.remark" class="record-remark">{{ rec.remark }}</div>
          </el-timeline-item>
        </el-timeline>
        <el-empty v-else description="暂无处理记录" :image-size="80" />
      </template>
    </el-drawer>
  </PageContainer>
</template>

<script setup>
// 工单管理 - 法务咨询/调解工单全生命周期
import { ref, reactive } from 'vue'
import { Plus, Delete, Download, View, Check, Promotion, CircleCheck } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// 优先级 DictTag 自定义映射(避免与内置 medium=中评 冲突)
const priorityMap = {
  high: { label: '高', type: 'danger' },
  medium: { label: '中', type: 'warning' },
  low: { label: '低', type: 'info' }
}

// CRUD:资源名 workorders,关键词匹配 工单号/标题/申请人
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('workorders', {
  keywordFields: ['orderNo', 'title', 'applicant'],
  defaultQuery: { keyword: '', type: '', status: '', priority: '' }
})

// 搜索筛选项:关键词 + 类型 + 状态 + 优先级
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '工单号/标题/申请人' },
  { prop: 'type', label: '类型', type: 'select', options: [
    { label: '全部', value: '' }, { label: '咨询类', value: '咨询类' }, { label: '调解类', value: '调解类' }
  ] },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '待处理', value: 'pending' }, { label: '已分派', value: 'assigned' },
    { label: '处理中', value: 'processing' }, { label: '已完成', value: 'completed' }
  ] },
  { prop: 'priority', label: '优先级', type: 'select', options: [
    { label: '全部', value: '' }, { label: '高', value: 'high' }, { label: '中', value: 'medium' }, { label: '低', value: 'low' }
  ] }
]

// ===== 新增/编辑表单 =====
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, orderNo: '', type: '咨询类', title: '', applicant: '', phone: '',
  priority: 'medium', status: 'pending', handler: '', content: '', records: []
})
const form = reactive(emptyForm())

// 表单校验规则
const rules = {
  type: [{ required: true, message: '请选择工单类型', trigger: 'change' }],
  title: [{ required: true, message: '请输入工单标题', trigger: 'blur' }],
  applicant: [{ required: true, message: '请输入申请人', trigger: 'blur' }],
  phone: [
    { required: true, message: '请输入联系电话', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ],
  priority: [{ required: true, message: '请选择优先级', trigger: 'change' }],
  content: [{ required: true, message: '请输入工单内容', trigger: 'blur' }]
}

// 生成工单号
function genOrderNo() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
  return `WO${stamp}${String(Math.floor(Math.random() * 9000) + 1000)}`
}
// 当前时间字符串
function now() {
  return new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
}

function resetForm(data) {
  Object.assign(form, emptyForm(), data || {})
}
function openCreate() {
  resetForm()
  drawerVisible.value = true
}

// 提交新增/编辑
async function handleSubmit() {
  await formRef.value.validate()
  submitting.value = true
  try {
    const payload = { ...form }
    if (!payload.id) {
      // 新增:补充工单号 / 创建时间 / 初始处理记录
      payload.orderNo = payload.orderNo || genOrderNo()
      payload.createTime = now()
      payload.records = [{ time: now(), action: '工单创建', operator: payload.applicant, remark: payload.content }]
    }
    await save(payload)
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

// ===== 行内流程操作 =====
// 追加一条处理记录并更新工单
function appendRecord(row, patch, action, remark) {
  const records = Array.isArray(row.records) ? [...row.records] : []
  records.push({ time: now(), action, operator: '当前用户', remark: remark || '' })
  return update(row.id, { ...row, ...patch, records })
}

// 受理:pending -> assigned
async function accept(row) {
  await appendRecord(row, { status: 'assigned' }, '工单受理', '已受理,等待分派处理人')
}

// 办结:任意 -> completed
async function complete(row) {
  await ElMessageBox.confirm(`确认将工单「${row.orderNo}」标记为已办结?`, '办结确认', {
    type: 'warning', confirmButtonText: '办结', cancelButtonText: '取消'
  })
  await appendRecord(row, { status: 'completed' }, '工单办结', '工单已处理完成')
}

// ===== 分派处理人 =====
const assignVisible = ref(false)
const assigning = ref(false)
const assignFormRef = ref()
const assignTarget = ref(null)
const assignForm = reactive({ handler: '' })
const assignRules = {
  handler: [{ required: true, message: '请输入处理人姓名', trigger: 'blur' }]
}
function openAssign(row) {
  assignTarget.value = row
  assignForm.handler = row.handler || ''
  assignVisible.value = true
}
async function confirmAssign() {
  await assignFormRef.value.validate()
  assigning.value = true
  try {
    const row = assignTarget.value
    await appendRecord(
      row,
      { handler: assignForm.handler, status: 'processing' },
      '分派处理人',
      `已分派给 ${assignForm.handler} 处理`
    )
    assignVisible.value = false
  } finally {
    assigning.value = false
  }
}

// ===== 详情抽屉 =====
const detailVisible = ref(false)
const detail = ref(null)
function openDetail(row) {
  detail.value = row
  detailVisible.value = true
}
// 时间线节点颜色:按动作语义着色
function recordDotType(action = '') {
  if (action.includes('创建')) return 'primary'
  if (action.includes('受理') || action.includes('分派')) return 'warning'
  if (action.includes('办结') || action.includes('完成')) return 'success'
  return 'info'
}

// ===== CSV 导出 =====
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  const statusText = { pending: '待处理', assigned: '已分派', processing: '处理中', completed: '已完成' }
  const priorityText = { high: '高', medium: '中', low: '低' }
  exportToCsv('工单管理', list.value.map((r) => ({
    工单号: r.orderNo,
    类型: r.type,
    标题: r.title,
    申请人: r.applicant,
    联系电话: r.phone,
    优先级: priorityText[r.priority] || r.priority,
    处理人: r.handler || '',
    状态: statusText[r.status] || r.status,
    创建时间: r.createTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>

<style scoped>
.detail-subtitle {
  margin: 24px 0 16px;
  font-size: 15px;
  color: var(--legal-primary);
  font-weight: 600;
}
.record-action {
  font-weight: 600;
  color: #1f2937;
}
.record-meta {
  font-size: 12px;
  color: #6b7280;
  margin-top: 2px;
}
.record-remark {
  font-size: 13px;
  color: #4b5563;
  margin-top: 4px;
}
</style>
