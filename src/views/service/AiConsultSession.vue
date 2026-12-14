<template>
  <PageContainer title="AI 咨询会话" subtitle="查看小程序智览 AI 咨询的多轮对话记录，配置每用户咨询限次规则">
    <template #actions>
      <el-button type="primary" :icon="Setting" @click="openQuotaConfig">限次配置</el-button>
      <el-button :icon="Download" @click="exportCSV">导出 CSV</el-button>
    </template>

    <SearchForm :fields="searchFields" v-model="query" @search="search" />

    <DataTable
      :data="list"
      :loading="loading"
      :total="total"
      :page="page"
      :page-size="pageSize"
      @update:page="onPageChange"
      @update:pageSize="onPageSizeChange"
      @refresh="fetchList"
    >
      <el-table-column prop="sessionNo" label="会话编号" width="160" />
      <el-table-column prop="userName" label="用户" width="110" />
      <el-table-column prop="topic" label="咨询主题" min-width="200" show-overflow-tooltip />
      <el-table-column prop="messageCount" label="轮数" width="80" align="center">
        <template #default="{ row }">
          <el-tag size="small">{{ Math.floor(row.messageCount / 2) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="quotaUsed" label="耗用额度" width="100" align="center">
        <template #default="{ row }">
          <span class="quota-badge">{{ row.quotaUsed }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" :map="statusMap" /></template>
      </el-table-column>
      <el-table-column prop="startTime" label="开始时间" width="160" align="center">
        <template #default="{ row }">{{ formatDateTime(row.startTime) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="120" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="View" @click="openDetail(row)">详情</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 会话详情抽屉 -->
    <el-drawer v-model="detailVisible" title="会话详情" size="720px">
      <div v-if="current" class="detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="会话编号">{{ current.sessionNo }}</el-descriptions-item>
          <el-descriptions-item label="用户">{{ current.userName }}</el-descriptions-item>
          <el-descriptions-item label="咨询主题" :span="2">{{ current.topic }}</el-descriptions-item>
          <el-descriptions-item label="对话轮数">{{ Math.floor(current.messageCount / 2) }} 轮</el-descriptions-item>
          <el-descriptions-item label="消息总数">{{ current.messageCount }} 条</el-descriptions-item>
          <el-descriptions-item label="耗用额度">{{ current.quotaUsed }}</el-descriptions-item>
          <el-descriptions-item label="会话状态">
            <DictTag :value="current.status" :map="statusMap" />
          </el-descriptions-item>
          <el-descriptions-item label="开始时间">{{ formatDateTime(current.startTime) }}</el-descriptions-item>
          <el-descriptions-item label="结束时间">{{ current.endTime ? formatDateTime(current.endTime) : '—' }}</el-descriptions-item>
        </el-descriptions>

        <h4 class="section-title">对话记录</h4>
        <el-timeline class="dialog-timeline">
          <el-timeline-item
            v-for="(msg, idx) in current.messages"
            :key="idx"
            :timestamp="formatDateTime(msg.timestamp)"
            placement="top"
          >
            <el-card
              :class="['message-card', msg.role === 'user' ? 'user-message' : 'assistant-message']"
              shadow="hover"
            >
              <div class="message-header">
                <el-tag :type="msg.role === 'user' ? 'primary' : 'warning'" size="small">
                  {{ msg.role === 'user' ? '用户' : 'AI 助手' }}
                </el-tag>
              </div>
              <div class="message-content">{{ msg.content }}</div>
            </el-card>
          </el-timeline-item>
        </el-timeline>
      </div>
    </el-drawer>

    <!-- 限次配置对话框 -->
    <el-dialog v-model="quotaVisible" title="AI 咨询限次配置" width="520px">
      <el-form ref="quotaFormRef" :model="quotaForm" :rules="quotaRules" label-width="120px">
        <el-form-item label="每日咨询上限" prop="dailyLimit">
          <el-input-number v-model="quotaForm.dailyLimit" :min="1" :max="100" style="width: 100%" />
          <div class="form-tip">单个用户每天可发起的咨询次数</div>
        </el-form-item>
        <el-form-item label="每月咨询上限" prop="monthlyLimit">
          <el-input-number v-model="quotaForm.monthlyLimit" :min="1" :max="500" style="width: 100%" />
          <div class="form-tip">单个用户每月可发起的咨询次数</div>
        </el-form-item>
        <el-form-item label="超限提示语" prop="overLimitTip">
          <el-input
            v-model="quotaForm.overLimitTip"
            type="textarea"
            :rows="4"
            placeholder="当用户超出咨询限次时显示的提示文案"
            maxlength="200"
            show-word-limit
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="quotaVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitQuotaConfig">保存配置</el-button>
      </template>
    </el-dialog>
  </PageContainer>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { View, Setting, Download } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { formatDateTime } from '@/utils/format'
import request from '@/api/request'

const {
  list, loading, total, page, pageSize, query,
  fetchList, search, onPageChange, onPageSizeChange
} = useCrud('aiConsultSessions', {
  keywordFields: ['sessionNo', 'userName', 'topic'],
  defaultQuery: { keyword: '', status: '' }
})

const statusMap = {
  completed: { label: '已结束', type: 'success' },
  active: { label: '进行中', type: 'primary' },
  timeout: { label: '已超时', type: 'info' }
}

const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '会话编号/用户/主题' },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '已结束', value: 'completed' },
    { label: '进行中', value: 'active' },
    { label: '已超时', value: 'timeout' }
  ] }
]

