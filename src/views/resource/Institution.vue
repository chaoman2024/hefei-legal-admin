<template>
  <PageContainer title="服务机构及人员" subtitle="维护入驻机构信息、资质、服务范围与展示状态">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增机构</el-button>
    </template>

    <!-- 搜索筛选:关键词(机构名)+ 类型 + 状态 -->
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

      <el-table-column prop="name" label="机构名称" min-width="220" show-overflow-tooltip>
        <template #default="{ row }">
          <el-tag v-if="row.top" size="small" type="warning" effect="dark" style="margin-right: 6px">顶</el-tag>
          <span>{{ row.name }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="type" label="类型" width="120" align="center">
        <template #default="{ row }">
          <el-tag size="small" :type="typeTagType(row.type)">{{ row.type }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="qualification" label="资质" min-width="180" show-overflow-tooltip />
      <el-table-column prop="serviceScope" label="服务范围" min-width="200" show-overflow-tooltip />
      <el-table-column prop="staffCount" label="人员数" width="90" align="center" sortable />
      <el-table-column prop="status" label="状态" width="90" align="center">
        <template #default="{ row }"><DictTag :value="row.status" /></template>
      </el-table-column>
      <el-table-column prop="top" label="置顶" width="80" align="center">
        <template #default="{ row }"><DictTag :value="row.top" /></template>
      </el-table-column>
      <el-table-column label="操作" width="260" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button link type="warning" @click="toggleTop(row)">{{ row.top ? '取消置顶' : '置顶' }}</el-button>
          <el-button link :type="row.status === 'active' ? 'info' : 'success'" @click="toggleStatus(row)">
            {{ row.status === 'active' ? '停用' : '启用' }}
          </el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.name)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增 / 编辑抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑机构' : '新增机构'"
      :size="560"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="机构名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入机构名称" maxlength="50" show-word-limit />
        </el-form-item>
        <el-form-item label="机构类型" prop="type">
          <el-select v-model="form.type" placeholder="请选择机构类型" style="width: 100%">
            <el-option v-for="t in typeOptions" :key="t" :label="t" :value="t" />
          </el-select>
        </el-form-item>
        <el-form-item label="机构简介" prop="intro">
          <el-input v-model="form.intro" type="textarea" :rows="3" placeholder="一句话介绍机构" maxlength="200" show-word-limit />
        </el-form-item>
        <el-form-item label="资质" prop="qualification">
          <el-input v-model="form.qualification" placeholder="如:司法局核准文号" />
        </el-form-item>
        <el-form-item label="服务范围" prop="serviceScope">
          <el-input v-model="form.serviceScope" type="textarea" :rows="2" placeholder="如:诉讼代理、法律顾问、合同审查" />
        </el-form-item>
        <el-form-item label="收费标准" prop="feeStandard">
          <el-input v-model="form.feeStandard" placeholder="如:按件计费 / 年度顾问" />
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="人员数" prop="staffCount">
              <el-input-number v-model="form.staffCount" :min="0" :max="9999" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="排序" prop="sort">
              <el-input-number v-model="form.sort" :min="0" :max="9999" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="设置">
          <el-checkbox v-model="form.top">置顶展示</el-checkbox>
          <el-checkbox v-model="enabled">启用</el-checkbox>
        </el-form-item>
      </el-form>
    </FormDrawer>
  </PageContainer>
</template>

<script setup>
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

// 机构类型字典(seed 一致)
const typeOptions = ['律师事务所', '仲裁机构', '公证处', '调解组织', '知产服务']

// CRUD:资源名 institutions —— 关键词模糊匹配机构名
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('institutions', {
  keywordFields: ['name'],
  defaultQuery: { keyword: '', type: '', status: '' }
})

// 搜索字段:关键词(name)+ 类型 + 状态
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '机构名称' },
  { prop: 'type', label: '类型', type: 'select', options: [
    { label: '全部', value: '' }, ...typeOptions.map((t) => ({ label: t, value: t }))
  ] },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' }, { label: '启用', value: 'active' }, { label: '停用', value: 'inactive' }
  ] }
]

// 类型标签配色
function typeTagType(type) {
  const map = {
    律师事务所: 'primary', 仲裁机构: 'success', 公证处: 'warning', 调解组织: 'info', 知产服务: 'danger'
  }
  return map[type] || 'info'
}

// 表单状态
const drawerVisible = ref(false)
const submitting = ref(false)
const enabled = ref(true) // 启用/停用 复选,提交时映射到 status
const formRef = ref()
const emptyForm = () => ({
  id: null, name: '', type: '律师事务所', intro: '', qualification: '',
  serviceScope: '', feeStandard: '', staffCount: 0, sort: 0, status: 'active', top: false
})
const form = reactive(emptyForm())

// 校验规则
const rules = {
  name: [{ required: true, message: '请输入机构名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择机构类型', trigger: 'change' }],
  intro: [{ required: true, message: '请输入机构简介', trigger: 'blur' }],
  serviceScope: [{ required: true, message: '请输入服务范围', trigger: 'blur' }]
}

// 重置表单(新增空白 / 编辑回填)
function resetForm(data) {
  Object.assign(form, emptyForm(), data || {})
  enabled.value = (data?.status || 'active') === 'active'
}

function openCreate() {
  resetForm()
  drawerVisible.value = true
}
function openEdit(row) {
  resetForm(row)
  drawerVisible.value = true
}

// 提交:校验后 save(有 id 更新 / 无 id 新增)
async function handleSubmit() {
  await formRef.value.validate()
  submitting.value = true
  try {
    form.status = enabled.value ? 'active' : 'inactive'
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
  exportToCsv('服务机构', list.value.map((r) => ({
    机构名称: r.name, 类型: r.type, 资质: r.qualification, 服务范围: r.serviceScope,
    收费标准: r.feeStandard, 人员数: r.staffCount, 排序: r.sort,
    状态: r.status === 'active' ? '启用' : '停用', 置顶: r.top ? '是' : '否', 创建时间: r.createTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>
