<template>
  <PageContainer title="通知公告" subtitle="发布办事通知与系统公告">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">发布公告</el-button>
    </template>

    <SearchForm :fields="searchFields" v-model="query" @search="search" />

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

      <el-table-column prop="title" label="标题" min-width="240" show-overflow-tooltip>
        <template #default="{ row }">
          <el-tag v-if="row.top" size="small" type="warning" effect="dark" style="margin-right: 6px">顶</el-tag>
          <el-tag v-if="row.popup" size="small" type="danger" effect="plain" style="margin-right: 6px">弹窗</el-tag>
          <span>{{ row.title }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="type" label="类型" width="130" align="center">
        <template #default="{ row }">
          <el-tag size="small" :type="row.type === '系统公告' ? 'info' : 'primary'">{{ row.type }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" /></template>
      </el-table-column>
      <el-table-column prop="publishTime" label="发布时间" width="160" align="center" />
      <el-table-column label="操作" width="250" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button link type="warning" @click="toggleTop(row)">{{ row.top ? '取消置顶' : '置顶' }}</el-button>
          <el-button link :type="row.status === 'published' ? 'info' : 'success'" @click="toggleStatus(row)">
            {{ row.status === 'published' ? '下架' : '发布' }}
          </el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.title)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑公告' : '发布公告'"
      :size="640"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入公告标题" maxlength="60" show-word-limit />
        </el-form-item>
        <el-form-item label="类型" prop="type">
          <el-select v-model="form.type" placeholder="请选择类型" style="width: 100%">
            <el-option label="办事通知" value="办事通知" />
            <el-option label="系统公告" value="系统公告" />
          </el-select>
        </el-form-item>
        <el-form-item label="正文" prop="content">
          <RichEditor v-model="form.content" height="260px" />
        </el-form-item>
        <el-form-item label="设置">
          <el-checkbox v-model="form.top">置顶</el-checkbox>
          <el-checkbox v-model="form.popup">弹窗提醒</el-checkbox>
          <el-checkbox v-model="publishNow">立即发布</el-checkbox>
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
import RichEditor from '@/components/RichEditor.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('notices', {
  keywordFields: ['title', 'content'],
  defaultQuery: { keyword: '', type: '', status: '' }
})

const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '标题/内容' },
  { prop: 'type', label: '类型', type: 'select', options: [
    { label: '全部', value: '' }, { label: '办事通知', value: '办事通知' }, { label: '系统公告', value: '系统公告' }
  ] },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' }, { label: '已发布', value: 'published' }, { label: '草稿', value: 'draft' }
  ] }
]

const drawerVisible = ref(false)
const submitting = ref(false)
const publishNow = ref(true)
const formRef = ref()
const emptyForm = () => ({
  id: null, title: '', type: '办事通知', content: '', top: false, popup: false, status: 'draft'
})
const form = reactive(emptyForm())

const rules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  type: [{ required: true, message: '请选择类型', trigger: 'change' }]
}

function resetForm(data) {
  Object.assign(form, emptyForm(), data || {})
  publishNow.value = (data?.status || 'draft') === 'published'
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
    form.status = publishNow.value ? 'published' : 'draft'
    if (publishNow.value && !form.publishTime) {
      form.publishTime = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
    }
    await save({ ...form })
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

async function toggleTop(row) {
  await update(row.id, { ...row, top: !row.top })
}
async function toggleStatus(row) {
  const next = row.status === 'published' ? 'draft' : 'published'
  await update(row.id, { ...row, status: next })
}

function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('通知公告', list.value.map((r) => ({
    标题: r.title, 类型: r.type, 状态: r.status, 发布时间: r.publishTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>
