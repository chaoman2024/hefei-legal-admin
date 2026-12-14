<template>
  <PageContainer title="场地管理" subtitle="会议室 / 场地 / 健身课程的台账维护与预约审核">
    <template #actions>
      <!-- 仅场地列表 tab 显示新增入口 -->
      <el-button v-if="activeTab === 'venue'" type="primary" :icon="Plus" @click="openCreate">新增场地</el-button>
    </template>

    <!-- 顶部切换:场地列表 / 预约申请 -->
    <el-tabs v-model="activeTab" class="venue-tabs">
      <el-tab-pane label="场地列表" name="venue" />
      <el-tab-pane name="booking">
        <template #label>
          预约申请
          <el-badge v-if="pendingCount" :value="pendingCount" class="tab-badge" />
        </template>
      </el-tab-pane>
    </el-tabs>

    <!-- ============ 场地列表 ============ -->
    <template v-if="activeTab === 'venue'">
      <SearchForm :fields="venueSearchFields" v-model="vQuery" @search="vSearch" />

      <DataTable
        :data="vList"
        :loading="vLoading"
        :total="vTotal"
        :page="vPage"
        :page-size="vPageSize"
        selectable
        @update:page="vOnPageChange"
        @update:pageSize="vOnPageSizeChange"
        @selection-change="vOnSelectionChange"
        @refresh="vFetchList"
      >
        <template #toolbar>
          <el-button type="danger" plain :icon="Delete" :disabled="!vSelection.length" @click="vBatchRemove">
            批量删除
          </el-button>
          <el-button :icon="Download" plain @click="onExportVenue">导出</el-button>
        </template>
        <el-table-column prop="name" label="名称" min-width="160" show-overflow-tooltip />
        <el-table-column prop="type" label="类型" width="110" align="center">
          <template #default="{ row }">
            <el-tag size="small" :type="typeTagType(row.type)">{{ row.type }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="capacity" label="容纳人数" width="110" align="center" sortable>
          <template #default="{ row }">{{ row.capacity }} 人</template>
        </el-table-column>
        <el-table-column prop="openTime" label="开放时间" width="140" align="center" />
        <el-table-column prop="feePlan" label="收费方案" width="120" align="center">
          <template #default="{ row }">
            <el-tag size="small" :type="row.feePlan === '免费' ? 'success' : 'warning'" effect="plain">{{ row.feePlan }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="usage" label="使用率" width="170" align="center" sortable>
          <template #default="{ row }">
            <el-progress :percentage="row.usage || 0" :color="usageColor(row.usage)" :stroke-width="12" />
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="90" align="center">
          <template #default="{ row }"><DictTag :value="row.status" /></template>
        </el-table-column>
        <el-table-column label="操作" width="220" align="center" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
            <el-button
              link
              :type="row.status === 'active' ? 'info' : 'success'"
              :icon="SwitchButton"
              @click="toggleStatus(row)"
            >
              {{ row.status === 'active' ? '停用' : '启用' }}
            </el-button>
            <el-button link type="danger" :icon="Delete" @click="vRemove(row.id, row.name)">删除</el-button>
          </template>
        </el-table-column>
      </DataTable>
    </template>

    <!-- ============ 预约申请 ============ -->
    <template v-else>
      <SearchForm :fields="bookingSearchFields" v-model="bQuery" @search="bSearch" />

      <DataTable
        :data="bList"
        :loading="bLoading"
        :total="bTotal"
        :page="bPage"
        :page-size="bPageSize"
        selectable
        @update:page="bOnPageChange"
        @update:pageSize="bOnPageSizeChange"
        @selection-change="bOnSelectionChange"
        @refresh="bFetchList"
      >
        <template #toolbar>
          <el-button type="danger" plain :icon="Delete" :disabled="!bSelection.length" @click="bBatchRemove">
            批量删除
          </el-button>
          <el-button :icon="Download" plain @click="onExportBooking">导出</el-button>
        </template>
        <el-table-column prop="venueName" label="场地" min-width="140" show-overflow-tooltip />
        <el-table-column prop="applicant" label="申请人" width="120" align="center" />
        <el-table-column prop="date" label="预约日期" width="130" align="center" />
        <el-table-column prop="timeSlot" label="时间段" width="140" align="center" />
        <el-table-column prop="createTime" label="提交时间" width="170" align="center" />
        <el-table-column prop="status" label="审核状态" width="100" align="center">
          <template #default="{ row }"><DictTag :value="row.status" :map="bookingStatusMap" /></template>
        </el-table-column>
        <el-table-column label="操作" width="200" align="center" fixed="right">
          <template #default="{ row }">
            <template v-if="row.status === 'pending'">
              <el-button link type="success" :icon="Check" @click="approve(row)">通过</el-button>
              <el-button link type="danger" :icon="Close" @click="reject(row)">驳回</el-button>
            </template>
            <el-button link type="primary" :icon="View" @click="viewBooking(row)">详情</el-button>
          </template>
        </el-table-column>
      </DataTable>
    </template>

    <!-- 场地新增 / 编辑抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑场地' : '新增场地'"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" placeholder="如:一号会议室" maxlength="30" show-word-limit />
        </el-form-item>
        <el-form-item label="类型" prop="type">
          <el-select v-model="form.type" placeholder="请选择类型" style="width: 100%">
            <el-option label="会议室" value="会议室" />
            <el-option label="场地" value="场地" />
            <el-option label="健身" value="健身" />
          </el-select>
        </el-form-item>
        <el-form-item label="容纳人数" prop="capacity">
          <el-input-number v-model="form.capacity" :min="1" :max="2000" :step="5" style="width: 100%" />
        </el-form-item>
        <el-form-item label="开放时间" prop="openTime">
          <el-input v-model="form.openTime" placeholder="如:08:00-22:00" />
        </el-form-item>
        <el-form-item label="收费方案" prop="feePlan">
          <el-input v-model="form.feePlan" placeholder="如:免费 / 50元/时" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio value="active">启用</el-radio>
            <el-radio value="inactive">停用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
    </FormDrawer>

    <!-- 预约详情抽屉(只读) -->
    <el-drawer v-model="bookingDrawer" title="预约详情" size="420">
      <el-descriptions v-if="currentBooking" :column="1" border>
        <el-descriptions-item label="场地">{{ currentBooking.venueName }}</el-descriptions-item>
        <el-descriptions-item label="申请人">{{ currentBooking.applicant }}</el-descriptions-item>
        <el-descriptions-item label="预约日期">{{ currentBooking.date }}</el-descriptions-item>
        <el-descriptions-item label="时间段">{{ currentBooking.timeSlot }}</el-descriptions-item>
        <el-descriptions-item label="提交时间">{{ currentBooking.createTime }}</el-descriptions-item>
        <el-descriptions-item label="审核状态">
          <DictTag :value="currentBooking.status" :map="bookingStatusMap" />
        </el-descriptions-item>
      </el-descriptions>
      <div v-if="currentBooking && currentBooking.status === 'pending'" class="drawer-foot">
        <el-button type="success" :icon="Check" @click="approve(currentBooking, true)">审核通过</el-button>
        <el-button type="danger" :icon="Close" @click="reject(currentBooking, true)">驳回</el-button>
      </div>
    </el-drawer>
  </PageContainer>
</template>

<script setup>
// 场地管理:场地列表(CRUD)+ 预约申请(审核)双 tab
import { ref, reactive, computed, watch } from 'vue'
import { Plus, Edit, Delete, Download, View, Check, Close, SwitchButton } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'
import request from '@/api/request'

// 当前激活的 tab:venue=场地列表 / booking=预约申请
const activeTab = ref('venue')

// 预约状态映射(DictTag 内置无 approved,这里补充)
const bookingStatusMap = {
  pending: { label: '待审核', type: 'warning' },
  approved: { label: '已通过', type: 'success' },
  rejected: { label: '已驳回', type: 'danger' }
}

// ===================== 场地列表 CRUD =====================
const {
  list: vList, loading: vLoading, total: vTotal, page: vPage, pageSize: vPageSize,
  query: vQuery, selection: vSelection,
  fetchList: vFetchList, search: vSearch, onPageChange: vOnPageChange, onPageSizeChange: vOnPageSizeChange,
  save, update, remove: vRemove, batchRemove: vBatchRemove, onSelectionChange: vOnSelectionChange
} = useCrud('venues', {
  keywordFields: ['name', 'type', 'feePlan'],
  defaultQuery: { keyword: '', status: '', type: '' }
})

// 场地搜索栏:关键词 + 状态 + 类型
const venueSearchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '名称/类型/收费方案' },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' }, { label: '启用', value: 'active' }, { label: '停用', value: 'inactive' }
  ] },
  { prop: 'type', label: '类型', type: 'select', options: [
    { label: '全部', value: '' }, { label: '会议室', value: '会议室' }, { label: '场地', value: '场地' }, { label: '健身', value: '健身' }
  ] }
]

