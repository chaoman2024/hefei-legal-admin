<template>
  <PageContainer title="消息推送" subtitle="面向小程序用户群发系统通知 / 活动提醒，支持站内信、短信、指定人群与定时发送">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">新建推送</el-button>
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
        <el-button type="danger" plain :icon="Delete" :disabled="!selection.length" @click="batchRemove">批量删除</el-button>
        <el-button :icon="Download" plain @click="onExport">导出</el-button>
      </template>

      <el-table-column prop="msgNo" label="编号" width="90" />
      <el-table-column prop="title" label="标题" min-width="220" show-overflow-tooltip />
      <el-table-column prop="type" label="类型" width="90" align="center">
        <template #default="{ row }"><el-tag size="small" effect="plain">{{ row.type }}</el-tag></template>
      </el-table-column>
      <el-table-column prop="channel" label="渠道" width="120" align="center">
        <template #default="{ row }"><DictTag :value="row.channel" :map="channelMap" /></template>
      </el-table-column>
      <el-table-column prop="audience" label="接收对象" width="120" align="center">
        <template #default="{ row }">{{ row.audienceName }}</template>
      </el-table-column>
      <el-table-column label="送达 / 阅读" width="150" align="center">
        <template #default="{ row }">
          <div v-if="row.status === 'sent'">
            <span>{{ row.readCount }} / {{ row.totalCount }}</span>
            <el-progress :percentage="readPercent(row)" :stroke-width="6" :show-text="false" :color="legalGold" />
          </div>
          <span v-else class="text-mini">—</span>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" :map="statusMap" /></template>
      </el-table-column>
      <el-table-column label="操作" width="220" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="View" @click="openDetail(row)">详情</el-button>
          <el-button v-if="row.status === 'draft' || row.status === 'scheduled'" link type="success" :icon="Promotion" @click="sendNow(row)">立即发送</el-button>
          <el-button v-if="row.status === 'draft'" link type="warning" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button v-if="row.status === 'scheduled'" link type="info" :icon="CloseBold" @click="cancelSend(row)">取消</el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.title)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 详情 -->
    <el-drawer v-model="detailVisible" title="推送详情" size="600px">
      <div v-if="current" class="detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="编号">{{ current.msgNo }}</el-descriptions-item>
          <el-descriptions-item label="类型">{{ current.type }}</el-descriptions-item>
          <el-descriptions-item label="标题" :span="2">{{ current.title }}</el-descriptions-item>
          <el-descriptions-item label="内容" :span="2">{{ current.content }}</el-descriptions-item>
          <el-descriptions-item label="发送渠道">{{ current.channelName }}</el-descriptions-item>
          <el-descriptions-item label="接收对象">{{ current.audienceName }}</el-descriptions-item>
          <el-descriptions-item v-if="current.audienceDetail" label="人群明细" :span="2">{{ current.audienceDetail }}</el-descriptions-item>
          <el-descriptions-item label="当前状态"><DictTag :value="current.status" :map="statusMap" /></el-descriptions-item>
          <el-descriptions-item label="发送方式">{{ current.sendType === 'scheduled' ? '定时发送' : '立即发送' }}</el-descriptions-item>
          <el-descriptions-item v-if="current.scheduledTime" label="定时时间" :span="2">{{ current.scheduledTime }}</el-descriptions-item>
          <el-descriptions-item v-if="current.status === 'sent'" label="送达人数">{{ current.totalCount }}</el-descriptions-item>
          <el-descriptions-item v-if="current.status === 'sent'" label="阅读人数">{{ current.readCount }}（{{ readPercent(current) }}%）</el-descriptions-item>
          <el-descriptions-item v-if="current.sentTime" label="发送时间" :span="2">{{ current.sentTime }}</el-descriptions-item>
        </el-descriptions>

        <h4 class="section-title">操作记录</h4>
        <el-timeline v-if="(current.timeline || []).length">
          <el-timeline-item v-for="(log, idx) in current.timeline" :key="idx" :timestamp="log.time" placement="top">
            {{ log.text }}
          </el-timeline-item>
        </el-timeline>
        <el-empty v-else description="暂无操作记录" :image-size="80" />
      </div>
    </el-drawer>

    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑推送' : '新建推送'"
      :submitting="submitting"
      @submit="handleSubmit"
      size="600px"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="推送标题" maxlength="50" show-word-limit />
        </el-form-item>
        <el-form-item label="内容" prop="content">
          <el-input v-model="form.content" type="textarea" :rows="4" maxlength="500" show-word-limit placeholder="推送正文" />
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="类型" prop="type">
              <el-select v-model="form.type" style="width: 100%">
                <el-option v-for="t in typeList" :key="t" :label="t" :value="t" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="发送渠道" prop="channel">
              <el-select v-model="form.channel" style="width: 100%" @change="onChannelChange">
                <el-option label="站内信" value="system" />
                <el-option label="短信" value="sms" />
                <el-option label="站内信+短信" value="both" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="接收对象" prop="audience">
          <el-radio-group v-model="form.audience">
            <el-radio value="all">全体用户</el-radio>
            <el-radio value="role">指定角色</el-radio>
            <el-radio value="custom">自定义人群</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="form.audience !== 'all'" label="人群明细" prop="audienceDetail">
          <el-input v-model="form.audienceDetail" placeholder="如：企业用户,个人用户 / 近30天活跃用户" />
        </el-form-item>
        <el-form-item label="发送方式" prop="sendType">
          <el-radio-group v-model="form.sendType">
            <el-radio value="immediate">立即发送</el-radio>
            <el-radio value="scheduled">定时发送</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="form.sendType === 'scheduled'" label="定时时间" prop="scheduledTime">
          <el-date-picker v-model="form.scheduledTime" type="datetime" placeholder="选择发送时间"
            format="YYYY-MM-DD HH:mm" value-format="YYYY-MM-DD HH:mm" style="width: 100%" />
        </el-form-item>
        <el-alert type="info" :closable="false" show-icon>
          保存为草稿后可在列表手动发送；定时发送将按设定时间自动推送（演示环境为占位）。
        </el-alert>
      </el-form>
    </FormDrawer>
  </PageContainer>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { Plus, Edit, Delete, Download, View, Promotion, CloseBold } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('messages', {
  keywordFields: ['title', 'content', 'msgNo'],
  defaultQuery: { keyword: '', channel: '', status: '' }
})

