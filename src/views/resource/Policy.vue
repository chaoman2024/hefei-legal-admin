<template>
  <PageContainer title="政策公开库" subtitle="上传与管理国家/省/市/法务区政策法规,附解读及办事指南">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">上传政策</el-button>
    </template>

    <!-- 搜索筛选:关键词(标题) + 层级 -->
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

      <el-table-column prop="title" label="标题" min-width="240" show-overflow-tooltip />
      <el-table-column prop="level" label="层级" width="110" align="center">
        <template #default="{ row }">
          <el-tag size="small" :type="levelTagType(row.level)">{{ row.level }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="tags" label="标签" min-width="180">
        <template #default="{ row }">
          <el-tag
            v-for="t in row.tags || []"
            :key="t"
            size="small"
            effect="plain"
            style="margin-right: 6px"
          >{{ t }}</el-tag>
          <span v-if="!row.tags || !row.tags.length" style="color: #9ca3af">—</span>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" /></template>
      </el-table-column>
      <el-table-column prop="publishTime" label="发布时间" width="150" align="center" />
      <el-table-column label="操作" width="220" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button link type="info" :icon="View" @click="openView(row)">查看</el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.title)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增/编辑抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑政策' : '上传政策'"
      :size="720"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入政策法规标题" maxlength="80" show-word-limit />
        </el-form-item>
        <el-form-item label="层级" prop="level">
          <el-select v-model="form.level" placeholder="请选择政策层级" style="width: 100%">
            <el-option v-for="lv in levelOptions" :key="lv" :label="lv" :value="lv" />
          </el-select>
        </el-form-item>
        <el-form-item label="标签" prop="tags">
          <el-select
            v-model="form.tags"
            multiple
            filterable
            allow-create
            default-first-option
            placeholder="选择或输入关键词标签"
            style="width: 100%"
          >
            <el-option v-for="t in tagOptions" :key="t" :label="t" :value="t" />
          </el-select>
        </el-form-item>
        <el-form-item label="政策解读" prop="interpretation">
          <el-input
            v-model="form.interpretation"
            type="textarea"
            :rows="3"
            placeholder="对政策要点进行通俗解读"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="办事指南" prop="guide">
          <el-input
            v-model="form.guide"
            type="textarea"
            :rows="3"
            placeholder="办理流程、所需材料等指引"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="政策原文" prop="content">
          <RichEditor v-model="form.content" height="300px" placeholder="请粘贴或编辑政策法规原文" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch
            v-model="publishNow"
            active-text="发布"
            inactive-text="草稿"
            inline-prompt
          />
        </el-form-item>
      </el-form>
    </FormDrawer>

    <!-- 查看抽屉:只读展示政策正文 + 解读 + 办事指南 -->
    <el-drawer v-model="viewVisible" title="政策详情" size="640px">
      <div class="policy-detail" v-if="current">
        <h2 class="detail-title">{{ current.title }}</h2>
        <div class="detail-meta">
          <el-tag size="small" :type="levelTagType(current.level)">{{ current.level }}</el-tag>
          <DictTag :value="current.status" />
          <span class="detail-time">发布时间:{{ current.publishTime || '—' }}</span>
        </div>
        <div class="detail-tags" v-if="current.tags && current.tags.length">
          <el-tag v-for="t in current.tags" :key="t" size="small" effect="plain" style="margin-right: 6px">{{ t }}</el-tag>
        </div>

        <el-divider content-position="left">政策解读</el-divider>
        <p class="detail-text">{{ current.interpretation || '暂无解读' }}</p>

        <el-divider content-position="left">办事指南</el-divider>
        <p class="detail-text">{{ current.guide || '暂无办事指南' }}</p>

        <el-divider content-position="left">政策原文</el-divider>
        <div class="detail-content" v-html="current.content || '<p>暂无原文</p>'"></div>
      </div>
    </el-drawer>
  </PageContainer>
</template>

<script setup>
// 政策公开库 - 上传/编辑政策法规,关联解读与办事指南,支持检索标签
import { ref, reactive } from 'vue'
import { Plus, Edit, Delete, Download, View } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import RichEditor from '@/components/RichEditor.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// 政策层级选项
const levelOptions = ['国家', '省', '市', '法务区']
// 常用标签候选(支持 allow-create 自由输入)
const tagOptions = ['营商环境', '知识产权', '中小企业', '法律援助', '合同管理', '劳动用工']

// CRUD:资源名 policies => GET /api/policies;关键词匹配标题
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, remove, batchRemove, onSelectionChange
} = useCrud('policies', {
  keywordFields: ['title'],
  defaultQuery: { keyword: '', level: '' }
})

// 搜索字段:关键词(标题) + 层级
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '请输入政策标题' },
  { prop: 'level', label: '层级', type: 'select', options: [
    { label: '全部', value: '' },
    ...levelOptions.map((lv) => ({ label: lv, value: lv }))
  ] }
]

// 层级对应标签颜色
function levelTagType(level) {
  return { 国家: 'danger', 省: 'warning', 市: 'primary', 法务区: 'success' }[level] || 'info'
}

// ===== 表单状态 =====
const drawerVisible = ref(false)
const submitting = ref(false)
const publishNow = ref(true)
const formRef = ref()

const emptyForm = () => ({
  id: null,
  title: '',
  level: '法务区',
  tags: [],
  interpretation: '',
  guide: '',
  content: '',
  status: 'published',
  publishTime: ''
})
const form = reactive(emptyForm())

// 表单校验规则
const rules = {
  title: [{ required: true, message: '请输入政策标题', trigger: 'blur' }],
  level: [{ required: true, message: '请选择政策层级', trigger: 'change' }],
  interpretation: [{ required: true, message: '请输入政策解读', trigger: 'blur' }],
  content: [{ required: true, message: '请输入政策原文', trigger: 'blur' }]
}

// 用数据重置表单(tags 做浅拷贝避免引用污染)
function resetForm(data) {
  Object.assign(form, emptyForm(), data || {})
  form.tags = Array.isArray(data?.tags) ? [...data.tags] : []
  publishNow.value = (data?.status || 'published') === 'published'
}

function openCreate() {
  resetForm()
  drawerVisible.value = true
}
function openEdit(row) {
  resetForm(row)
  drawerVisible.value = true
}

// 提交:先校验,再根据开关确定发布状态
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

// ===== 查看详情(只读抽屉) =====
const viewVisible = ref(false)
const current = ref(null)
function openView(row) {
  current.value = row
  viewVisible.value = true
}

// CSV 导出当前页
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('政策公开库', list.value.map((r) => ({
    标题: r.title,
    层级: r.level,
    标签: (r.tags || []).join('、'),
    状态: r.status,
    发布时间: r.publishTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>

<style scoped>
.policy-detail {
  padding: 4px 4px 24px;
}
.detail-title {
  font-size: 20px;
  color: var(--legal-primary);
  margin: 0 0 12px;
  line-height: 1.5;
}
.detail-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}
.detail-time {
  font-size: 13px;
  color: #6b7280;
}
.detail-tags {
  margin-bottom: 8px;
}
.detail-text {
  font-size: 14px;
  color: #374151;
  line-height: 1.8;
  margin: 0;
  white-space: pre-wrap;
}
.detail-content {
  font-size: 14px;
  color: #374151;
  line-height: 1.8;
}
.detail-content :deep(p) {
  margin: 0 0 8px;
}
</style>
