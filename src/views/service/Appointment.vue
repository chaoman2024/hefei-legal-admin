<template>
  <PageContainer title="预约记录" subtitle="查看与处理用户预约,支持确认/改期/取消并导出记录">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增预约</el-button>
    </template>

    <!-- 顶部统计:预约总量(全部)+ 待确认/已完成/成功率(基于当前页) -->
    <div class="stat-cards">
      <div class="stat-card">
        <div class="stat-label">预约总量</div>
        <div class="stat-value">{{ total }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">待确认(本页)</div>
        <div class="stat-value" style="color: var(--legal-gold)">{{ stats.pending }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">已完成(本页)</div>
        <div class="stat-value" style="color: #16a34a">{{ stats.completed }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">成功率(本页)</div>
        <div class="stat-value" style="color: var(--legal-primary)">{{ stats.rate }}</div>
      </div>
    </div>

    <!-- 搜索筛选:关键词(预约号/申请人) + 状态 + 创建日期范围 -->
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

      <el-table-column prop="appNo" label="预约号" width="140" align="center" />
      <el-table-column prop="service" label="服务事项" width="130" align="center">
        <template #default="{ row }"><el-tag size="small" effect="plain">{{ row.service }}</el-tag></template>
      </el-table-column>
      <el-table-column prop="applicant" label="申请人" min-width="120" show-overflow-tooltip />
      <el-table-column prop="phone" label="电话" width="150" align="center" />
      <el-table-column prop="appointTime" label="预约时间" width="150" align="center" sortable />
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" :map="statusMap" /></template>
      </el-table-column>
      <el-table-column prop="remark" label="备注" min-width="160" show-overflow-tooltip>
        <template #default="{ row }">
          <span v-if="row.remark">{{ row.remark }}</span>
          <span v-else style="color: #b0b3bb">—</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="320" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="View" @click="openView(row)">查看</el-button>
          <el-button
            link type="success" :icon="Check"
            :disabled="row.status === 'completed'"
            @click="confirmAppoint(row)"
          >通过</el-button>
          <el-button link type="warning" :icon="Clock" @click="openReschedule(row)">改期</el-button>
          <el-button link type="info" :icon="Close"
            :disabled="row.status === 'rejected' || row.status === 'completed'"
            @click="cancelAppoint(row)"
          >取消</el-button>
          <el-button link :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.appNo)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增/编辑预约抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑预约' : '新增预约'"
      :size="520"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="预约号" prop="appNo">
          <el-input v-model="form.appNo" placeholder="如 YY001" :disabled="!!form.id" />
        </el-form-item>
        <el-form-item label="服务事项" prop="service">
          <el-select v-model="form.service" placeholder="请选择服务事项" style="width: 100%">
            <el-option v-for="s in serviceOptions" :key="s" :label="s" :value="s" />
          </el-select>
        </el-form-item>
        <el-form-item label="申请人" prop="applicant">
          <el-input v-model="form.applicant" placeholder="请输入申请人姓名" />
        </el-form-item>
        <el-form-item label="联系电话" prop="phone">
          <el-input v-model="form.phone" placeholder="请输入手机号" maxlength="11" />
        </el-form-item>
        <el-form-item label="预约时间" prop="appointTime">
          <el-date-picker
            v-model="form.appointTime"
            type="datetime"
            placeholder="选择预约时间"
            format="YYYY-MM-DD HH:mm"
            value-format="YYYY-MM-DD HH:mm"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-select v-model="form.status" placeholder="请选择状态" style="width: 100%">
            <el-option v-for="opt in statusOptions" :key="opt.value" :label="opt.label" :value="opt.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" :rows="3" placeholder="可填写备注信息" maxlength="200" show-word-limit />
        </el-form-item>
      </el-form>
    </FormDrawer>

    <!-- 改期弹窗:选择新的预约时间 -->
    <el-dialog v-model="rescheduleVisible" title="预约改期" width="420px">
      <el-form label-width="88px">
        <el-form-item label="预约号">
          <el-input :model-value="rescheduleRow.appNo" disabled />
        </el-form-item>
        <el-form-item label="原时间">
          <el-input :model-value="rescheduleRow.appointTime" disabled />
        </el-form-item>
        <el-form-item label="新时间" required>
          <el-date-picker
            v-model="newAppointTime"
            type="datetime"
            placeholder="选择新的预约时间"
            format="YYYY-MM-DD HH:mm"
            value-format="YYYY-MM-DD HH:mm"
            style="width: 100%"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="rescheduleVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="confirmReschedule">确认改期</el-button>
      </template>
    </el-dialog>

    <!-- 查看详情抽屉:只读展示 -->
    <el-drawer v-model="viewVisible" title="预约详情" size="480px">
      <el-descriptions :column="1" border>
        <el-descriptions-item label="预约号">{{ current.appNo }}</el-descriptions-item>
        <el-descriptions-item label="服务事项">{{ current.service }}</el-descriptions-item>
        <el-descriptions-item label="申请人">{{ current.applicant }}</el-descriptions-item>
        <el-descriptions-item label="联系电话">{{ current.phone }}</el-descriptions-item>
        <el-descriptions-item label="预约时间">{{ current.appointTime }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <DictTag :value="current.status" :map="statusMap" />
        </el-descriptions-item>
        <el-descriptions-item label="备注">{{ current.remark || '无' }}</el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ current.createTime }}</el-descriptions-item>
      </el-descriptions>
    </el-drawer>
  </PageContainer>
</template>
<script setup>
import { ref, reactive, computed } from 'vue'
// 图标:具名 import 自 @element-plus/icons-vue
import { Plus, Edit, Delete, Download, View, Check, Close, Clock } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// CRUD:资源名 appointments -> GET /api/appointments
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('appointments', {
  // 关键词模糊匹配:预约号 / 申请人
  keywordFields: ['appNo', 'applicant'],
  defaultQuery: { keyword: '', status: '', createTime: [] }
})

// 状态字典映射(供 DictTag 渲染与导出文案复用)
const statusMap = {
  pending: { label: '待确认', type: 'warning' },
  completed: { label: '已完成', type: 'success' },
  rejected: { label: '已取消', type: 'info' },
  changed: { label: '已改期', type: 'primary' }
}
// 下拉选项(表单/搜索复用)
const statusOptions = [
  { label: '待确认', value: 'pending' },
  { label: '已完成', value: 'completed' },
  { label: '已取消', value: 'rejected' },
  { label: '已改期', value: 'changed' }
]
const serviceOptions = ['仲裁咨询', '公证办理', '法律咨询', '调解申请']

// 搜索栏字段:关键词 + 状态 + 创建日期范围
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '预约号/申请人' },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' }, ...statusOptions
  ] },
  { prop: 'createTime', label: '创建日期', type: 'daterange' }
]

