<template>
  <PageContainer title="专业人才库" subtitle="维护律师/仲裁员/公证员/调解员/专家库信息">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增人才</el-button>
    </template>

    <!-- 搜索筛选:关键词(姓名) + 类别 + 状态 -->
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

      <el-table-column prop="name" label="姓名" min-width="140" show-overflow-tooltip>
        <template #default="{ row }">
          <el-tag v-if="row.top" size="small" type="warning" effect="dark" style="margin-right: 6px">顶</el-tag>
          <span>{{ row.name }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="categoryName" label="类别" width="110" align="center">
        <template #default="{ row }">
          <DictTag :value="row.category" :map="categoryMap" />
        </template>
      </el-table-column>
      <el-table-column prop="field" label="专业领域" width="130" align="center" />
      <el-table-column prop="years" label="执业年限" width="100" align="center" sortable>
        <template #default="{ row }">{{ row.years }} 年</template>
      </el-table-column>
      <el-table-column prop="cases" label="案例数" width="90" align="center" sortable />
      <el-table-column prop="org" label="所属机构" min-width="180" show-overflow-tooltip />
      <el-table-column prop="status" label="状态" width="90" align="center">
        <template #default="{ row }"><DictTag :value="row.status" /></template>
      </el-table-column>
      <el-table-column prop="top" label="置顶" width="80" align="center">
        <template #default="{ row }"><DictTag :value="row.top" /></template>
      </el-table-column>
      <el-table-column label="操作" width="280" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button link type="warning" :icon="Star" @click="toggleTop(row)">
            {{ row.top ? '取消置顶' : '置顶' }}
          </el-button>
          <el-button link :type="row.status === 'active' ? 'info' : 'success'" @click="toggleStatus(row)">
            {{ row.status === 'active' ? '停用' : '启用' }}
          </el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.name)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增/编辑抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑人才' : '新增人才'"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="姓名" prop="name">
          <el-input v-model="form.name" placeholder="请输入姓名" maxlength="20" show-word-limit />
        </el-form-item>
        <el-form-item label="类别" prop="category">
          <el-select v-model="form.category" placeholder="请选择类别" style="width: 100%" @change="onCategoryChange">
            <el-option v-for="c in categoryOptions" :key="c.value" :label="c.label" :value="c.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="专业领域" prop="field">
          <el-input v-model="form.field" placeholder="如:公司法 / 知识产权" maxlength="30" />
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="执业年限" prop="years">
              <el-input-number v-model="form.years" :min="0" :max="60" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="案例数" prop="cases">
              <el-input-number v-model="form.cases" :min="0" :max="9999" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="所属机构" prop="org">
          <el-input v-model="form.org" placeholder="请输入所属机构" maxlength="50" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio value="active">启用</el-radio>
            <el-radio value="inactive">停用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="设置">
          <el-checkbox v-model="form.top">设为置顶</el-checkbox>
        </el-form-item>
      </el-form>
    </FormDrawer>
  </PageContainer>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { Plus, Edit, Delete, Download, Star } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// 类别选项:value 用于精确筛选 + 决定 categoryName
const categoryOptions = [
  { label: '律师', value: 'lawyer' },
  { label: '仲裁员', value: 'arbitrator' },
  { label: '公证员', value: 'notary' },
  { label: '调解员', value: 'mediator' },
  { label: '专家', value: 'expert' }
]
// DictTag 自定义映射:类别 -> 标签样式
const categoryMap = {
  lawyer: { label: '律师', type: 'primary' },
  arbitrator: { label: '仲裁员', type: 'success' },
  notary: { label: '公证员', type: 'warning' },
  mediator: { label: '调解员', type: '' },
  expert: { label: '专家', type: 'danger' }
}
// value -> categoryName 快速查表
const categoryNameOf = (v) => categoryOptions.find((c) => c.value === v)?.label || ''

const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('talents', {
  keywordFields: ['name'],
  defaultQuery: { keyword: '', category: '', status: '' }
})

// 搜索栏字段:关键词(name) + 类别 + 状态
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '请输入姓名' },
  { prop: 'category', label: '类别', type: 'select', options: [
    { label: '全部', value: '' }, ...categoryOptions
  ] },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' }, { label: '启用', value: 'active' }, { label: '停用', value: 'inactive' }
  ] }
]

// 表单
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, name: '', category: 'lawyer', categoryName: '律师',
  field: '', years: 5, cases: 0, org: '', status: 'active', top: false
})
const form = reactive(emptyForm())

// 必填校验规则
const rules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  category: [{ required: true, message: '请选择类别', trigger: 'change' }],
  field: [{ required: true, message: '请输入专业领域', trigger: 'blur' }],
  years: [{ required: true, message: '请输入执业年限', trigger: 'blur' }],
  org: [{ required: true, message: '请输入所属机构', trigger: 'blur' }]
}

// 类别变化时同步 categoryName
function onCategoryChange(val) {
  form.categoryName = categoryNameOf(val)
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
    // 提交前确保 categoryName 与 category 一致
    form.categoryName = categoryNameOf(form.category)
    if (!form.id) form.createTime = new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')
    await save({ ...form })
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

// 行内:置顶切换
async function toggleTop(row) {
  await update(row.id, { ...row, top: !row.top })
}
// 行内:启停切换
async function toggleStatus(row) {
  const next = row.status === 'active' ? 'inactive' : 'active'
  await update(row.id, { ...row, status: next })
}

// CSV 导出当前页
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('专业人才库', list.value.map((r) => ({
    姓名: r.name, 类别: r.categoryName, 专业领域: r.field,
    执业年限: r.years, 案例数: r.cases, 所属机构: r.org,
    状态: r.status === 'active' ? '启用' : '停用', 置顶: r.top ? '是' : '否'
  })))
  ElMessage.success('已导出当前页数据')
}
</script>
