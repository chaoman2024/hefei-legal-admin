<template>
  <PageContainer title="文书模板" subtitle="上传与管理各类法律文书模板,统计下载量">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">上传模板</el-button>
    </template>

    <!-- 搜索:关键词 + 分类 + 格式 -->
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

      <!-- 模板名 -->
      <el-table-column prop="name" label="模板名" min-width="240" show-overflow-tooltip>
        <template #default="{ row }">
          <el-icon style="margin-right: 6px; vertical-align: middle; color: var(--legal-primary)"><Document /></el-icon>
          <span>{{ row.name }}</span>
        </template>
      </el-table-column>
      <!-- 分类 -->
      <el-table-column prop="category" label="分类" width="110" align="center">
        <template #default="{ row }">
          <el-tag size="small" :type="categoryTagType(row.category)">{{ row.category }}</el-tag>
        </template>
      </el-table-column>
      <!-- 格式:用 DictTag 自定义映射渲染 -->
      <el-table-column prop="format" label="格式" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.format" :map="formatMap" /></template>
      </el-table-column>
      <!-- 下载量 -->
      <el-table-column prop="downloads" label="下载量" width="100" align="center" sortable />
      <!-- 上传人 -->
      <el-table-column prop="uploader" label="上传人" width="120" align="center" />
      <!-- 时间 -->
      <el-table-column prop="createTime" label="上传时间" width="170" align="center" />
      <!-- 行内操作:编辑 / 下载 / 删除 -->
      <el-table-column label="操作" width="220" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button link type="success" :icon="Download" @click="downloadTpl(row)">下载</el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.name)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增/编辑抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑模板' : '上传模板'"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="模板名" prop="name">
          <el-input v-model="form.name" placeholder="请输入文书模板名称" maxlength="60" show-word-limit />
        </el-form-item>
        <!-- 分类:支持 allow-create 自定义 -->
        <el-form-item label="分类" prop="category">
          <el-select
            v-model="form.category"
            placeholder="请选择或输入分类"
            filterable
            allow-create
            default-first-option
            style="width: 100%"
          >
            <el-option v-for="c in categoryOptions" :key="c" :label="c" :value="c" />
          </el-select>
        </el-form-item>
        <el-form-item label="格式" prop="format">
          <el-select v-model="form.format" placeholder="请选择文件格式" style="width: 100%">
            <el-option label="Word 文档 (docx)" value="docx" />
            <el-option label="PDF 文档 (pdf)" value="pdf" />
          </el-select>
        </el-form-item>
        <el-form-item label="上传人" prop="uploader">
          <el-input v-model="form.uploader" placeholder="上传人/部门" />
        </el-form-item>
        <!-- 上传占位:演示用,不做真实上传 -->
        <el-form-item label="模板文件">
          <el-upload
            class="tpl-upload"
            drag
            action="#"
            :auto-upload="false"
            :limit="1"
            :on-change="onFilePick"
          >
            <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
            <div class="el-upload__text">将文件拖到此处,或<em>点击上传</em></div>
            <template #tip>
              <div class="el-upload__tip">支持 .docx / .pdf,演示环境不做真实上传</div>
            </template>
          </el-upload>
        </el-form-item>
      </el-form>
    </FormDrawer>
  </PageContainer>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { Plus, Edit, Delete, Download, Document, UploadFilled } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// CRUD:资源名 = documentTemplates(GET /api/documentTemplates)
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('documentTemplates', {
  keywordFields: ['name', 'uploader'],
  defaultQuery: { keyword: '', category: '', format: '' }
})

// 预置分类(表单 allow-create 可自定义扩展)
const categoryOptions = ['诉讼', '仲裁', '调解', '公证']

// 格式 DictTag 自定义映射
const formatMap = {
  docx: { text: 'DOCX', type: 'primary' },
  pdf: { text: 'PDF', type: 'danger' }
}

// 分类标签配色
function categoryTagType(category) {
  return ({ 诉讼: 'primary', 仲裁: 'warning', 调解: 'success', 公证: 'info' })[category] || 'info'
}

// 搜索字段:关键词 + 分类 + 格式
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '模板名/上传人' },
  { prop: 'category', label: '分类', type: 'select', options: [
    { label: '全部', value: '' },
    ...categoryOptions.map((c) => ({ label: c, value: c }))
  ] },
  { prop: 'format', label: '格式', type: 'select', options: [
    { label: '全部', value: '' }, { label: 'DOCX', value: 'docx' }, { label: 'PDF', value: 'pdf' }
  ] }
]

// 表单状态
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, name: '', category: '诉讼', format: 'docx', uploader: '运营组', downloads: 0
})
const form = reactive(emptyForm())

// 校验规则
const rules = {
  name: [{ required: true, message: '请输入模板名', trigger: 'blur' }],
  category: [{ required: true, message: '请选择或输入分类', trigger: 'change' }],
  format: [{ required: true, message: '请选择文件格式', trigger: 'change' }],
  uploader: [{ required: true, message: '请输入上传人', trigger: 'blur' }]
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

// 上传占位:仅根据文件名补全格式(演示,不做真实上传)
function onFilePick(file) {
  const ext = (file?.name || '').split('.').pop()?.toLowerCase()
  if (ext === 'docx' || ext === 'pdf') form.format = ext
  if (!form.name && file?.name) form.name = file.name.replace(/\.(docx|pdf)$/i, '')
}

async function handleSubmit() {
  await formRef.value.validate()
  submitting.value = true
  try {
    // 新增时补上传时间
    if (!form.id) {
      form.createTime = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
    }
    await save({ ...form })
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

// 下载:演示环境累加下载量并提示
async function downloadTpl(row) {
  await update(row.id, { ...row, downloads: (row.downloads || 0) + 1 })
  ElMessage.success('已开始下载「' + row.name + '」(演示)')
}

// CSV 导出当前页
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('文书模板', list.value.map((r) => ({
    模板名: r.name, 分类: r.category, 格式: r.format,
    下载量: r.downloads, 上传人: r.uploader, 上传时间: r.createTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>

<style scoped>
.tpl-upload {
  width: 100%;
}
.tpl-upload :deep(.el-upload-dragger) {
  padding: 24px;
}
</style>
