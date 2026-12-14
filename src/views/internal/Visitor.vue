<template>
  <PageContainer title="访客预约" subtitle="审核访客预约,开通门禁/梯控等通行权限">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增预约</el-button>
    </template>

    <!-- 搜索筛选:关键词(单位/被访人) + 状态 + 到访日期范围 -->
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

      <el-table-column prop="name" label="访客姓名" min-width="120" show-overflow-tooltip>
        <template #default="{ row }">
          {{ formatName(row.name) }}
        </template>
      </el-table-column>
      <el-table-column prop="company" label="单位" width="120" align="center" />
      <el-table-column prop="phone" label="电话" width="150" align="center" />
      <el-table-column prop="visitTime" label="到访时间" width="160" align="center" sortable />
      <el-table-column prop="accessType" label="通行类型" width="120" align="center">
        <template #default="{ row }">
          <el-tag size="small" effect="plain" type="warning">{{ row.accessType }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="host" label="被访人" width="100" align="center" />
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" :map="statusMap" /></template>
      </el-table-column>
      <el-table-column label="操作" width="290" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="View" @click="openView(row)">查看</el-button>
          <el-button
            link type="success" :icon="Check"
            :disabled="row.status === 'approved'"
            @click="approve(row)"
          >通过</el-button>
          <el-button
            link type="warning" :icon="Close"
            :disabled="row.status === 'rejected'"
            @click="reject(row)"
          >驳回</el-button>
          <el-button link :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, formatName(row.name))">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增/编辑抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑访客预约' : '新增访客预约'"
      :size="520"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="访客姓名" prop="nameInput">
          <el-input v-model="nameInput" placeholder="多人用逗号分隔,如 张三,李四" />
        </el-form-item>
        <el-form-item label="单位" prop="company">
          <el-input v-model="form.company" placeholder="请输入访客单位" />
        </el-form-item>
        <el-form-item label="联系电话" prop="phone">
          <el-input v-model="form.phone" placeholder="请输入手机号" maxlength="11" />
        </el-form-item>
        <el-form-item label="到访时间" prop="visitTime">
          <el-date-picker
            v-model="form.visitTime"
            type="datetime"
            placeholder="选择到访时间"
            format="YYYY-MM-DD HH:mm"
            value-format="YYYY-MM-DD HH:mm"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="通行类型" prop="accessType">
          <el-select v-model="form.accessType" placeholder="请选择通行类型" style="width: 100%">
            <el-option v-for="opt in accessOptions" :key="opt" :label="opt" :value="opt" />
          </el-select>
        </el-form-item>
        <el-form-item label="被访人" prop="host">
          <el-input v-model="form.host" placeholder="请输入被访人姓名" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-select v-model="form.status" placeholder="请选择状态" style="width: 100%">
            <el-option v-for="opt in statusOptions" :key="opt.value" :label="opt.label" :value="opt.value" />
          </el-select>
        </el-form-item>
      </el-form>
    </FormDrawer>

    <!-- 查看详情抽屉:只读展示 -->
    <el-drawer v-model="viewVisible" title="访客预约详情" size="460px">
      <el-descriptions :column="1" border>
        <el-descriptions-item label="访客姓名">{{ formatName(current.name) }}</el-descriptions-item>
        <el-descriptions-item label="单位">{{ current.company }}</el-descriptions-item>
        <el-descriptions-item label="联系电话">{{ current.phone }}</el-descriptions-item>
        <el-descriptions-item label="到访时间">{{ current.visitTime }}</el-descriptions-item>
        <el-descriptions-item label="通行类型">
          <el-tag size="small" effect="plain" type="warning">{{ current.accessType }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="被访人">{{ current.host }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <DictTag :value="current.status" :map="statusMap" />
        </el-descriptions-item>
        <el-descriptions-item label="申请时间">{{ current.createTime }}</el-descriptions-item>
      </el-descriptions>
    </el-drawer>
  </PageContainer>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { Plus, Edit, Delete, Download, View, Check, Close } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// CRUD:资源名 visitors -> GET /api/visitors
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('visitors', {
  // 关键词模糊匹配:单位 / 被访人
  keywordFields: ['company', 'host'],
  defaultQuery: { keyword: '', status: '', visitTime: [] }
})

// 状态字典映射(供 DictTag 渲染与导出文案复用)
const statusMap = {
  pending: { label: '待审核', type: 'warning' },
  approved: { label: '已通过', type: 'success' },
  rejected: { label: '已驳回', type: 'danger' }
}
// 状态下拉选项(表单/搜索复用)
const statusOptions = [
  { label: '待审核', value: 'pending' },
  { label: '已通过', value: 'approved' },
  { label: '已驳回', value: 'rejected' }
]
// 通行类型选项
const accessOptions = ['门禁', '梯控', '门禁+梯控']

// 搜索栏字段:关键词 + 状态 + 到访日期范围
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '单位/被访人' },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' }, ...statusOptions
  ] },
  { prop: 'visitTime', label: '到访日期', type: 'daterange' }
]

