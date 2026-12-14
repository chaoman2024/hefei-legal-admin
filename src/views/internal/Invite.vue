<template>
  <PageContainer title="以商招商" subtitle="跟踪推荐企业招商进度,审核入驻申请并生成入驻通知书">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增招商</el-button>
    </template>

    <!-- 搜索:关键词(企业/推荐人) + 招商阶段 -->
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

      <el-table-column prop="company" label="企业" min-width="200" show-overflow-tooltip />
      <el-table-column prop="recommender" label="推荐人" width="120" align="center" />
      <el-table-column prop="stage" label="招商阶段" width="110" align="center">
        <template #default="{ row }">
          <DictTag :value="row.stage" :map="stageMap" />
        </template>
      </el-table-column>
      <el-table-column prop="contact" label="联系人" width="100" align="center" />
      <el-table-column prop="phone" label="电话" width="150" align="center" />
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }">
          <DictTag :value="row.status" :map="statusMap" />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="360" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="View" @click="openView(row)">查看</el-button>
          <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button
            link
            type="success"
            :icon="Promotion"
            :disabled="row.stage === 'settled'"
            @click="advanceStage(row)"
          >
            推进阶段
          </el-button>
          <el-button
            link
            type="warning"
            :icon="Check"
            :disabled="row.stage !== 'settled' || row.status === 'approved'"
            @click="approveSettle(row)"
          >
            审核入驻
          </el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.company)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增/编辑抽屉:企业/推荐人/联系人/电话 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑招商' : '新增招商'"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="企业" prop="company">
          <el-input v-model="form.company" placeholder="请输入企业名称" maxlength="60" show-word-limit />
        </el-form-item>
        <el-form-item label="推荐人" prop="recommender">
          <el-input v-model="form.recommender" placeholder="推荐企业/机构" />
        </el-form-item>
        <el-form-item label="联系人" prop="contact">
          <el-input v-model="form.contact" placeholder="企业对接联系人" />
        </el-form-item>
        <el-form-item label="电话" prop="phone">
          <el-input v-model="form.phone" placeholder="联系电话" maxlength="11" />
        </el-form-item>
      </el-form>
    </FormDrawer>

    <!-- 查看抽屉:基本信息 + 跟进记录时间线 -->
    <el-drawer v-model="viewVisible" title="招商详情" size="520">
      <el-descriptions :column="1" border>
        <el-descriptions-item label="企业">{{ current.company }}</el-descriptions-item>
        <el-descriptions-item label="推荐人">{{ current.recommender }}</el-descriptions-item>
        <el-descriptions-item label="招商阶段">
          <DictTag :value="current.stage" :map="stageMap" />
        </el-descriptions-item>
        <el-descriptions-item label="联系人">{{ current.contact }}</el-descriptions-item>
        <el-descriptions-item label="电话">{{ current.phone }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <DictTag :value="current.status" :map="statusMap" />
        </el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ current.createTime }}</el-descriptions-item>
      </el-descriptions>

      <h4 class="timeline-title">跟进记录</h4>
      <el-timeline v-if="current.records && current.records.length">
        <el-timeline-item
          v-for="(rec, idx) in current.records"
          :key="idx"
          :timestamp="rec.time"
          placement="top"
          type="primary"
        >
          {{ rec.content }}
        </el-timeline-item>
      </el-timeline>
      <el-empty v-else description="暂无跟进记录" :image-size="80" />
    </el-drawer>
  </PageContainer>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { Plus, Edit, Delete, Download, View, Check, Promotion } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// useCrud 接管 invites 资源的查询/分页/增删改
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('invites', {
  keywordFields: ['company', 'recommender'],
  defaultQuery: { keyword: '', stage: '' }
})

// 招商阶段映射(DictTag 自定义 map)
const stageMap = {
  talking: { label: '在谈', type: 'info' },
  signed: { label: '签约', type: 'warning' },
  settled: { label: '入驻', type: 'success' }
}
// 入驻审核状态映射
const statusMap = {
  pending: { label: '待审核', type: 'warning' },
  approved: { label: '已入驻', type: 'success' }
}
// 阶段推进链:在谈 → 签约 → 入驻
const stageFlow = {
  talking: { next: 'signed', nextName: '签约' },
  signed: { next: 'settled', nextName: '入驻' }
}

// 搜索字段:关键词 + 阶段
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '企业/推荐人' },
  { prop: 'stage', label: '招商阶段', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '在谈', value: 'talking' },
    { label: '签约', value: 'signed' },
    { label: '入驻', value: 'settled' }
  ] }
]

// ===== 新增/编辑表单 =====
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, company: '', recommender: '', stage: 'talking', stageName: '在谈',
  contact: '', phone: '', records: [], status: 'pending'
})
const form = reactive(emptyForm())

// 表单校验规则
const rules = {
  company: [{ required: true, message: '请输入企业名称', trigger: 'blur' }],
  recommender: [{ required: true, message: '请输入推荐人', trigger: 'blur' }],
  contact: [{ required: true, message: '请输入联系人', trigger: 'blur' }],
  phone: [
    { required: true, message: '请输入联系电话', trigger: 'blur' },
    { pattern: /^1\d{10}$/, message: '手机号格式不正确', trigger: 'blur' }
  ]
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
    await save({ ...form })
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

// ===== 查看详情 =====
const viewVisible = ref(false)
const current = reactive(emptyForm())
function openView(row) {
  Object.assign(current, emptyForm(), row)
  viewVisible.value = true
}

// 当前时间字符串(用于跟进记录时间戳)
function nowStr() {
  return new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
}

// ===== 推进阶段:talking → signed → settled,并追加跟进记录 =====
async function advanceStage(row) {
  const step = stageFlow[row.stage]
  if (!step) return
  const records = [
    ...(row.records || []),
    { time: nowStr(), content: '招商阶段推进至「' + step.nextName + '」' }
  ]
  await update(row.id, { ...row, stage: step.next, stageName: step.nextName, records })
  ElMessage.success('已推进至「' + step.nextName + '」阶段')
}

// ===== 审核入驻申请:入驻阶段生成入驻通知书 =====
function approveSettle(row) {
  ElMessageBox.confirm('确认通过「' + row.company + '」的入驻申请,并生成入驻通知书?', '入驻审核', {
    type: 'warning', confirmButtonText: '通过', cancelButtonText: '取消'
  }).then(async () => {
    const records = [
      ...(row.records || []),
      { time: nowStr(), content: '入驻申请审核通过,已生成《入驻通知书》' }
    ]
    await update(row.id, { ...row, status: 'approved', records })
    ElMessage.success('审核通过,《入驻通知书》已生成(演示)')
  }).catch(() => {})
}

// ===== CSV 导出当前页 =====
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('以商招商', list.value.map((r) => ({
    企业: r.company,
    推荐人: r.recommender,
    招商阶段: r.stageName,
    联系人: r.contact,
    电话: r.phone,
    状态: statusMap[r.status]?.label || r.status,
    创建时间: r.createTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>

<style scoped>
.timeline-title {
  margin: 24px 0 16px;
  font-size: 15px;
  color: var(--legal-primary);
}
</style>