const legalGold = '#C9A84C'
const typeList = ['通知', '活动', '提醒', '回访']
const channelMap = {
  system: { label: '站内信', type: 'primary' },
  sms: { label: '短信', type: 'warning' },
  both: { label: '站内信+短信', type: 'success' }
}
const statusMap = {
  draft: { label: '草稿', type: 'info' },
  scheduled: { label: '待发送', type: 'warning' },
  sent: { label: '已发送', type: 'success' },
  canceled: { label: '已取消', type: 'info' }
}
const channelNameMap = { system: '站内信', sms: '短信', both: '站内信+短信' }
const audienceNameMap = { all: '全体用户', role: '指定角色', custom: '自定义人群' }

const readPercent = (row) => row.totalCount ? Math.round((row.readCount / row.totalCount) * 100) : 0

const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '标题/内容/编号' },
  { prop: 'channel', label: '渠道', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '站内信', value: 'system' },
    { label: '短信', value: 'sms' },
    { label: '站内信+短信', value: 'both' }
  ] },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '草稿', value: 'draft' },
    { label: '待发送', value: 'scheduled' },
    { label: '已发送', value: 'sent' },
    { label: '已取消', value: 'canceled' }
  ] }
]

const drawerVisible = ref(false)
const detailVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const current = ref(null)
const emptyForm = () => ({
  id: null, msgNo: '', title: '', content: '', type: '通知',
  channel: 'system', channelName: '站内信', audience: 'all', audienceName: '全体用户',
  audienceDetail: '', status: 'draft', statusName: '草稿',
  sendType: 'immediate', scheduledTime: '', sentTime: '',
  totalCount: 0, readCount: 0, timeline: []
})
const form = reactive(emptyForm())

const rules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  content: [{ required: true, message: '请输入推送内容', trigger: 'blur' }],
  channel: [{ required: true, message: '请选择渠道', trigger: 'change' }],
  scheduledTime: [{ required: true, message: '请选择定时时间', trigger: 'change' }]
}

function nowStr() {
  const d = new Date()
  const p = (n) => (n < 10 ? '0' + n : '' + n)
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes())
}
function appendLog(row, text) {
  return [...(row.timeline || []), { time: nowStr(), text }]
}

function onChannelChange(v) {
  form.channelName = channelNameMap[v]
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
function openDetail(row) {
  current.value = row
  detailVisible.value = true
}

async function handleSubmit() {
  await formRef.value.validate()
  submitting.value = true
  try {
    // 同步派生字段;定时则进 scheduled,否则存草稿
    const scheduled = form.sendType === 'scheduled'
    const payload = {
      ...form,
      channelName: channelNameMap[form.channel],
      audienceName: audienceNameMap[form.audience],
      status: scheduled ? 'scheduled' : 'draft',
      statusName: scheduled ? '待发送' : '草稿'
    }
    const isNew = !form.id
    payload.timeline = appendLog(form, isNew ? '创建推送' + (scheduled ? '，定时 ' + form.scheduledTime : '（草稿）') : '编辑推送')
    await save(payload)
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

// 立即发送(草稿或待发送均可)→ 已发送,生成送达/阅读模拟数据
async function sendNow(row) {
  await ElMessageBox.confirm('确认立即发送「' + row.title + '」?发送后不可撤回。', '发送确认', {
    type: 'warning', confirmButtonText: '立即发送'
  })
  const totalCount = 1000 + Math.floor(Math.random() * 1500)
  await update(row.id, {
    ...row, status: 'sent', statusName: '已发送', sentTime: nowStr(),
    totalCount, readCount: 0,
    timeline: appendLog(row, '已发送,送达 ' + totalCount + ' 人(' + row.channelName + ')')
  })
  ElMessage.success('推送已发送')
}

// 待发送 → 取消
async function cancelSend(row) {
  await ElMessageBox.confirm('确认取消该定时推送?', '取消推送', { type: 'warning', confirmButtonText: '取消推送', cancelButtonText: '返回' })
  await update(row.id, {
    ...row, status: 'canceled', statusName: '已取消',
    timeline: appendLog(row, '已取消定时推送')
  })
  ElMessage.success('已取消')
}

function onExport() {
  const rows = list.value.map((r) => ({
    编号: r.msgNo, 标题: r.title, 类型: r.type, 渠道: r.channelName,
    接收对象: r.audienceName, 状态: statusMap[r.status]?.label || r.status,
    送达: r.totalCount, 阅读: r.readCount, 发送时间: r.sentTime || ''
  }))
  exportToCsv('消息推送_' + Date.now(), rows)
  ElMessage.success('已导出当前页 ' + rows.length + ' 条')
}
</script>

<style scoped>
.text-mini { font-size: 12px; color: var(--el-text-color-secondary); }
.detail { padding: 4px; }
.section-title { margin: 20px 0 12px; font-size: 15px; font-weight: 600; }
</style>
