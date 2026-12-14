<template>
  <PageContainer title="停车管理" subtitle="审核电子停车券,维护车位与营收统计">
    <template #actions>
      <!-- 仅车位管理 tab 显示新增入口 -->
      <el-button v-if="activeTab === 'spaces'" type="primary" :icon="Plus" @click="openCreateSpace">新增车位</el-button>
    </template>

    <!-- 营收统计 -->
    <div class="parking-stats legal-card">
      <div class="stat-item">
        <span class="stat-label">停车券总金额</span>
        <span class="stat-value">{{ formatMoney(revenue) }}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">停车券总数</span>
        <span class="stat-value">{{ couponCount }} 张</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">待审核</span>
        <span class="stat-value warn">{{ pendingCount }} 张</span>
      </div>
    </div>

    <el-tabs v-model="activeTab" class="parking-tabs">
      <!-- ===== 停车券审核 ===== -->
      <el-tab-pane label="停车券审核" name="coupons">
        <SearchForm :fields="couponFields" v-model="query" @search="search" />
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
            <el-button type="danger" plain :icon="Delete" :disabled="!selection.length" @click="batchRemove">批量删除</el-button>
            <el-button :icon="Download" plain @click="onExportCoupons">导出</el-button>
          </template>

          <el-table-column prop="plate" label="车牌" width="130" align="center">
            <template #default="{ row }"><span class="plate">{{ row.plate }}</span></template>
          </el-table-column>
          <el-table-column prop="user" label="用户" width="120" align="center" />
          <el-table-column prop="type" label="类型" width="120" align="center">
            <template #default="{ row }"><el-tag size="small" type="primary">{{ row.type }}</el-tag></template>
          </el-table-column>
          <el-table-column prop="amount" label="金额" width="110" align="center" sortable>
            <template #default="{ row }">{{ formatMoney(row.amount) }}</template>
          </el-table-column>
          <el-table-column prop="status" label="状态" width="100" align="center">
            <template #default="{ row }"><DictTag :value="row.status" :map="couponStatusMap" /></template>
          </el-table-column>
          <el-table-column prop="applyTime" label="申请时间" width="160" align="center" />
          <el-table-column label="操作" width="220" align="center" fixed="right">
            <template #default="{ row }">
              <el-button link type="success" :icon="Check" :disabled="row.status !== 'pending'" @click="approve(row)">通过</el-button>
              <el-button link type="warning" :icon="Close" :disabled="row.status !== 'pending'" @click="reject(row)">驳回</el-button>
              <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.plate)">删除</el-button>
            </template>
          </el-table-column>
        </DataTable>
      </el-tab-pane>

      <!-- ===== 车位管理 ===== -->
      <el-tab-pane label="车位管理" name="spaces">
        <SearchForm :fields="spaceFields" v-model="spaceQuery" @search="searchSpace" />
        <DataTable
          :data="spaceList"
          :loading="spaceLoading"
          :total="spaceTotal"
          :page="spacePage"
          :page-size="spacePageSize"
          selectable
          @update:page="onSpacePageChange"
          @update:pageSize="onSpacePageSizeChange"
          @selection-change="onSpaceSelectionChange"
          @refresh="fetchSpaceList"
        >
          <template #toolbar>
            <el-button type="danger" plain :icon="Delete" :disabled="!spaceSelection.length" @click="batchRemoveSpace">批量删除</el-button>
            <el-button :icon="Download" plain @click="onExportSpaces">导出</el-button>
          </template>

          <el-table-column prop="code" label="车位编号" width="130" align="center" />
          <el-table-column prop="area" label="区域" width="120" align="center">
            <template #default="{ row }"><el-tag size="small">{{ row.area }}</el-tag></template>
          </el-table-column>
          <el-table-column prop="type" label="类型" width="120" align="center">
            <template #default="{ row }"><el-tag size="small" type="primary">{{ row.type }}</el-tag></template>
          </el-table-column>
          <el-table-column prop="status" label="状态" width="110" align="center">
            <template #default="{ row }"><DictTag :value="row.status" :map="spaceStatusMap" /></template>
          </el-table-column>
          <el-table-column prop="owner" label="归属企业" min-width="140" align="center">
            <template #default="{ row }">{{ row.owner || '—' }}</template>
          </el-table-column>
          <el-table-column label="操作" width="160" align="center" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" :icon="Edit" @click="openEditSpace(row)">编辑</el-button>
              <el-button link type="danger" :icon="Delete" @click="removeSpace(row.id, row.code)">删除</el-button>
            </template>
          </el-table-column>
        </DataTable>
      </el-tab-pane>
    </el-tabs>

    <!-- 车位新增/编辑抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="spaceForm.id ? '编辑车位' : '新增车位'"
      :submitting="submitting"
      @submit="handleSubmitSpace"
    >
      <el-form ref="formRef" :model="spaceForm" :rules="spaceRules" label-width="88px">
        <el-form-item label="车位编号" prop="code">
          <el-input v-model="spaceForm.code" placeholder="如 P001" />
        </el-form-item>
        <el-form-item label="区域" prop="area">
          <el-select v-model="spaceForm.area" placeholder="选择区域" style="width: 100%">
            <el-option v-for="a in areaOptions" :key="a" :label="a" :value="a" />
          </el-select>
        </el-form-item>
        <el-form-item label="类型" prop="type">
          <el-select v-model="spaceForm.type" placeholder="选择类型" style="width: 100%">
            <el-option v-for="t in spaceTypeOptions" :key="t" :label="t" :value="t" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="spaceForm.status">
            <el-radio value="空闲">空闲</el-radio>
            <el-radio value="占用">占用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="归属企业">
          <el-input v-model="spaceForm.owner" placeholder="占用时填写归属企业(选填)" />
        </el-form-item>
      </el-form>
    </FormDrawer>
  </PageContainer>
