<template>
  <PageContainer title="新闻资讯" subtitle="发布与管理移动端新闻动态">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">发布新闻</el-button>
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
          <span>{{ row.title }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="category" label="分类" width="120" align="center">
        <template #default="{ row }">
          <el-tag size="small" :type="row.category === '法务区动态' ? 'primary' : 'success'">{{ row.category }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="author" label="发布人" width="100" align="center" />
      <el-table-column prop="views" label="浏览量" width="90" align="center" sortable />
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" /></template>
      </el-table-column>
      <el-table-column prop="publishTime" label="发布时间" width="150" align="center" />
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
      :title="form.id ? '编辑新闻' : '发布新闻'"
      :size="680"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入新闻标题" maxlength="60" show-word-limit />
        </el-form-item>
        <el-form-item label="分类" prop="category">
          <el-select v-model="form.category" placeholder="请选择分类" style="width: 100%">
            <el-option label="法务区动态" value="法务区动态" />
            <el-option label="行业新闻" value="行业新闻" />
          </el-select>
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="发布人" prop="author">
              <el-input v-model="form.author" placeholder="发布人/部门" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="发布权限">
              <el-select v-model="form.permission" style="width: 100%">
                <el-option label="所有用户可见" value="all" />
                <el-option label="仅企业用户" value="company" />
                <el-option label="仅内部" value="internal" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="摘要" prop="summary">
          <el-input v-model="form.summary" type="textarea" :rows="2" placeholder="一句话摘要" maxlength="120" show-word-limit />
        </el-form-item>
        <el-form-item label="来源">
          <el-input v-model="form.sourceUrl" placeholder="可粘贴微信公众号文章链接(转发/复制内容)">
            <template #append>
              <el-button @click="importFromUrl">导入</el-button>
            </template>
          </el-input>
        </el-form-item>
        <el-form-item label="正文" prop="content">
          <RichEditor v-model="form.content" height="280px" />
        </el-form-item>
        <el-form-item label="设置">
          <el-checkbox v-model="form.top">置顶</el-checkbox>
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
} = useCrud('news', {
  keywordFields: ['title', 'summary', 'author'],
  defaultQuery: { keyword: '', category: '', status: '' }
})

const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '标题/摘要/发布人' },
  { prop: 'category', label: '分类', type: 'select', options: [
    { label: '全部', value: '' }, { label: '法务区动态', value: '法务区动态' }, { label: '行业新闻', value: '行业新闻' }
  ] },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' }, { label: '已发布', value: 'published' }, { label: '草稿', value: 'draft' }, { label: '已下架', value: 'offline' }
  ] }
]

// 表单
const drawerVisible = ref(false)
const submitting = ref(false)
const publishNow = ref(true)
const formRef = ref()
const emptyForm = () => ({
  id: null, title: '', category: '法务区动态', author: '运营组',
  permission: 'all', summary: '', sourceUrl: '', content: '', top: false, status: 'draft', views: 0
})
const form = reactive(emptyForm())

const rules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  category: [{ required: true, message: '请选择分类', trigger: 'change' }],
  author: [{ required: true, message: '请输入发布人', trigger: 'blur' }],
  summary: [{ required: true, message: '请输入摘要', trigger: 'blur' }]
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
  const next = row.status === 'published' ? 'offline' : 'published'
  await update(row.id, { ...row, status: next, publishTime: next === 'published' && !row.publishTime
    ? new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-') : row.publishTime })
}

function importFromUrl() {
  if (!form.sourceUrl) {
    ElMessage.warning('请先粘贴公众号文章链接')
    return
  }
  // 演示:模拟抓取公众号内容
  form.content = '<p>(已从公众号链接导入内容)</p><p>原文链接:' + form.sourceUrl + '</p>'
  ElMessage.success('已导入公众号内容(演示)')
}

function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('新闻资讯', list.value.map((r) => ({
    标题: r.title, 分类: r.category, 发布人: r.author,
    浏览量: r.views, 状态: r.status, 发布时间: r.publishTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>