// 类型标签配色
function typeTagType(type) {
  return { 会议室: 'primary', 场地: 'success', 健身: 'warning' }[type] || 'info'
}
// 使用率进度条配色:越高越偏暖色
function usageColor(usage) {
  const v = usage || 0
  if (v >= 80) return '#f56c6c'
  if (v >= 50) return '#e6a23c'
  return '#67c23a'
}

// 场地表单
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, name: '', type: '会议室', capacity: 10, openTime: '08:00-22:00', feePlan: '免费', status: 'active', usage: 0
})
const form = reactive(emptyForm())

// 表单校验规则
const rules = {
  name: [{ required: true, message: '请输入场地名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择类型', trigger: 'change' }],
  capacity: [{ required: true, type: 'number', message: '请输入容纳人数', trigger: 'blur' }],
  openTime: [
    { required: true, message: '请输入开放时间', trigger: 'blur' },
    { pattern: /^\d{2}:\d{2}-\d{2}:\d{2}$/, message: '格式如 08:00-22:00', trigger: 'blur' }
  ],
  feePlan: [{ required: true, message: '请输入收费方案', trigger: 'blur' }]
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
    await save({ ...form })
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

// 行内启停
async function toggleStatus(row) {
  const next = row.status === 'active' ? 'inactive' : 'active'
  await update(row.id, { ...row, status: next })
}

// 场地导出
function onExportVenue() {
  if (!vList.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('场地列表', vList.value.map((r) => ({
    名称: r.name, 类型: r.type, 容纳人数: r.capacity, 开放时间: r.openTime,
    收费方案: r.feePlan, 使用率: (r.usage || 0) + '%', 状态: r.status === 'active' ? '启用' : '停用'
  })))
  ElMessage.success('已导出当前页数据')
}

// ===================== 预约申请 =====================
const {
  list: bList, loading: bLoading, total: bTotal, page: bPage, pageSize: bPageSize,
  query: bQuery, selection: bSelection,
  fetchList: bFetchList, search: bSearch, onPageChange: bOnPageChange, onPageSizeChange: bOnPageSizeChange,
  update: bUpdate, batchRemove: bBatchRemove, onSelectionChange: bOnSelectionChange
} = useCrud('venueBookings', {
  keywordFields: ['venueName', 'applicant'],
  defaultQuery: { keyword: '', status: '' },
  immediate: false // 预约列表在切到该 tab 时才加载
})

// 预约搜索栏:关键词 + 审核状态
const bookingSearchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '场地/申请人' },
  { prop: 'status', label: '审核状态', type: 'select', options: [
    { label: '全部', value: '' }, { label: '待审核', value: 'pending' }, { label: '已通过', value: 'approved' }, { label: '已驳回', value: 'rejected' }
  ] }
]

