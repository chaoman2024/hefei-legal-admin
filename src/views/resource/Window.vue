<template>
  <PageContainer title="服务窗口" subtitle="维护移动端窗口总览展示的窗口信息与服务状态">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增窗口</el-button>
    </template>

    <!-- 搜索筛选:关键词(名称/负责人) + 状态 -->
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

      <el-table-column prop="code" label="编号" width="100" align="center" />
      <el-table-column prop="name" label="名称" min-width="160" show-overflow-tooltip />
      <el-table-column prop="service" label="服务内容" min-width="200" show-overflow-tooltip />
      <el-table-column prop="manager" label="负责人" width="100" align="center" />
      <el-table-column prop="phone" label="电话" width="150" align="center" />
      <el-table-column prop="status" label="状态" width="140" align="center">
        <template #default="{ row }">
          <!-- el-switch 切换 open/paused,旁边用 DictTag 渲染文案 -->
          <el-switch
            :model-value="row.status"
            active-value="open"
            inactive-value="paused"
            @change="(val) => toggleStatus(row, val)"
          />
          <DictTag :value="row.status" :map="statusMap" style="margin-left: 8px" />
        </template>
      </el-table-column>
      <el-table-column prop="sort" label="排序" width="80" align="center" sortable />
      <el-table-column label="操作" width="160" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.name)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增/编辑抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑窗口' : '新增窗口'"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="编号" prop="code">
              <el-input v-model="form.code" placeholder="如 W001" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="排序" prop="sort">
              <el-input-number v-model="form.sort" :min="0" :max="9999" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入窗口名称" maxlength="40" show-word-limit />
        </el-form-item>
        <el-form-item label="服务内容" prop="service">
          <el-input v-model="form.service" type="textarea" :rows="3" placeholder="请输入服务内容" maxlength="120" show-word-limit />
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="负责人" prop="manager">
              <el-input v-model="form.manager" placeholder="请输入负责人" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="电话" prop="phone">
              <el-input v-model="form.phone" placeholder="请输入联系电话" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio-button value="open">开放</el-radio-button>
            <el-radio-button value="paused">暂停</el-radio-button>
          </el-radio-group>
        </el-form-item>
      </el-form>
    </FormDrawer>
  </PageContainer>
</template>

<script setup>
// 服务窗口管理页 —— 维护移动端窗口总览的窗口信息与服务状态
import { ref, reactive } from 'vue'
import { Plus, Edit, Delete, Download } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// CRUD 组合式逻辑,资源名 windows -> GET /api/windows
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('windows', {
  keywordFields: ['name', 'manager'],
  defaultQuery: { keyword: '', status: '' }
})

// 状态字典映射:open=开放 paused=暂停
const statusMap = {
  open: { label: '开放', type: 'success' },
  paused: { label: '暂停', type: 'warning' }
}

// 搜索字段:关键词(名称/负责人) + 状态
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '名称/负责人' },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '开放', value: 'open' },
    { label: '暂停', value: 'paused' }
  ] }
]

// 表单状态
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, code: '', name: '', service: '', manager: '', phone: '', status: 'open', sort: 0
})
const form = reactive(emptyForm())

// 表单校验规则
const rules = {
  code: [{ required: true, message: '请输入窗口编号', trigger: 'blur' }],
  name: [{ required: true, message: '请输入窗口名称', trigger: 'blur' }],
  service: [{ required: true, message: '请输入服务内容', trigger: 'blur' }],
  manager: [{ required: true, message: '请输入负责人', trigger: 'blur' }],
  phone: [
    { required: true, message: '请输入联系电话', trigger: 'blur' },
    { pattern: /^[\d\-+() ]{6,20}$/, message: '电话格式不正确', trigger: 'blur' }
  ]
}

// 重置并回填表单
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

// 提交新增/编辑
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

// 行内切换服务状态 open/paused
async function toggleStatus(row, val) {
  await update(row.id, { ...row, status: val })
}

// 导出当前页 CSV
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('服务窗口', list.value.map((r) => ({
    编号: r.code, 名称: r.name, 服务内容: r.service,
    负责人: r.manager, 电话: r.phone,
    状态: statusMap[r.status]?.label || r.status, 排序: r.sort
  })))
  ElMessage.success('已导出当前页数据')
}
</script>