const current = ref(null)
const detailVisible = ref(false)
const quotaVisible = ref(false)
const submitting = ref(false)
const quotaFormRef = ref()

const quotaForm = reactive({
  dailyLimit: 10,
  monthlyLimit: 50,
  overLimitTip: '您今日的 AI 咨询次数已用完，请明天再来或联系人工客服。感谢您的理解与支持！'
})

const quotaRules = {
  dailyLimit: [{ required: true, message: '请输入每日咨询上限', trigger: 'blur' }],
  monthlyLimit: [{ required: true, message: '请输入每月咨询上限', trigger: 'blur' }],
  overLimitTip: [{ required: true, message: '请输入超限提示语', trigger: 'blur' }]
}

function openDetail(row) {
  current.value = row
  detailVisible.value = true
}

function openQuotaConfig() {
  quotaVisible.value = true
}

async function submitQuotaConfig() {
  await quotaFormRef.value.validate()
  submitting.value = true
  try {
    await request.put('/aiConsultQuota', quotaForm)
    ElMessage.success('限次配置已保存')
    quotaVisible.value = false
  } finally {
    submitting.value = false
  }
}

function exportCSV() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }

  const headers = ['会话编号', '用户', '咨询主题', '对话轮数', '耗用额度', '状态', '开始时间', '结束时间']
  const rows = list.value.map(row => [
    row.sessionNo,
    row.userName,
    row.topic,
    Math.floor(row.messageCount / 2),
    row.quotaUsed,
    row.statusName,
    formatDateTime(row.startTime),
    row.endTime ? formatDateTime(row.endTime) : '—'
  ])

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n')

  const blob = new Blob(['﻿' + csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = 'AI咨询会话_' + new Date().getTime() + '.csv'
  link.click()
  ElMessage.success('导出成功')
}
</script>

<style scoped>
.detail {
  padding: 4px;
}

.section-title {
  margin: 24px 0 16px;
  font-size: 15px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.dialog-timeline {
  padding-left: 8px;
}

.message-card {
  max-width: 90%;
  margin-bottom: 8px;
}

.user-message {
  background: #e3f2fd;
  border-left: 3px solid #2196f3;
}

.assistant-message {
  background: #fff9e6;
  border-left: 3px solid #ffc107;
}

.message-header {
  margin-bottom: 8px;
}

.message-content {
  white-space: pre-wrap;
  line-height: 1.6;
  color: var(--el-text-color-regular);
  font-size: 14px;
}

.quota-badge {
  display: inline-block;
  padding: 2px 8px;
  background: #f0f0f0;
  border-radius: 4px;
  font-weight: 500;
  color: var(--el-text-color-primary);
}

.form-tip {
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
