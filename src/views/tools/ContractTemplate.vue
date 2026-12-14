<template>
  <PageContainer title="合同模板" subtitle="上传与管理移动端合同模板,统计模板下载量">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">上传模板</el-button>
    </template>

    <!-- 搜索:关键词(模板名) + 分类 + 格式 -->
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

      <el-table-column prop="name" label="模板名" min-width="220" show-overflow-tooltip />
      <el-table-column prop="category" label="分类" width="110" align="center">
        <template #default="{ row }">
          <DictTag :value="row.category" :map="categoryMap" />
        </template>
      </el-table-column>
      <el-table-column prop="format" label="格式" width="100" align="center">
        <template #default="{ row }">
          <DictTag :value="row.format" :map="formatMap" />
        </template>
      </el-table-column>
      <el-table-column prop="downloads" label="下载量" width="100" align="center" sortable />
      <el-table-column prop="uploader" label="上传人" width="120" align="center" />
      <el-table-column prop="createTime" label="上传时间" width="150" align="center" />
      <el-table-column label="操作" width="220" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button link type="success" :icon="Download" @click="onDownload(row)">下载</el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.name)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑模板' : '上传模板'"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="模板名" prop="name">
          <el-input v-model="form.name" placeholder="请输入模板名称" maxlength="60" show-word-limit />
        </el-form-item>
        <!-- 分类支持自定义新增 -->
        <el-form-item label="分类" prop="category">
          <el-select
            v-model="form.category"
            placeholder="请选择或输入分类"
            style="width: 100%"
            filterable
            allow-create
            default-first-option
          >
            <el-option v-for="c in categoryList" :key="c" :label="c" :value="c" />
          </el-select>
        </el-form-item>
        <el-form-item label="格式" prop="format">
          <el-select v-model="form.format" placeholder="请选择文件格式" style="width: 100%">
            <el-option label="docx" value="docx" />
            <el-option label="pdf" value="pdf" />
          </el-select>
        </el-form-item>
        <el-form-item label="上传人" prop="uploader">
          <el-input v-model="form.uploader" placeholder="上传人/部门" />
        </el-form-item>
        <!-- el-upload 占位:仅演示,不做真实上传 -->
        <el-form-item label="模板文件">
          <el-upload
            class="tpl-uploader"
            drag
            action="#"
            :auto-upload="false"
            :limit="1"
            :on-change="onFileChange"
          >
            <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
            <div class="el-upload__text">将文件拖到此处,或<em>点击上传</em></div>
            <template #tip>
              <div class="el-upload__tip">仅支持 docx / pdf,演示环境不会真实上传文件</div>
            </template>
          </el-upload>
        </el-form-item>
      </el-form>
    </FormDrawer>
  </PageContainer>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { Plus, Edit, Delete, Download, UploadFilled } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// 资源名 = mock 接口路径 = seed 集合名
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, remove, batchRemove, onSelectionChange
} = useCrud('contractTemplates', {
  keywordFields: ['name'],
  defaultQuery: { keyword: '', category: '', format: '' }
})

// 预置分类(表单下拉,允许 allow-create 自定义新增)
const categoryList = ['人事', '商务', '采购', '股权', '通用']

// DictTag 自定义映射:分类与格式
const categoryMap = {
  人事: { label: '人事', type: 'primary' },
  商务: { label: '商务', type: 'success' },
  采购: { label: '采购', type: 'warning' },
  股权: { label: '股权', type: 'danger' },
  通用: { label: '通用', type: 'info' }
}
const formatMap = {
  docx: { label: 'DOCX', type: 'primary' },
  pdf: { label: 'PDF', type: 'danger' }
}

// 搜索字段:关键词(name) + 分类 + 格式
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '模板名称' },
  { prop: 'category', label: '分类', type: 'select', options: [
    { label: '全部', value: '' },
    ...categoryList.map((c) => ({ label: c, value: c }))
  ] },
  { prop: 'format', label: '格式', type: 'select', options: [
    { label: '全部', value: '' }, { label: 'docx', value: 'docx' }, { label: 'pdf', value: 'pdf' }
  ] }
]

// 表单
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, name: '', category: '通用', format: 'docx', uploader: '运营组', downloads: 0,
  createTime: ''
})
const form = reactive(emptyForm())

// 必填校验
const rules = {
  name: [{ required: true, message: '请输入模板名称', trigger: 'blur' }],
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

// el-upload 占位回调:仅根据文件后缀回填格式,不真实上传
function onFileChange(file) {
  const ext = (file?.name || '').split('.').pop().toLowerCase()
  if (ext === 'docx' || ext === 'pdf') {
    form.format = ext
    if (!form.name) form.name = file.name.replace(/\.[^.]+$/, '')
  }
  ElMessage.info('已选择文件「' + file.name + '」(演示,不会真实上传)')
}

async function handleSubmit() {
  await formRef.value.validate()
  submitting.value = true
  try {
    // 新增时补充上传时间
    if (!form.id && !form.createTime) {
      form.createTime = new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')
    }
    await save({ ...form })
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

// 下载:演示用 toast,并模拟下载量 +1(本地视图)
function onDownload(row) {
  row.downloads = (row.downloads || 0) + 1
  ElMessage.success('已开始下载「' + row.name + '」(演示)')
}

// 导出当前页为 CSV
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('合同模板', list.value.map((r) => ({
    模板名: r.name, 分类: r.category, 格式: r.format,
    下载量: r.downloads, 上传人: r.uploader, 上传时间: r.createTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>

<style scoped>
.tpl-uploader {
  width: 100%;
}
</style>