// name 字段是数组,统一渲染为顿号分隔的文本
function formatName(name) {
  return Array.isArray(name) ? name.join('、') : (name || '')
}

// ===== 新增/编辑抽屉 =====
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, name: [], company: '', phone: '',
  visitTime: '', accessType: '门禁', host: '', status: 'pending'
})
const form = reactive(emptyForm())

// 访客姓名输入框:在「字符串」与「数组」间双向转换
const nameInput = computed({
  get: () => (Array.isArray(form.name) ? form.name.join(',') : (form.name || '')),
  set: (v) => { form.name = v ? v.split(/[,，\s]+/).filter(Boolean) : [] }
})

// 表单校验规则
const rules = {
  nameInput: [{ required: true, message: '请输入访客姓名', trigger: 'blur' }],
  company: [{ required: true, message: '请输入访客单位', trigger: 'blur' }],
  phone: [
    { required: true, message: '请输入联系电话', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确', trigger: 'blur' }
  ],
  visitTime: [{ required: true, message: '请选择到访时间', trigger: 'change' }],
  accessType: [{ required: true, message: '请选择通行类型', trigger: 'change' }],
  host: [{ required: true, message: '请输入被访人', trigger: 'blur' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
}

function openCreate() {
  Object.assign(form, emptyForm())
  drawerVisible.value = true
}
function openEdit(row) {
  // 复制一份,数组字段做浅拷贝避免污染列表数据
  Object.assign(form, emptyForm(), row, { name: Array.isArray(row.name) ? [...row.name] : [row.name] })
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

// ===== 行内操作:通过(开通门禁/梯控权限) =====
async function approve(row) {
  await ElMessageBox.confirm(
    '确认通过「' + formatName(row.name) + '」的预约,并开通「' + row.accessType + '」通行权限?',
    '审核通过', { type: 'success', confirmButtonText: '通过并开通', cancelButtonText: '取消' }
  ).then(async () => {
    await update(row.id, { ...row, status: 'approved' })
    ElMessage.success('已通过,' + row.accessType + '权限已开通')
  }).catch(() => {})
}

// 行内操作:驳回
async function reject(row) {
  await ElMessageBox.confirm(
    '确认驳回「' + formatName(row.name) + '」的访客预约?',
    '审核驳回', { type: 'warning', confirmButtonText: '驳回', cancelButtonText: '取消' }
  ).then(async () => {
    await update(row.id, { ...row, status: 'rejected' })
  }).catch(() => {})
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
  exportToCsv('访客预约', list.value.map((r) => ({
    访客姓名: formatName(r.name), 单位: r.company, 电话: r.phone,
    到访时间: r.visitTime, 通行类型: r.accessType, 被访人: r.host,
    状态: statusMap[r.status]?.label || r.status, 申请时间: r.createTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>
