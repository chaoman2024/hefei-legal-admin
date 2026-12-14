<template>
  <PageContainer title="反馈记录" subtitle="接收企业/公众诉求,按类型分发并全流程跟进交办、办理与回复办结">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">登记诉求</el-button>
    </template>

    <!-- 搜索筛选:关键词(编号/标题)+ 类型 + 状态 -->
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

      <el-table-column prop="fbNo" label="编号" width="120" align="center" />
      <el-table-column prop="type" label="类型" width="90" align="center">
        <template #default="{ row }"><DictTag :value="row.type" :map="typeMap" /></template>
      </el-table-column>
      <el-table-column prop="title" label="标题" min-width="200" show-overflow-tooltip />
      <el-table-column prop="department" label="交办部门" width="110" align="center">
        <template #default="{ row }">
          <span v-if="row.department">{{ row.department }}</span>
          <span v-else style="color: #c0c4cc">未交办</span>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" /></template>
      </el-table-column>
      <el-table-column prop="createTime" label="提交时间" width="170" align="center" />
      <el-table-column label="操作" width="320" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="View" @click="openDetail(row)">详情</el-button>
          <!-- 交办:待处理 / 已交办 时可交办或改派 -->
          <el-button
            v-if="row.status === 'pending' || row.status === 'assigned'"
            link type="warning" :icon="Promotion" @click="openAssign(row)"
          >交办</el-button>
          <!-- 办理:已交办 → 处理中 -->
          <el-button
            v-if="row.status === 'assigned'"
            link type="primary" :icon="SetUp" @click="startProcess(row)"
          >办理</el-button>
          <!-- 回复办结:处理中 → 已完成 -->
          <el-button
            v-if="row.status === 'processing'"
            link type="success" :icon="ChatLineSquare" @click="openReply(row)"
          >回复办结</el-button>
          <el-button link type="info" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.fbNo)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增/编辑抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑诉求' : '登记诉求'"
      :size="600"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="诉求编号">
              <el-input v-model="form.fbNo" disabled placeholder="保存后自动生成" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="诉求类型" prop="type">
              <el-select v-model="form.type" placeholder="请选择类型" style="width: 100%">
                <el-option v-for="t in typeOptions" :key="t" :label="t" :value="t" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="诉求标题" prop="title">
          <el-input v-model="form.title" placeholder="一句话概括诉求" maxlength="60" show-word-limit />
        </el-form-item>
        <el-form-item label="诉求内容" prop="content">
          <el-input v-model="form.content" type="textarea" :rows="5" placeholder="请输入诉求的详细内容" maxlength="500" show-word-limit />
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="交办部门">
              <el-select v-model="form.department" clearable placeholder="可暂不交办" style="width: 100%">
                <el-option v-for="d in departmentOptions" :key="d" :label="d" :value="d" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="处理状态">
              <el-select v-model="form.status" style="width: 100%">
                <el-option v-for="s in statusOptions" :key="s.value" :label="s.label" :value="s.value" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </FormDrawer>

    <!-- 交办抽屉:选择部门,状态置为已交办 -->
    <FormDrawer
      v-model="assignVisible"
      title="交办部门"
      :size="460"
      submit-text="确认交办"
      :submitting="submitting"
      @submit="handleAssign"
    >
      <el-form ref="assignRef" :model="assignForm" :rules="assignRules" label-width="88px">
        <el-form-item label="诉求编号">
          <el-input :model-value="assignForm.fbNo" disabled />
        </el-form-item>
        <el-form-item label="交办部门" prop="department">
          <el-select v-model="assignForm.department" placeholder="请选择承办部门" style="width: 100%">
            <el-option v-for="d in departmentOptions" :key="d" :label="d" :value="d" />
          </el-select>
        </el-form-item>
        <el-alert type="info" :closable="false" show-icon
          title="交办后该诉求状态将变更为「已分派」,由对应部门接单办理。" style="margin-top: 4px" />
      </el-form>
    </FormDrawer>

    <!-- 回复办结抽屉:填写答复,状态置为已完成 -->
    <FormDrawer
      v-model="replyVisible"
      title="回复办结"
      :size="540"
      submit-text="提交办结"
      :submitting="submitting"
      @submit="handleReply"
    >
      <el-form ref="replyRef" :model="replyForm" :rules="replyRules" label-width="88px">
        <el-form-item label="诉求编号">
          <el-input :model-value="replyForm.fbNo" disabled />
        </el-form-item>
        <el-form-item label="承办部门">
          <el-input :model-value="replyForm.department" disabled />
        </el-form-item>
        <el-form-item label="办结答复" prop="reply">
          <el-input v-model="replyForm.reply" type="textarea" :rows="5"
            placeholder="请输入对诉求的处理结果与答复意见" maxlength="500" show-word-limit />
        </el-form-item>
      </el-form>
    </FormDrawer>

    <!-- 详情抽屉:只读展示诉求全文与处理进展 -->
    <el-drawer v-model="detailVisible" title="诉求详情" size="520px">
      <el-descriptions v-if="current" :column="1" border>
        <el-descriptions-item label="诉求编号">{{ current.fbNo }}</el-descriptions-item>
        <el-descriptions-item label="诉求类型">
          <DictTag :value="current.type" :map="typeMap" />
        </el-descriptions-item>
        <el-descriptions-item label="标题">{{ current.title }}</el-descriptions-item>
        <el-descriptions-item label="交办部门">{{ current.department || '未交办' }}</el-descriptions-item>
        <el-descriptions-item label="当前状态">
          <DictTag :value="current.status" />
        </el-descriptions-item>
        <el-descriptions-item label="提交时间">{{ current.createTime }}</el-descriptions-item>
        <el-descriptions-item label="诉求内容">
          <div class="detail-text">{{ current.content || '—' }}</div>
        </el-descriptions-item>
        <el-descriptions-item label="办结答复">
          <div class="detail-text">{{ current.reply || '（暂无答复）' }}</div>
        </el-descriptions-item>
      </el-descriptions>
    </el-drawer>
  </PageContainer>