// 顶部统计:基于当前页数据计算待确认/已完成数量与成功率
const stats = computed(() => {
  const rows = list.value
  const pending = rows.filter((r) => r.status === 'pending').length
  const completed = rows.filter((r) => r.status === 'completed').length
  const rate = rows.length ? Math.round((completed / rows.length) * 100) + '%' : '0%'
  return { pending, completed, rate }
})
// ===== 新增/编辑抽屉 =====
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, appNo: '', service: '法律咨询', applicant: '',
  phone: '', appointTime: '', status: 'pending', remark: ''
})
const form = reactive(emptyForm())

// 表单校验规则
const rules = {
  appNo: [{ required: true, message: '请输入预约号', trigger: 'blur' }],
  service: [{ required: true, message: '请选择服务事项', trigger: 'change' }],
  applicant: [{ required: true, message: '请输入申请人', trigger: 'blur' }],
  phone: [
    { required: true, message: '请输入联系电话', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确', trigger: 'blur' }
  ],
  appointTime: [{ required: true, message: '请选择预约时间', trigger: 'change' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
}

function openCreate() {
  Object.assign(form, emptyForm())
  drawerVisible.value = true
}
function openEdit(row) {
  Object.assign(form, emptyForm(), row)
  drawerVisible.value = true
}

// 提交新增/编辑(save 自动判断有无 id)
async function handleSubmit() {
  await formRef.value.validate()
  submitting.value = true
  try {
    await save({ ...form })
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

// ===== 行内操作:通过(确认) =====
async function confirmAppoint(row) {
  await update(row.id, { ...row, status: 'completed', remark: row.remark || '已确认预约' })
}

// 行内操作:取消
async function cancelAppoint(row) {
  await update(row.id, { ...row, status: 'rejected', remark: row.remark || '用户已取消' })
}

// ===== 改期弹窗 =====
const rescheduleVisible = ref(false)
const rescheduleRow = reactive(emptyForm())
const newAppointTime = ref('')
function openReschedule(row) {
  Object.assign(rescheduleRow, emptyForm(), row)
  newAppointTime.value = row.appointTime || ''
  rescheduleVisible.value = true
}
async function confirmReschedule() {
  if (!newAppointTime.value) {
    ElMessage.warning('请选择新的预约时间')
    return
  }
  submitting.value = true
  try {
    await update(rescheduleRow.id, {
      ...rescheduleRow, appointTime: newAppointTime.value, status: 'changed'
    })
    rescheduleVisible.value = false
  } finally {
    submitting.value = false
  }
}

// ===== 查看详情 =====
const viewVisible = ref(false)
const current = reactive(emptyForm())
function openView(row) {
  Object.assign(current, emptyForm(), row)
  viewVisible.value = true
}

// ===== CSV 导出当前页 =====
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('预约记录', list.value.map((r) => ({
    预约号: r.appNo, 服务事项: r.service, 申请人: r.applicant, 电话: r.phone,
    预约时间: r.appointTime, 状态: statusMap[r.status]?.label || r.status,
    备注: r.remark || '', 创建时间: r.createTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>

<style scoped>
.stat-cards {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}
.stat-card {
  flex: 1;
  min-width: 160px;
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 16px 20px;
}
.stat-label {
  font-size: 13px;
  color: #6b7280;
  margin-bottom: 8px;
}
.stat-value {
  font-size: 26px;
  font-weight: 600;
  color: #1f2329;
  line-height: 1.2;
}
</style>