// 待审核数量(用于 tab 角标)
const pendingCount = ref(0)
async function loadPendingCount() {
  try {
    const data = await request.get('/venueBookings', { params: { page: 1, pageSize: 1, status: 'pending' } })
    pendingCount.value = data.total || 0
  } catch (e) {
    pendingCount.value = 0
  }
}
loadPendingCount()

// 切到预约 tab 时首次加载数据
const bookingLoaded = ref(false)
watch(activeTab, (tab) => {
  if (tab === 'booking' && !bookingLoaded.value) {
    bookingLoaded.value = true
    bFetchList()
  }
})

// 预约详情抽屉
const bookingDrawer = ref(false)
const currentBooking = ref(null)
function viewBooking(row) {
  currentBooking.value = row
  bookingDrawer.value = true
}

// 审核通过 / 驳回;fromDrawer 表示从详情抽屉触发,完成后关闭抽屉
async function approve(row, fromDrawer = false) {
  await ElMessageBox.confirm('确认通过「' + row.applicant + '」对「' + row.venueName + '」的预约申请?', '审核通过', { type: 'success' })
  await bUpdate(row.id, { ...row, status: 'approved' })
  if (fromDrawer) bookingDrawer.value = false
  loadPendingCount()
}
async function reject(row, fromDrawer = false) {
  await ElMessageBox.confirm('确认驳回「' + row.applicant + '」对「' + row.venueName + '」的预约申请?', '驳回申请', { type: 'warning' })
  await bUpdate(row.id, { ...row, status: 'rejected' })
  if (fromDrawer) bookingDrawer.value = false
  loadPendingCount()
}

// 预约导出
function onExportBooking() {
  if (!bList.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('预约申请', bList.value.map((r) => ({
    场地: r.venueName, 申请人: r.applicant, 预约日期: r.date, 时间段: r.timeSlot,
    提交时间: r.createTime, 审核状态: bookingStatusMap[r.status]?.label || r.status
  })))
  ElMessage.success('已导出当前页数据')
}
</script>

<style scoped>
.venue-tabs {
  margin-bottom: 4px;
}
.tab-badge {
  margin-left: 2px;
  transform: translateY(-2px);
}
.drawer-foot {
  margin-top: 24px;
  display: flex;
  gap: 12px;
}
</style>
