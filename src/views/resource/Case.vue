<template>
  <PageContainer title="案例公开库" subtitle="上传与管理公开案例,支持检索标签/置顶/上下架">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">上传案例</el-button>
    </template>

    <!-- 搜索筛选:关键词 + 分类 + 状态 -->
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

      <!-- 标题(含置顶标记) -->
      <el-table-column prop="title" label="标题" min-width="240" show-overflow-tooltip>
        <template #default="{ row }">
          <el-tag v-if="row.top" size="small" type="warning" effect="dark" style="margin-right: 6px">顶</el-tag>
          <span>{{ row.title }}</span>
        </template>
      </el-table-column>
      <!-- 分类 -->
      <el-table-column prop="category" label="分类" width="120" align="center">
        <template #default="{ row }">
          <el-tag size="small" type="primary">{{ row.category }}</el-tag>
        </template>
      </el-table-column>
      <!-- 标签:数组用多个 el-tag 渲染 -->
      <el-table-column prop="tags" label="标签" min-width="180">
        <template #default="{ row }">
          <el-tag
            v-for="tag in row.tags"
            :key="tag"
            size="small"
            type="success"
            effect="plain"
            style="margin: 2px 4px 2px 0"
          >{{ tag }}</el-tag>
          <span v-if="!row.tags || !row.tags.length" style="color: #c0c4cc">—</span>
        </template>
      </el-table-column>
      <!-- 浏览量 -->
      <el-table-column prop="views" label="浏览量" width="90" align="center" sortable />
      <!-- 状态:用 DictTag 渲染 -->
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" /></template>
      </el-table-column>
      <!-- 置顶 -->
      <el-table-column prop="top" label="置顶" width="80" align="center">
        <template #default="{ row }">
          <el-tag size="small" :type="row.top ? 'warning' : 'info'" effect="plain">
            {{ row.top ? '是' : '否' }}
          </el-tag>
        </template>
      </el-table-column>
      <!-- 行内操作:编辑/置顶/上下架/删除 -->
      <el-table-column label="操作" width="280" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button link type="warning" @click="toggleTop(row)">{{ row.top ? '取消置顶' : '置顶' }}</el-button>
          <el-button link :type="row.status === 'published' ? 'info' : 'success'" @click="toggleStatus(row)">
            {{ row.status === 'published' ? '下架' : '上架' }}
          </el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.title)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增/编辑抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑案例' : '上传案例'"
      :size="680"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入案例标题" maxlength="60" show-word-limit />
        </el-form-item>
        <el-form-item label="分类" prop="category">
          <el-select v-model="form.category" placeholder="请选择分类" style="width: 100%">
            <el-option v-for="c in categoryOptions" :key="c" :label="c" :value="c" />
          </el-select>
        </el-form-item>
        <!-- 标签:多选 + 允许创建 -->
        <el-form-item label="标签" prop="tags">
          <el-select
            v-model="form.tags"
            multiple
            filterable
            allow-create
            default-first-option
            placeholder="输入后回车创建标签"
            style="width: 100%"
          >
            <el-option v-for="t in tagSuggestions" :key="t" :label="t" :value="t" />
          </el-select>
        </el-form-item>
        <el-form-item label="摘要" prop="summary">
          <el-input
            v-model="form.summary"
            type="textarea"
            :rows="2"
            placeholder="一句话摘要"
            maxlength="120"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="正文" prop="content">
          <RichEditor v-model="form.content" height="280px" placeholder="请输入案例正文" />
        </el-form-item>
        <el-form-item label="设置">
          <el-checkbox v-model="form.top">置顶</el-checkbox>
          <el-checkbox v-model="publishNow">立即上架</el-checkbox>
        </el-form-item>
      </el-form>
    </FormDrawer>
  </PageContainer>
</template>

<script setup>
// 案例公开库 - 公开案例的上传/编辑/上下架/置顶/检索标签管理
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

// CRUD:资源名 cases,对应 GET /api/cases
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('cases', {
  keywordFields: ['title', 'summary'],          // 关键词模糊匹配字段
  defaultQuery: { keyword: '', category: '', status: '' }  // 默认查询条件
})

// 分类候选(seed 约定的四类)
const categoryOptions = ['知识产权', '合同纠纷', '劳动争议', '公司法']
// 标签建议(allow-create 模式下仍可手动新建)
const tagSuggestions = ['典型案例', '胜诉', '调解', '一审', '二审', '专利', '商标', '工伤', '股权']

// 搜索栏配置:关键词 + 分类 + 状态
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '标题/摘要' },
  { prop: 'category', label: '分类', type: 'select', options: [
    { label: '全部', value: '' },
    ...categoryOptions.map((c) => ({ label: c, value: c }))
  ] },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '已上架', value: 'published' },
    { label: '已下架', value: 'offline' }
  ] }
]

// 表单状态
const drawerVisible = ref(false)
const submitting = ref(false)
const publishNow = ref(true)
const formRef = ref()

// 空表单工厂
const emptyForm = () => ({
  id: null, title: '', category: '知识产权', tags: [],
  summary: '', content: '', top: false, status: 'offline', views: 0
})
const form = reactive(emptyForm())

// 校验规则
const rules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  category: [{ required: true, message: '请选择分类', trigger: 'change' }],
  tags: [{ required: true, type: 'array', min: 1, message: '请至少添加一个标签', trigger: 'change' }],
  summary: [{ required: true, message: '请输入摘要', trigger: 'blur' }],
  content: [{ required: true, message: '请输入正文', trigger: 'blur' }]
}

// 用数据重置表单(编辑回填 / 新增清空)
function resetForm(data) {
  Object.assign(form, emptyForm(), data || {})
  // 防止后端返回 tags 为 null
  if (!Array.isArray(form.tags)) form.tags = []
  publishNow.value = (data?.status || 'offline') === 'published'
}

function openCreate() {
  resetForm()
  drawerVisible.value = true
}
function openEdit(row) {
  resetForm(row)
  drawerVisible.value = true
}

// 提交:校验后保存(有 id 走更新,无 id 走新增)
async function handleSubmit() {
  await formRef.value.validate()
  submitting.value = true
  try {
    form.status = publishNow.value ? 'published' : 'offline'
    if (!form.createTime) {
      form.createTime = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
    }
    await save({ ...form })
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

// 行内:切换置顶
async function toggleTop(row) {
  await update(row.id, { ...row, top: !row.top })
}
// 行内:上下架切换
async function toggleStatus(row) {
  const next = row.status === 'published' ? 'offline' : 'published'
  await update(row.id, { ...row, status: next })
}

// CSV 导出(导出当前页数据,标签数组拼接为分号字符串)
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('案例公开库', list.value.map((r) => ({
    标题: r.title,
    分类: r.category,
    标签: Array.isArray(r.tags) ? r.tags.join('；') : '',
    摘要: r.summary,
    浏览量: r.views,
    状态: r.status === 'published' ? '已上架' : '已下架',
    置顶: r.top ? '是' : '否',
    创建时间: r.createTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>
