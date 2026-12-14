<template>
  <PageContainer title="日志管理" subtitle="操作日志 / 系统日志 / 异常日志的查询与清理">
    <!-- 搜索栏:关键词(用户/动作/模块) + 类型 + 状态 + 时间范围 -->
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
      <!-- 表格上方工具栏:批量清理 + 导出(本页只读,无新增) -->
      <template #toolbar>
        <el-button type="danger" plain :icon="Delete" :disabled="!selection.length" @click="batchRemove">
          批量清理
        </el-button>
        <el-button :icon="Download" plain @click="onExport">导出</el-button>
      </template>

      <!-- 类型:typeName 用 DictTag 渲染(按 type 着色) -->
      <el-table-column prop="typeName" label="类型" width="110" align="center">
        <template #default="{ row }"><DictTag :value="row.type" :map="typeMap" /></template>
      </el-table-column>
      <el-table-column prop="user" label="操作用户" width="120" align="center" />
      <el-table-column prop="action" label="动作" width="120" align="center" />
      <el-table-column prop="module" label="模块" width="130" align="center" />
      <el-table-column prop="ip" label="IP 地址" width="140" align="center" />
      <!-- 状态:success/error 用 DictTag -->
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" :map="statusMap" /></template>
      </el-table-column>
      <el-table-column prop="detail" label="详情" min-width="200" show-overflow-tooltip />
      <el-table-column prop="createTime" label="时间" width="170" align="center" sortable />
      <el-table-column label="操作" width="160" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="View" @click="openView(row)">查看</el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, '日志 #' + row.id)">清理</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 详情抽屉:只读展示单条日志 -->
    <el-drawer v-model="viewVisible" :title="'日志详情 · #' + (current.id || '')" size="480px">
      <div v-if="current.id" class="detail-wrap">
        <el-descriptions :column="1" border size="small">
          <el-descriptions-item label="日志类型">
            <DictTag :value="current.type" :map="typeMap" />
          </el-descriptions-item>
          <el-descriptions-item label="操作用户">{{ current.user }}</el-descriptions-item>
          <el-descriptions-item label="动作">{{ current.action }}</el-descriptions-item>
          <el-descriptions-item label="模块">{{ current.module }}</el-descriptions-item>
          <el-descriptions-item label="IP 地址">{{ current.ip }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <DictTag :value="current.status" :map="statusMap" />
          </el-descriptions-item>
          <el-descriptions-item label="时间">{{ current.createTime }}</el-descriptions-item>
          <el-descriptions-item label="详情">{{ current.detail || '—' }}</el-descriptions-item>
        </el-descriptions>
      </div>
    </el-drawer>
  </PageContainer>
</template>

<script setup>
// 日志管理:操作/系统/异常日志查询。本页只读,仅保留清理(删除)+ 批量清理 + 导出 + 详情查看
import { ref, reactive } from 'vue'
import { View, Delete, Download } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// 日志资源 CRUD(本页只用列表/删除/批量删除)
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  remove, batchRemove, onSelectionChange
} = useCrud('logs', {
  keywordFields: ['user', 'action', 'module'],
  defaultQuery: { keyword: '', type: '', status: '', createTime: [] }
})

// 类型映射:operation/system/error → 标签文案与颜色(DictTag 内置无此键,需自定义)
const typeMap = {
  operation: { label: '操作日志', type: 'primary' },
  system: { label: '系统日志', type: 'info' },
  error: { label: '异常日志', type: 'danger' }
}
// 状态映射:success/error(DictTag 内置无 success/error 键)
const statusMap = {
  success: { label: '成功', type: 'success' },
  error: { label: '失败', type: 'danger' }
}

// 搜索栏字段:关键词 + 类型 + 状态 + 时间范围
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '用户/动作/模块' },
  { prop: 'type', label: '类型', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '操作日志', value: 'operation' },
    { label: '系统日志', value: 'system' },
    { label: '异常日志', value: 'error' }
  ] },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '成功', value: 'success' },
    { label: '失败', value: 'error' }
  ] },
  { prop: 'createTime', label: '时间范围', type: 'daterange' }
]

// ===== 查看详情 =====
const viewVisible = ref(false)
const current = reactive({
  id: null, type: '', typeName: '', user: '', action: '',
  module: '', ip: '', status: '', detail: '', createTime: ''
})
function openView(row) {
  Object.assign(current, row)
  viewVisible.value = true
}

// ===== CSV 导出当前页 =====
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('日志管理', list.value.map((r) => ({
    类型: r.typeName,
    操作用户: r.user,
    动作: r.action,
    模块: r.module,
    IP地址: r.ip,
    状态: statusMap[r.status]?.label || r.status,
    详情: r.detail,
    时间: r.createTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>

<style scoped>
.detail-wrap { padding-bottom: 16px; }
</style>