</template>

<script setup>
// 反馈记录(诉求)——接收企业/公众诉求,全流程跟进:交办 → 办理 → 回复办结
import { ref, reactive } from 'vue'
import { Plus, Edit, Delete, Download, View, Promotion, SetUp, ChatLineSquare } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// 选项常量
const typeOptions = ['投诉', '建议', '咨询', '求助']
const departmentOptions = ['综合办', '仲裁科', '公证科', '调解科']
const statusOptions = [
  { label: '待处理', value: 'pending' },
  { label: '已分派', value: 'assigned' },
  { label: '处理中', value: 'processing' },
  { label: '已完成', value: 'completed' }
]
// 类型标签配色(DictTag 自定义映射)
const typeMap = {
  投诉: { label: '投诉', type: 'danger' },
  建议: { label: '建议', type: 'warning' },
  咨询: { label: '咨询', type: 'primary' },
  求助: { label: '求助', type: 'success' }
}

// CRUD:关键词匹配 编号/标题,默认查询条件含类型与状态
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('feedbacks', {
  keywordFields: ['fbNo', 'title'],
  defaultQuery: { keyword: '', type: '', status: '' }
})

// 搜索栏字段
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '编号 / 标题' },
  { prop: 'type', label: '类型', type: 'select', options: [
    { label: '全部', value: '' }, ...typeOptions.map((t) => ({ label: t, value: t }))
  ] },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' }, ...statusOptions
  ] }
]

// ---------- 新增 / 编辑 ----------
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, fbNo: '', type: '咨询', title: '', content: '',
  department: '', status: 'pending', reply: '', createTime: ''
})
const form = reactive(emptyForm())

const rules = {
  type: [{ required: true, message: '请选择诉求类型', trigger: 'change' }],
  title: [{ required: true, message: '请输入诉求标题', trigger: 'blur' }],
  content: [{ required: true, message: '请输入诉求内容', trigger: 'blur' }]
}

function resetForm(data) {
  Object.assign(form, emptyForm(), data || {})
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
    // 新增时生成编号与提交时间
    if (!form.id) {
      form.fbNo = 'FK' + String(Date.now()).slice(-6)
      form.createTime = nowStr()
    }
    await save({ ...form })
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

// ---------- 交办(选部门 → assigned)----------
const assignVisible = ref(false)
const assignRef = ref()
const assignForm = reactive({ id: null, fbNo: '', department: '', row: null })
const assignRules = {
  department: [{ required: true, message: '请选择承办部门', trigger: 'change' }]
}
function openAssign(row) {
  Object.assign(assignForm, { id: row.id, fbNo: row.fbNo, department: row.department || '', row })
  assignVisible.value = true
}
async function handleAssign() {
  await assignRef.value.validate()
  submitting.value = true
  try {
    await update(assignForm.id, { ...assignForm.row, department: assignForm.department, status: 'assigned' })
    assignVisible.value = false
  } finally {
    submitting.value = false
  }
}

// ---------- 办理(assigned → processing)----------
async function startProcess(row) {
  await ElMessageBox.confirm('确认开始办理「' + row.fbNo + '」?状态将变更为处理中。', '开始办理', {
    type: 'info', confirmButtonText: '开始办理', cancelButtonText: '取消'
  })
  await update(row.id, { ...row, status: 'processing' })
}

// ---------- 回复办结(填 reply → completed)----------
const replyVisible = ref(false)
const replyRef = ref()
const replyForm = reactive({ id: null, fbNo: '', department: '', reply: '', row: null })
const replyRules = {
  reply: [{ required: true, message: '请输入办结答复', trigger: 'blur' }]
}
function openReply(row) {
  Object.assign(replyForm, { id: row.id, fbNo: row.fbNo, department: row.department, reply: row.reply || '', row })
  replyVisible.value = true
}
async function handleReply() {
  await replyRef.value.validate()
  submitting.value = true
  try {
    await update(replyForm.id, { ...replyForm.row, reply: replyForm.reply, status: 'completed' })
    replyVisible.value = false
  } finally {
    submitting.value = false
  }
}

// ---------- 详情 ----------
const detailVisible = ref(false)
const current = ref(null)
function openDetail(row) {
  current.value = row
  detailVisible.value = true
}

// ---------- 导出 ----------
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  const statusLabel = (v) => (statusOptions.find((s) => s.value === v) || {}).label || v
  exportToCsv('反馈记录', list.value.map((r) => ({
    编号: r.fbNo, 类型: r.type, 标题: r.title, 交办部门: r.department || '未交办',
    状态: statusLabel(r.status), 答复: r.reply || '', 提交时间: r.createTime
  })))
  ElMessage.success('已导出当前页数据')
}

// 当前时间字符串(yyyy-MM-dd HH:mm:ss)
function nowStr() {
  return new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
}
</script>

<style scoped>
.detail-text {
  white-space: pre-wrap;
  line-height: 1.7;
  color: #4b5563;
}
</style>
