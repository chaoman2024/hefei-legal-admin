<template>
  <PageContainer title="申请记录" subtitle="查看企业对接申请,填写对接结果并导出记录">
    <template #actions>
      <el-button :icon="Download" plain @click="onExport">导出</el-button>
    </template>

    <!-- 搜索筛选:关键词(企业/联系人) + 状态 + 日期范围 -->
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
      </template>

      <el-table-column prop="appNo" label="申请号" width="160" align="center" />
      <el-table-column prop="company" label="企业" min-width="200" show-overflow-tooltip />
      <el-table-column prop="contact" label="联系人" width="100" align="center" />
      <el-table-column prop="phone" label="电话" width="140" align="center" />
      <el-table-column prop="intent" label="对接意向" min-width="180" show-overflow-tooltip />
      <el-table-column prop="status" label="状态" width="110" align="center">
        <template #default="{ row }"><DictTag :value="row.status" :map="statusMap" /></template>
      </el-table-column>
      <el-table-column prop="result" label="结果" min-width="200" show-overflow-tooltip>
        <template #default="{ row }">
          <span v-if="row.result">{{ row.result }}</span>
          <span v-else style="color: #b0b3bb">—</span>
        </template>
      </el-table-column>
      <el-table-column prop="createTime" label="申请时间" width="150" align="center" />
      <el-table-column label="操作" width="220" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="View" @click="openView(row)">查看</el-button>
          <el-button link type="success" :icon="Edit" @click="openResult(row)">填写结果</el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.company)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 填写对接结果抽屉:填 result 和 status -->
    <FormDrawer
      v-model="drawerVisible"
      title="填写对接结果"
      :size="520"
      :submitting="submitting"
      submit-text="保存结果"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="申请号">
          <el-input v-model="form.appNo" disabled />
        </el-form-item>
        <el-form-item label="企业">
          <el-input v-model="form.company" disabled />
        </el-form-item>
        <el-form-item label="对接意向">
          <el-input v-model="form.intent" type="textarea" :rows="2" disabled />
        </el-form-item>
        <el-form-item label="处理状态" prop="status">
          <el-select v-model="form.status" placeholder="请选择处理状态" style="width: 100%">
            <el-option label="待对接" value="pending" />
            <el-option label="对接中" value="processing" />
            <el-option label="已完成" value="completed" />
          </el-select>
        </el-form-item>
        <el-form-item label="对接结果" prop="result">
          <el-input
            v-model="form.result"
            type="textarea"
            :rows="4"
            placeholder="请填写对接处理结果与跟进说明"
            maxlength="300"
            show-word-limit
          />
        </el-form-item>
      </el-form>
    </FormDrawer>

    <!-- 查看详情抽屉:只读展示 -->
    <el-drawer v-model="viewVisible" title="申请详情" size="480px">
      <el-descriptions :column="1" border>
        <el-descriptions-item label="申请号">{{ current.appNo }}</el-descriptions-item>
        <el-descriptions-item label="企业">{{ current.company }}</el-descriptions-item>
        <el-descriptions-item label="联系人">{{ current.contact }}</el-descriptions-item>
        <el-descriptions-item label="电话">{{ current.phone }}</el-descriptions-item>
        <el-descriptions-item label="对接意向">{{ current.intent }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <DictTag :value="current.status" :map="statusMap" />
        </el-descriptions-item>
        <el-descriptions-item label="对接结果">{{ current.result || '暂未填写' }}</el-descriptions-item>
        <el-descriptions-item label="申请时间">{{ current.createTime }}</el-descriptions-item>
      </el-descriptions>
    </el-drawer>
  </PageContainer>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { Edit, Delete, Download, View } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// CRUD:资源名 applications -> GET /api/applications
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  update, remove, batchRemove, onSelectionChange
} = useCrud('applications', {
  keywordFields: ['company', 'contact'],
  defaultQuery: { keyword: '', status: '', createTime: [] }
})

// 状态字典映射(DictTag 自定义 map)
const statusMap = {
  pending: { text: '待对接', type: 'warning' },
  processing: { text: '对接中', type: 'primary' },
  completed: { text: '已完成', type: 'success' }
}

// 搜索栏字段:关键词 + 状态 + 日期范围
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '企业/联系人' },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '待对接', value: 'pending' },
    { label: '对接中', value: 'processing' },
    { label: '已完成', value: 'completed' }
  ] },
  { prop: 'createTime', label: '申请日期', type: 'daterange' }
]

// 填写结果表单
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, appNo: '', company: '', intent: '', status: 'pending', result: ''
})
const form = reactive(emptyForm())

// 校验规则
const rules = {
  status: [{ required: true, message: '请选择处理状态', trigger: 'change' }],
  result: [{ required: true, message: '请填写对接结果', trigger: 'blur' }]
}

// 打开填写结果抽屉
function openResult(row) {
  Object.assign(form, emptyForm(), {
    id: row.id, appNo: row.appNo, company: row.company,
    intent: row.intent, status: row.status || 'pending', result: row.result || ''
  })
  drawerVisible.value = true
}

// 提交对接结果(只更新 result 与 status)
async function handleSubmit() {
  await formRef.value.validate()
  submitting.value = true
  try {
    await update(form.id, { status: form.status, result: form.result })
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

// 查看详情
const viewVisible = ref(false)
const current = reactive(emptyForm())
function openView(row) {
  Object.assign(current, emptyForm(), row)
  viewVisible.value = true
}

// CSV 导出当前页
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('申请记录', list.value.map((r) => ({
    申请号: r.appNo, 企业: r.company, 联系人: r.contact, 电话: r.phone,
    对接意向: r.intent, 状态: statusMap[r.status]?.text || r.status,
    结果: r.result || '', 申请时间: r.createTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>
