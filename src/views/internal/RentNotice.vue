<template>
  <PageContainer title="租金催缴" subtitle="导入合同自动生成租金/物业费时间表，含水电杂费账单、推送催缴、缴费跟踪">
    <template #actions>
      <el-button :icon="DocumentCopy" plain @click="openContractDialog">导入合同自动生成</el-button>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增账单</el-button>
    </template>

    <!-- 统计概览 -->
    <div class="stat-row">
      <div class="stat-card">
        <div class="stat-label">通知单总数</div>
        <div class="stat-value">{{ total }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">待推送</div>
        <div class="stat-value warning">{{ pendingCount }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">已推送</div>
        <div class="stat-value primary">{{ sentCount }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">已缴费</div>
        <div class="stat-value success">{{ paidCount }}</div>
      </div>
    </div>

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
        <el-button type="primary" plain :icon="Promotion" :disabled="!selection.length" @click="batchPush">
          批量推送
        </el-button>
        <el-button :icon="Download" plain @click="onExport">导出</el-button>
        <el-button type="danger" plain :icon="Delete" :disabled="!selection.length" @click="batchRemove">
          批量删除
        </el-button>
      </template>

      <el-table-column prop="noticeNo" label="通知单号" width="180" />
      <el-table-column prop="contractNo" label="关联合同" width="130" align="center">
        <template #default="{ row }">
          <el-tag v-if="row.contractNo" type="info" size="small" effect="plain">{{ row.contractNo }}</el-tag>
          <span v-else class="text-placeholder">—</span>
        </template>
      </el-table-column>
      <el-table-column prop="company" label="入驻机构" min-width="160" show-overflow-tooltip />
      <el-table-column prop="room" label="房间" width="90" align="center" />
      <el-table-column prop="type" label="类型" width="120" align="center">
        <template #default="{ row }"><DictTag :value="row.type" :map="typeMap" /></template>
      </el-table-column>
      <el-table-column prop="amount" label="金额" width="130" align="right" sortable>
        <template #default="{ row }">
          <span style="font-weight: 600; color: var(--legal-primary)">{{ formatMoney(row.amount) }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="dueDate" label="缴费期限" width="120" align="center">
        <template #default="{ row }">
          <span :style="{ color: isOverdue(row) ? 'var(--el-color-danger)' : '' }">{{ row.dueDate }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="pushStatus" label="推送状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.pushStatus" :map="pushStatusMap" /></template>
      </el-table-column>
      <el-table-column prop="status" label="缴费状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" :map="statusMap" /></template>
      </el-table-column>
      <el-table-column label="操作" width="240" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="Promotion" :disabled="row.pushStatus === 'sent'" @click="pushOne(row)">
            推送
          </el-button>
          <el-button link type="success" :icon="Check" :disabled="row.status === '已缴'" @click="markPaid(row)">
            标记已缴
          </el-button>
          <el-button link type="info" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.noticeNo)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑通知单' : '生成通知单'"
      :submitting="submitting"
      @submit="handleSubmit"
      size="600px"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="入驻机构" prop="company">
          <el-input v-model="form.company" placeholder="请输入机构名称" />
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="房间" prop="room">
              <el-input v-model="form.room" placeholder="如 101室" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="通知类型" prop="type">
              <el-select v-model="form.type" placeholder="请选择" style="width: 100%">
                <el-option v-for="t in typeList" :key="t" :label="t" :value="t" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="金额(元)" prop="amount">
              <el-input-number v-model="form.amount" :min="0" :step="500" :precision="2" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="账期" prop="period">
              <el-date-picker v-model="form.period" type="month" value-format="YYYY-MM" placeholder="选择账期" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="缴费期限" prop="dueDate">
          <el-date-picker v-model="form.dueDate" type="date" value-format="YYYY-MM-DD" placeholder="选择缴费期限" style="width: 100%" />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="选填，如催缴次数说明" />
        </el-form-item>
      </el-form>
    </FormDrawer>

    <!-- 合同导入 + 自动生成租金时间表 -->
    <el-dialog
      v-model="contractDialogVisible"
      title="导入合同自动生成租金缴费时间表"
      width="980px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <el-steps :active="currentStep" finish-status="success" simple style="margin-bottom: 20px">
        <el-step title="选择合同" :icon="Document" />
        <el-step title="配置生成参数" :icon="Setting" />
        <el-step title="预览时间表" :icon="View" />
        <el-step title="确认生成" :icon="Check" />
      </el-steps>

      <!-- 步骤1: 选择合同 -->
      <div v-if="currentStep === 0" class="step-content">
        <div class="step-tip">
          <el-icon><InfoFilled /></el-icon>
          从入驻单位合同库选择需要生成租金时间表的合同(可多选),系统将根据合同的"租期 × 付款周期"自动计算每期应缴金额
        </div>
        <div class="upload-zone">
          <el-upload
            :show-file-list="false"
            :auto-upload="false"
            accept=".pdf,.doc,.docx"
            :on-change="onUploadContract"
          >
            <el-button :icon="Upload" type="primary" plain>上传合同文件 (PDF / Word)</el-button>
          </el-upload>
          <span class="upload-tip">或直接从已录入合同中选择(下表)</span>
        </div>
        <el-table
          ref="contractTableRef"
          :data="contractList"
          border
          stripe
          height="380"
          @selection-change="onContractSelectionChange"
        >
          <el-table-column type="selection" width="50" />
          <el-table-column prop="contractNo" label="合同编号" width="130" />
          <el-table-column prop="company" label="入驻单位" min-width="200" show-overflow-tooltip />
          <el-table-column prop="room" label="房间" width="80" align="center" />
          <el-table-column prop="area" label="面积(㎡)" width="90" align="center" />
          <el-table-column label="租期" width="200" align="center">
            <template #default="{ row }">
              {{ row.startDate }} ~ {{ row.endDate }}
            </template>
          </el-table-column>
          <el-table-column label="月租金" width="100" align="right">
            <template #default="{ row }">{{ formatMoney(row.monthlyRent) }}</template>
          </el-table-column>
          <el-table-column label="付款周期" width="90" align="center">
            <template #default="{ row }">
              <el-tag size="small">{{ cycleLabelOf(row.paymentCycle) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="已生成" width="80" align="center">
            <template #default="{ row }">
              <el-tag v-if="row.noticeGenerated" type="success" size="small">是</el-tag>
              <el-tag v-else type="info" size="small">否</el-tag>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- 步骤2: 配置生成参数 -->
      <div v-if="currentStep === 1" class="step-content">
        <el-form :model="genConfig" label-width="160px">
          <el-form-item label="生成类型">
            <el-radio-group v-model="genConfig.type">
              <el-radio value="both">租金 + 物业费</el-radio>
              <el-radio value="rent">仅租金</el-radio>
              <el-radio value="property">仅物业费</el-radio>
            </el-radio-group>
            <div class="form-tip">两种类型分别生成独立通知单,可单独推送和缴纳</div>
          </el-form-item>
          <el-form-item label="缴费期限提前">
            <el-input-number v-model="genConfig.dueOffsetDays" :min="0" :max="30" />
            <span class="inline-tip">天 (账期开始前 {{ genConfig.dueOffsetDays }} 天为缴费截止日)</span>
          </el-form-item>
          <el-form-item label="是否包含已过期账期">
            <el-switch v-model="genConfig.includeOverdue" />
            <div class="form-tip">关闭后只生成未来期的通知单,适用于新合同;开启则补齐历史欠费</div>
          </el-form-item>
          <el-form-item label="跳过已生成的合同">
            <el-switch v-model="genConfig.skipGenerated" />
            <div class="form-tip">开启后,标记为"已生成"的合同将被自动剔除,避免重复生成</div>
          </el-form-item>
        </el-form>
        <el-divider />
        <div class="summary-grid">
          <div class="summary-card" v-for="c in effectiveContracts" :key="c.id">
            <div class="summary-name">{{ c.company }}</div>
            <div class="summary-meta">
              <span>合同 {{ c.contractNo }}</span>
              <el-tag size="small">{{ cycleLabelOf(c.paymentCycle) }}</el-tag>
            </div>
            <div class="summary-data">
              <span>共 {{ summarize(c).totalPeriods }} 期</span>
              <span>每期 {{ formatMoney(summarize(c).perPeriodTotal) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 步骤3: 预览时间表 -->
      <div v-if="currentStep === 2" class="step-content">
        <div class="preview-stat">
          <div class="stat-pill">
            <span class="pill-label">合同数</span>
            <span class="pill-value">{{ effectiveContracts.length }}</span>
          </div>
          <div class="stat-pill">
            <span class="pill-label">通知单数</span>
            <span class="pill-value">{{ previewSchedule.length }}</span>
          </div>
          <div class="stat-pill primary">
            <span class="pill-label">总金额</span>
            <span class="pill-value">{{ formatMoney(previewTotalAmount) }}</span>
          </div>
          <div class="stat-pill warning">
            <span class="pill-label">逾期</span>
            <span class="pill-value">{{ previewOverdueCount }}</span>
          </div>
        </div>
        <el-table :data="previewSchedule" border stripe height="380" size="small">
          <el-table-column type="index" label="#" width="55" align="center" />
          <el-table-column prop="company" label="入驻单位" min-width="160" show-overflow-tooltip />
          <el-table-column prop="room" label="房间" width="70" align="center" />
          <el-table-column label="期次" width="70" align="center">
            <template #default="{ row }">第 {{ row.periodIndex }} 期</template>
          </el-table-column>
          <el-table-column prop="period" label="账期" min-width="170" />
          <el-table-column prop="type" label="类型" width="100" align="center">
            <template #default="{ row }">
              <el-tag :type="row.type === '租金催缴' ? 'primary' : 'warning'" size="small">{{ row.type }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="amount" label="金额" width="120" align="right">
            <template #default="{ row }">
              <span style="font-weight: 600; color: var(--legal-primary)">{{ formatMoney(row.amount) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="dueDate" label="缴费截止" width="115" align="center">
            <template #default="{ row }">
              <span :style="{ color: isPreviewOverdue(row) ? 'var(--el-color-danger)' : '' }">{{ row.dueDate }}</span>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- 步骤4: 确认生成 -->
      <div v-if="currentStep === 3" class="step-content step-confirm">
        <el-result
          :icon="generating ? 'info' : 'success'"
          :title="generating ? '正在生成中...' : '生成完成'"
          :sub-title="generating
            ? '正在为 ' + effectiveContracts.length + ' 份合同生成 ' + previewSchedule.length + ' 张通知单'
            : '已成功生成 ' + generatedCount + ' 张租金催缴通知单,可在列表中查看'"
        >
          <template #extra>
            <div v-if="generating">
              <el-progress :percentage="generateProgress" :stroke-width="10" />
            </div>
            <div v-else class="generated-actions">
              <el-button type="primary" @click="closeContractDialog">完成</el-button>
              <el-button @click="resetWizard">继续生成其他合同</el-button>
            </div>
          </template>
        </el-result>
      </div>

      <template #footer>
        <div v-if="currentStep < 3" class="dialog-footer">
          <el-button v-if="currentStep > 0" @click="currentStep--">上一步</el-button>
          <el-button @click="contractDialogVisible = false">取消</el-button>
          <el-button
            v-if="currentStep < 2"
            type="primary"
            :disabled="!canGoNext"
            @click="goNext"
          >下一步</el-button>
          <el-button
            v-if="currentStep === 2"
            type="primary"
            :loading="generating"
            @click="executeGenerate"
          >确认生成 {{ previewSchedule.length }} 张通知单</el-button>
        </div>
      </template>
    </el-dialog>
  </PageContainer>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import {
  Plus, Edit, Delete, Download, Upload, Promotion, Check,
  Document, DocumentCopy, Setting, View, InfoFilled
} from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'
import { formatMoney } from '@/utils/format'
import { generateRentSchedule, getContractSummary, CYCLE_LABELS } from '@/utils/rentSchedule'
import request from '@/api/request'

const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('rentNotices', {
  keywordFields: ['company', 'room', 'noticeNo'],
  defaultQuery: { keyword: '', type: '', pushStatus: '', status: '' }
})

const typeList = ['租金催缴', '物业费催缴', '水费催缴', '电费催缴']
const typeMap = {
  租金催缴: { label: '租金催缴', type: 'primary' },
  物业费催缴: { label: '物业费催缴', type: 'warning' },
  水费催缴: { label: '水费催缴', type: 'success' },
  电费催缴: { label: '电费催缴', type: 'danger' }
}
const pushStatusMap = {
  pending: { label: '待推送', type: 'info' },
  sent: { label: '已推送', type: 'success' },
  failed: { label: '推送失败', type: 'danger' }
}
const statusMap = {
  未读: { label: '未读', type: 'danger' },
  已读: { label: '已读', type: 'warning' },
  已缴: { label: '已缴', type: 'success' }
}

// 统计：基于当前页数据
const pendingCount = computed(() => list.value.filter((r) => r.pushStatus === 'pending').length)
const sentCount = computed(() => list.value.filter((r) => r.pushStatus === 'sent').length)
const paidCount = computed(() => list.value.filter((r) => r.status === '已缴').length)

const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '机构/房间/单号' },
  { prop: 'type', label: '通知类型', type: 'select', options: [
    { label: '全部', value: '' }, ...typeList.map((t) => ({ label: t, value: t }))
  ] },
  { prop: 'pushStatus', label: '推送状态', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '待推送', value: 'pending' },
    { label: '已推送', value: 'sent' },
    { label: '推送失败', value: 'failed' }
  ] },
  { prop: 'status', label: '缴费状态', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '未读', value: '未读' },
    { label: '已读', value: '已读' },
    { label: '已缴', value: '已缴' }
  ] }
]

const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, noticeNo: '', company: '', room: '', type: '租金催缴',
  amount: 5000, period: '', dueDate: '', noticeDate: '', status: '未读',
  pushStatus: 'pending', pushTime: '', remark: ''
})
const form = reactive(emptyForm())

const rules = {
  company: [{ required: true, message: '请输入机构名称', trigger: 'blur' }],
  room: [{ required: true, message: '请输入房间号', trigger: 'blur' }],
  type: [{ required: true, message: '请选择通知类型', trigger: 'change' }],
  amount: [{ required: true, message: '请输入金额', trigger: 'blur' }],
  period: [{ required: true, message: '请选择账期', trigger: 'change' }],
  dueDate: [{ required: true, message: '请选择缴费期限', trigger: 'change' }]
}

function todayStr() {
  const d = new Date()
  const p = (n) => (n < 10 ? '0' + n : '' + n)
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
}
function genNoticeNo() {
  return 'RN' + todayStr().replace(/-/g, '') + Math.floor(Math.random() * 900 + 100)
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
    if (!form.id) {
      form.noticeNo = genNoticeNo()
      form.noticeDate = todayStr()
    }
    await save({ ...form })
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

function isOverdue(row) {
  return row.status !== '已缴' && row.dueDate && new Date(row.dueDate) < new Date()
}

// 推送单张到小程序
function pushOne(row) {
  const p = (n) => (n < 10 ? '0' + n : '' + n)
  const d = new Date()
  const pushTime = todayStr() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes())
  update(row.id, { ...row, pushStatus: 'sent', pushTime })
  ElMessage.success('已向「' + row.company + '」推送' + row.type + '通知单（演示，小程序端可查收）')
}

// 批量推送
function batchPush() {
  const targets = selection.value.filter((r) => r.pushStatus !== 'sent')
  if (!targets.length) {
    ElMessage.warning('选中项均已推送')
    return
  }
  const p = (n) => (n < 10 ? '0' + n : '' + n)
  const d = new Date()
  const pushTime = todayStr() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes())
  Promise.all(targets.map((r) => update(r.id, { ...r, pushStatus: 'sent', pushTime })))
  ElMessage.success('已批量推送 ' + targets.length + ' 张通知单到入驻机构（演示）')
}

function markPaid(row) {
  update(row.id, { ...row, status: '已缴' })
  ElMessage.success('已标记「' + row.company + '」' + row.type + '为已缴')
}

// ===== 合同导入 + 自动生成时间表 =====
const contractDialogVisible = ref(false)
const currentStep = ref(0)
const contractList = ref([])
const selectedContracts = ref([])
const contractTableRef = ref()
const generating = ref(false)
const generateProgress = ref(0)
const generatedCount = ref(0)

const genConfig = reactive({
  type: 'both',           // both / rent / property
  dueOffsetDays: 5,
  includeOverdue: true,
  skipGenerated: true
})

// 实际参与生成的合同(根据 skipGenerated 过滤)
const effectiveContracts = computed(() => {
  if (!genConfig.skipGenerated) return selectedContracts.value
  return selectedContracts.value.filter((c) => !c.noticeGenerated)
})

// 预览时间表
const previewSchedule = computed(() => {
  const all = []
  effectiveContracts.value.forEach((c) => {
    const sch = generateRentSchedule(c, {
      type: genConfig.type,
      dueOffsetDays: genConfig.dueOffsetDays,
      includeOverdue: genConfig.includeOverdue
    })
    all.push(...sch)
  })
  return all
})

const previewTotalAmount = computed(() =>
  previewSchedule.value.reduce((sum, r) => sum + r.amount, 0)
)

const previewOverdueCount = computed(() =>
  previewSchedule.value.filter((r) => isPreviewOverdue(r)).length
)

function isPreviewOverdue(row) {
  return row.dueDate && new Date(row.dueDate) < new Date()
}

const canGoNext = computed(() => {
  if (currentStep.value === 0) return selectedContracts.value.length > 0
  if (currentStep.value === 1) return effectiveContracts.value.length > 0
  return true
})

function cycleLabelOf(cycle) {
  return CYCLE_LABELS[cycle] || cycle
}

function summarize(c) {
  return getContractSummary(c)
}

function onContractSelectionChange(rows) {
  selectedContracts.value = rows
}

async function loadContracts() {
  try {
    const res = await request.get('/contracts', { params: { pageSize: 100 } })
    contractList.value = res.rows || []
  } catch (e) {
    contractList.value = []
  }
}

function openContractDialog() {
  currentStep.value = 0
  selectedContracts.value = []
  generatedCount.value = 0
  generateProgress.value = 0
  contractDialogVisible.value = true
  loadContracts()
}

function onUploadContract(file) {
  // 验证文件类型
  const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase()
  if (!['.pdf', '.doc', '.docx'].includes(ext)) {
    ElMessage.error('仅支持 PDF 和 Word 格式的合同文件')
    return
  }

  // 演示:模拟从合同文件 OCR/解析出关键信息,生成 1-3 份新合同记录
  const count = Math.floor(Math.random() * 3) + 1
  const fakeNew = Array.from({ length: count }, (_, i) => ({
    id: Date.now() + i + 1,
    contractNo: 'HT' + new Date().getFullYear() + String(Math.floor(Math.random() * 9000 + 1000)),
    company: '从「' + file.name + '」识别·' + ['安徽某律所', '某法律服务公司', '某司法鉴定中心'][i % 3],
    room: String.fromCharCode(65 + Math.floor(Math.random() * 4)) + (301 + i * 10 + Math.floor(Math.random() * 9)),
    area: 80 + Math.floor(Math.random() * 200),
    startDate: todayStr(),
    endDate: addYearStr(2 + Math.floor(Math.random() * 3)),
    monthlyRent: 6000 + Math.floor(Math.random() * 15000),
    monthlyProperty: 800 + Math.floor(Math.random() * 2000),
    paymentCycle: ['monthly', 'quarterly', 'semiAnnual', 'annual'][Math.floor(Math.random() * 4)],
    contactPerson: '识别联系人' + (i + 1),
    phone: '138' + String(Math.floor(Math.random() * 100000000)).padStart(8, '0'),
    status: 'active',
    noticeGenerated: false,
    createTime: todayStr()
  }))

  contractList.value = [...fakeNew, ...contractList.value]
  ElMessage.success('已识别「' + file.name + '」关键信息,解析出 ' + count + ' 份合同记录(演示,生产环境对接 OCR 服务)')
}

function addYearStr(n) {
  const d = new Date()
  d.setFullYear(d.getFullYear() + n)
  const p = (x) => (x < 10 ? '0' + x : '' + x)
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
}

function goNext() {
  if (!canGoNext.value) return
  currentStep.value++
}

async function executeGenerate() {
  if (!previewSchedule.value.length) {
    ElMessage.warning('没有可生成的通知单')
    return
  }

  // 二次确认
  await ElMessageBox.confirm(
    '将为 ' + effectiveContracts.value.length + ' 份合同生成 ' +
    previewSchedule.value.length + ' 张通知单,总金额 ' +
    formatMoney(previewTotalAmount.value) + ',是否确认?',
    '确认生成',
    { confirmButtonText: '确认生成', cancelButtonText: '再看看', type: 'warning' }
  )

  currentStep.value = 3
  generating.value = true
  generateProgress.value = 0
  generatedCount.value = 0

  // 批量创建通知单(分批进度更新)
  const items = previewSchedule.value
  const total = items.length
  const dateNum = todayStr().replace(/-/g, '')

  for (let i = 0; i < total; i++) {
    const item = items[i]
    const noticeNo = 'RN' + dateNum + '-' + String(item.contractId).padStart(2, '0') + '-' + String(item.periodIndex).padStart(2, '0') + (item.type === '租金催缴' ? 'R' : 'P')
    try {
      await save({ ...item, noticeNo })
      generatedCount.value++
    } catch (e) {
      // 单条失败不阻断整体
    }
    generateProgress.value = Math.round(((i + 1) / total) * 100)
  }

  // 标记合同为"已生成"
  for (const c of effectiveContracts.value) {
    try {
      await request.put('/contracts/' + c.id, { ...c, noticeGenerated: true })
    } catch (e) {
      // ignore
    }
  }

  generating.value = false
  ElMessage.success('已成功生成 ' + generatedCount.value + ' 张租金催缴通知单')
  await fetchList()
}

function closeContractDialog() {
  contractDialogVisible.value = false
}

function resetWizard() {
  currentStep.value = 0
  selectedContracts.value = []
  generatedCount.value = 0
  generateProgress.value = 0
  loadContracts()
}

onMounted(() => {
  // 预加载合同数据,避免首次打开抽屉时空白
})

function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('租金催缴通知单', list.value.map((r) => ({
    通知单号: r.noticeNo, 入驻机构: r.company, 房间: r.room, 类型: r.type,
    金额: r.amount, 账期: r.period, 缴费期限: r.dueDate,
    推送状态: pushStatusMap[r.pushStatus]?.label, 缴费状态: r.status
  })))
  ElMessage.success('已导出当前页数据')
}
</script>

<style scoped>
.stat-row {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
}
.stat-card {
  flex: 1;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  padding: 16px 20px;
}
.stat-label {
  font-size: 13px;
  color: var(--el-text-color-secondary);
  margin-bottom: 8px;
}
.stat-value {
  font-size: 26px;
  font-weight: 700;
  color: var(--el-text-color-primary);
}
.stat-value.warning { color: var(--el-color-warning); }
.stat-value.primary { color: var(--legal-primary, var(--el-color-primary)); }
.stat-value.success { color: var(--el-color-success); }
.text-placeholder {
  color: var(--el-text-color-placeholder);
  font-size: 13px;
}

/* ===== 合同导入对话框 ===== */
.step-content {
  min-height: 440px;
  padding: 8px 4px;
}
.step-tip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  background: #ecf5ff;
  border-radius: 4px;
  color: #409EFF;
  font-size: 13px;
  margin-bottom: 14px;
}
.upload-zone {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
  padding: 12px;
  background: #fafafa;
  border-radius: 6px;
}
.upload-tip {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
.form-tip {
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  line-height: 1.5;
}
.inline-tip {
  margin-left: 12px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.summary-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  margin-top: 8px;
}
.summary-card {
  padding: 12px 16px;
  background: linear-gradient(135deg, #fafbff 0%, #eef2fb 100%);
  border-left: 3px solid var(--legal-primary, #1A3A6E);
  border-radius: 6px;
}
.summary-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  margin-bottom: 6px;
}
.summary-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-bottom: 6px;
}
.summary-data {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: var(--el-text-color-regular);
}
.preview-stat {
  display: flex;
  gap: 12px;
  margin-bottom: 14px;
}
.stat-pill {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px;
  background: #f5f7fa;
  border-radius: 6px;
}
.stat-pill.primary {
  background: linear-gradient(135deg, #fdf8e9 0%, #faf0c9 100%);
}
.stat-pill.warning {
  background: linear-gradient(135deg, #fdf6ec 0%, #faecd8 100%);
}
.pill-label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-bottom: 4px;
}
.pill-value {
  font-size: 22px;
  font-weight: 700;
  color: var(--el-text-color-primary);
}
.step-confirm {
  display: flex;
  align-items: center;
  justify-content: center;
}
.generated-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
}
.dialog-footer {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}
</style>
