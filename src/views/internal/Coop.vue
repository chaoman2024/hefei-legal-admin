<template>
  <PageContainer title="活动合作" subtitle="审核联办合作活动,管理合作方信息与资料附件">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增合作</el-button>
    </template>

    <!-- 搜索筛选:关键词(title/partner) + 状态 -->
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

      <el-table-column prop="title" label="合作标题" min-width="200" show-overflow-tooltip />
      <el-table-column prop="partner" label="合作方" width="160" align="center" show-overflow-tooltip />
      <el-table-column prop="attachments" label="附件数" width="90" align="center" sortable>
        <template #default="{ row }">
          <el-tag size="small" :type="row.attachments ? 'primary' : 'info'">{{ row.attachments || 0 }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" :map="statusMap" /></template>
      </el-table-column>
      <el-table-column prop="createTime" label="申请时间" width="120" align="center" />
      <el-table-column label="操作" width="300" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="View" @click="openDetail(row)">查看</el-button>
          <el-button link type="success" :icon="Check" :disabled="row.status === 'approved'" @click="approve(row)">
            审核通过
          </el-button>
          <el-button link type="warning" :icon="Close" :disabled="row.status === 'rejected'" @click="reject(row)">
            驳回
          </el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.title)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增/编辑抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑合作' : '新增合作'"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="合作标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入合作活动标题" maxlength="60" show-word-limit />
        </el-form-item>
        <el-form-item label="合作方" prop="partner">
          <el-input v-model="form.partner" placeholder="请输入合作方名称" maxlength="40" />
        </el-form-item>
        <el-form-item label="合作说明" prop="desc">
          <el-input
            v-model="form.desc"
            type="textarea"
            :rows="5"
            placeholder="请填写合作内容、形式、目标等说明"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>
      </el-form>
    </FormDrawer>

    <!-- 合作详情(只读抽屉:详情 + 附件列表) -->
    <el-drawer v-model="detailVisible" title="合作详情" size="520">
      <el-descriptions :column="1" border>
        <el-descriptions-item label="合作标题">{{ detail.title }}</el-descriptions-item>
        <el-descriptions-item label="合作方">{{ detail.partner }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <DictTag :value="detail.status" :map="statusMap" />
        </el-descriptions-item>
        <el-descriptions-item label="申请时间">{{ detail.createTime }}</el-descriptions-item>
        <el-descriptions-item label="合作说明">
          {{ detail.desc || '该合作活动暂无补充说明。' }}
        </el-descriptions-item>
      </el-descriptions>

      <div class="detail-attach">
        <div class="detail-attach__title">
          附件列表
          <el-tag size="small" type="info">{{ detailFiles.length }} 个</el-tag>
        </div>
        <el-empty v-if="!detailFiles.length" description="暂无附件" :image-size="80" />
        <div v-else class="attach-list">
          <div v-for="(f, i) in detailFiles" :key="i" class="attach-item">
            <el-icon class="attach-item__icon"><Document /></el-icon>
            <span class="attach-item__name">{{ f.name }}</span>
            <span class="attach-item__size">{{ f.size }}</span>
            <el-button link type="primary" size="small" @click="previewFile(f)">预览</el-button>
          </div>
        </div>
      </div>
    </el-drawer>
  </PageContainer>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { Plus, Delete, Download, View, Check, Close, Document } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// CRUD:资源名 coops,关键词模糊匹配 title/partner
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('coops', {
  keywordFields: ['title', 'partner'],
  defaultQuery: { keyword: '', status: '' }
})

// 状态映射(覆盖 seed 实际值 pending/approved/archived,并兼容审核动作产出的 rejected)
const statusMap = {
  pending: { label: '待审核', type: 'warning' },
  approved: { label: '已通过', type: 'success' },
  rejected: { label: '已驳回', type: 'danger' },
  archived: { label: '已归档', type: 'info' }
}

// 状态文案(用于导出/提示)
const statusText = (v) => (statusMap[v] ? statusMap[v].label : v)

// 搜索字段
const searchFields = ref([
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '合作标题 / 合作方' },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '待审核', value: 'pending' },
    { label: '已通过', value: 'approved' },
    { label: '已驳回', value: 'rejected' },
    { label: '已归档', value: 'archived' }
  ] }
])

// ---------- 新增 / 编辑 ----------
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({ id: null, title: '', partner: '', desc: '', status: 'pending', attachments: 0 })
const form = reactive(emptyForm())

const rules = {
  title: [{ required: true, message: '请输入合作标题', trigger: 'blur' }],
  partner: [{ required: true, message: '请输入合作方', trigger: 'blur' }],
  desc: [{ required: true, message: '请填写合作说明', trigger: 'blur' }]
}

function resetForm(data) {
  Object.assign(form, emptyForm(), data || {})
}
function openCreate() {
  resetForm()
  drawerVisible.value = true
}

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

// ---------- 审核动作 ----------
async function approve(row) {
  await update(row.id, { ...row, status: 'approved' })
  ElMessage.success('已审核通过')
}
async function reject(row) {
  await update(row.id, { ...row, status: 'rejected' })
  ElMessage.success('已驳回该合作申请')
}

// ---------- 查看详情 + 附件列表(mock) ----------
const detailVisible = ref(false)
const detail = reactive(emptyForm())
const detailFiles = ref([])

// 根据 attachments 数量生成附件列表(演示用 mock)
const mockNames = [
  { name: '合作协议书.pdf', size: '1.2 MB' },
  { name: '活动策划方案.docx', size: '684 KB' },
  { name: '合作方资质证明.jpg', size: '2.1 MB' },
  { name: '现场布置图.png', size: '930 KB' }
]
function openDetail(row) {
  Object.assign(detail, emptyForm(), row)
  const n = Number(row.attachments) || 0
  detailFiles.value = mockNames.slice(0, Math.min(n, mockNames.length))
  detailVisible.value = true
}
function previewFile(f) {
  ElMessage.info('预览「' + f.name + '」(演示)')
}

// ---------- CSV 导出 ----------
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('活动合作', list.value.map((r) => ({
    合作标题: r.title,
    合作方: r.partner,
    附件数: r.attachments || 0,
    状态: statusText(r.status),
    申请时间: r.createTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>

<style scoped>
.detail-attach {
  margin-top: 20px;
}
.detail-attach__title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: var(--legal-primary);
  margin-bottom: 12px;
}
.attach-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.attach-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  background: #f7f8fa;
  border-radius: 6px;
}
.attach-item__icon {
  color: var(--legal-gold);
  font-size: 18px;
}
.attach-item__name {
  flex: 1;
  font-size: 13px;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.attach-item__size {
  font-size: 12px;
  color: #909399;
}
</style>