</template>
<script setup>
// 停车管理:停车券审核(主 resource parkingCoupons)+ 车位管理(parkingSpaces)
import { ref, reactive, computed, watch } from 'vue'
import { Plus, Edit, Delete, Download, Check, Close } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'
import { formatMoney } from '@/utils/format'

// 当前 tab
const activeTab = ref('coupons')

// 状态字典映射(seed 状态:pending/approved/used;车位:空闲/占用)
const couponStatusMap = {
  pending: { label: '待审核', type: 'warning' },
  approved: { label: '已通过', type: 'success' },
  completed: { label: '已通过', type: 'success' },
  rejected: { label: '已驳回', type: 'danger' },
  used: { label: '已使用', type: 'info' }
}
const spaceStatusMap = {
  空闲: { label: '空闲', type: 'success' },
  占用: { label: '占用', type: 'warning' }
}

// ===== 停车券审核(主 resource)=====
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  update, remove, batchRemove, onSelectionChange
} = useCrud('parkingCoupons', {
  keywordFields: ['plate', 'user'],
  defaultQuery: { keyword: '', status: '' }
})

const couponFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '车牌/用户' },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '待审核', value: 'pending' },
    { label: '已通过', value: 'approved' },
    { label: '已驳回', value: 'rejected' },
    { label: '已使用', value: 'used' }
  ] }
]

// 营收统计(基于当前列表)
const revenue = computed(() => list.value.reduce((s, r) => s + (Number(r.amount) || 0), 0))
const couponCount = computed(() => total.value)
const pendingCount = computed(() => list.value.filter((r) => r.status === 'pending').length)

// 通过/驳回(行内状态切换)
async function approve(row) {
  await update(row.id, { ...row, status: 'approved' })
}
async function reject(row) {
  await ElMessageBox.confirm('确认驳回「' + row.plate + '」的停车券申请?', '驳回确认', {
    type: 'warning', confirmButtonText: '驳回', cancelButtonText: '取消'
  })
  await update(row.id, { ...row, status: 'rejected' })
}

function onExportCoupons() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('停车券审核', list.value.map((r) => ({
    车牌: r.plate, 用户: r.user, 类型: r.type, 金额: r.amount,
    状态: couponStatusMap[r.status]?.label || r.status, 申请时间: r.applyTime
  })))
  ElMessage.success('已导出当前页数据')
}

// ===== 车位管理(parkingSpaces)=====
const {
  list: spaceList, loading: spaceLoading, total: spaceTotal,
  page: spacePage, pageSize: spacePageSize, query: spaceQuery, selection: spaceSelection,
  fetchList: fetchSpaceList, search: searchSpace,
  onPageChange: onSpacePageChange, onPageSizeChange: onSpacePageSizeChange,
  save: saveSpace, remove: removeSpace, batchRemove: batchRemoveSpace,
  onSelectionChange: onSpaceSelectionChange
} = useCrud('parkingSpaces', {
  keywordFields: ['code', 'owner'],
  defaultQuery: { keyword: '', area: '', status: '' },
  immediate: false
})

const areaOptions = ['A区', 'B区', 'C区']
const spaceTypeOptions = ['固定', '临时', '充电']

const spaceFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '编号/归属企业' },
  { prop: 'area', label: '区域', type: 'select', options: [
    { label: '全部', value: '' }, ...areaOptions.map((a) => ({ label: a, value: a }))
  ] },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' }, { label: '空闲', value: '空闲' }, { label: '占用', value: '占用' }
  ] }
]

// 切到车位管理 tab 时懒加载一次
watch(activeTab, (tab) => {
  if (tab === 'spaces' && !spaceList.value.length) fetchSpaceList()
})

// 车位表单
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptySpace = () => ({ id: null, code: '', area: 'A区', type: '固定', status: '空闲', owner: '' })
const spaceForm = reactive(emptySpace())

const spaceRules = {
  code: [{ required: true, message: '请输入车位编号', trigger: 'blur' }],
  area: [{ required: true, message: '请选择区域', trigger: 'change' }],
  type: [{ required: true, message: '请选择类型', trigger: 'change' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
}

function resetSpace(data) {
  Object.assign(spaceForm, emptySpace(), data || {})
}
function openCreateSpace() {
  resetSpace()
  drawerVisible.value = true
}
function openEditSpace(row) {
  resetSpace(row)
  drawerVisible.value = true
}

async function handleSubmitSpace() {
  await formRef.value.validate()
  submitting.value = true
  try {
    await saveSpace({ ...spaceForm })
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

function onExportSpaces() {
  if (!spaceList.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('车位管理', spaceList.value.map((r) => ({
    车位编号: r.code, 区域: r.area, 类型: r.type, 状态: r.status, 归属企业: r.owner || ''
  })))
  ElMessage.success('已导出当前页数据')
}
</script>

<style scoped>
.parking-stats {
  display: flex;
  gap: 48px;
  align-items: center;
  margin-bottom: 16px;
  padding: 18px 24px;
}
.stat-item { display: flex; flex-direction: column; gap: 6px; }
.stat-label { font-size: 13px; color: #6b7280; }
.stat-value { font-size: 22px; font-weight: 600; color: var(--legal-primary); }
.stat-value.warn { color: var(--legal-gold); }
.parking-tabs :deep(.el-tabs__item) { font-size: 15px; }
.plate {
  font-weight: 600;
  letter-spacing: 1px;
  color: var(--legal-primary);
}
</style>

