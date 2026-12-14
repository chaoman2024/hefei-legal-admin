<template>
  <PageContainer title="案件委托" subtitle="线上一键委托，平台接收 → 审核 → 分派 → 跟进，全流程可追踪">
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
      <el-table-column prop="caseNo" label="委托编号" width="160" />
      <el-table-column prop="applicant" label="委托人" width="120" show-overflow-tooltip />
      <el-table-column prop="caseType" label="案件类型" width="110" align="center">
        <template #default="{ row }"><DictTag :value="row.caseType" :map="caseTypeMap" /></template>
      </el-table-column>
      <el-table-column prop="caseDesc" label="案情简述" min-width="220" show-overflow-tooltip />
      <el-table-column prop="assignedTo" label="承办" width="140" align="center">
        <template #default="{ row }">
          <span v-if="row.assignedTo">{{ row.assignedTo }}<br /><span class="text-mini">{{ row.assignedOrg }}</span></span>
          <span v-else class="text-mini">—</span>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="110" align="center">
        <template #default="{ row }"><DictTag :value="row.status" :map="statusMap" /></template>
      </el-table-column>
      <el-table-column prop="progress" label="进度" width="140" align="center">
        <template #default="{ row }">
          <el-progress :percentage="row.progress" :stroke-width="10" :color="progressColor" />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="240" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="View" @click="openDetail(row)">详情</el-button>
          <el-button v-if="row.status === 'pending'" link type="success" :icon="Select" @click="openReview(row)">审核</el-button>
          <el-button v-else-if="row.status === 'approved'" link type="warning" :icon="UserFilled" @click="openAssign(row)">分派</el-button>
          <el-button v-else-if="row.status === 'assigned' || row.status === 'processing'" link type="primary" :icon="Promotion" @click="openProgress(row)">跟进</el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.caseNo)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 详情 / 流程时间线 -->
    <el-drawer v-model="detailVisible" title="委托详情" size="640px">
      <div v-if="current" class="detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="委托编号">{{ current.caseNo }}</el-descriptions-item>
          <el-descriptions-item label="案件类型">{{ current.caseType }}</el-descriptions-item>
          <el-descriptions-item label="委托人">{{ current.applicant }}</el-descriptions-item>
          <el-descriptions-item label="联系电话">{{ current.phone }}</el-descriptions-item>
          <el-descriptions-item label="承办律师">{{ current.assignedTo || '—' }}</el-descriptions-item>
          <el-descriptions-item label="承办机构">{{ current.assignedOrg || '—' }}</el-descriptions-item>
          <el-descriptions-item label="当前状态">
            <DictTag :value="current.status" :map="statusMap" />
          </el-descriptions-item>
          <el-descriptions-item label="办理进度">{{ current.progress }}%</el-descriptions-item>
          <el-descriptions-item label="案情简述" :span="2">{{ current.caseDesc }}</el-descriptions-item>
          <el-descriptions-item label="附件材料" :span="2">{{ current.attachments || '无' }}</el-descriptions-item>
          <el-descriptions-item v-if="current.reviewRemark" label="审核意见" :span="2">{{ current.reviewRemark }}</el-descriptions-item>
        </el-descriptions>

        <h4 class="section-title">办理记录</h4>
        <el-timeline v-if="(current.progressLog || []).length">
          <el-timeline-item
            v-for="(log, idx) in current.progressLog"
            :key="idx"
            :timestamp="log.time"
            placement="top"
          >
            {{ log.text }}
          </el-timeline-item>
        </el-timeline>
        <el-empty v-else description="暂无办理记录" :image-size="80" />
      </div>
    </el-drawer>

    <!-- 审核 -->
    <el-dialog v-model="reviewVisible" title="审核委托" width="480px">
      <el-form label-width="80px">
        <el-form-item label="委托编号">{{ current?.caseNo }}</el-form-item>
        <el-form-item label="审核结果">
          <el-radio-group v-model="reviewForm.pass">
            <el-radio :value="true">通过</el-radio>
            <el-radio :value="false">驳回</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="审核意见">
          <el-input v-model="reviewForm.remark" type="textarea" :rows="3" placeholder="选填，驳回时建议填写原因" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="reviewVisible = false">取消</el-button>
        <el-button type="primary" @click="submitReview">确认</el-button>
      </template>
    </el-dialog>

    <!-- 分派 -->
    <el-dialog v-model="assignVisible" title="分派承办" width="480px">
      <el-form ref="assignFormRef" :model="assignForm" :rules="assignRules" label-width="90px">
        <el-form-item label="委托编号">{{ current?.caseNo }}</el-form-item>
        <el-form-item label="承办机构" prop="org">
          <el-select v-model="assignForm.org" placeholder="请选择机构" style="width: 100%">
            <el-option v-for="o in orgList" :key="o" :label="o" :value="o" />
          </el-select>
        </el-form-item>
        <el-form-item label="承办律师" prop="lawyer">
          <el-select v-model="assignForm.lawyer" placeholder="请选择律师" style="width: 100%">
            <el-option v-for="l in lawyerList" :key="l" :label="l" :value="l" />
          </el-select>
        </el-form-item>
        <el-form-item label="分派说明">
          <el-input v-model="assignForm.remark" type="textarea" :rows="2" placeholder="选填" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="assignVisible = false">取消</el-button>
        <el-button type="primary" @click="submitAssign">确认分派</el-button>
      </template>
    </el-dialog>

    <!-- 跟进进度 -->
    <el-dialog v-model="progressVisible" title="更新办理进度" width="480px">
      <el-form label-width="80px">
        <el-form-item label="委托编号">{{ current?.caseNo }}</el-form-item>
        <el-form-item label="进度">
          <el-slider v-model="progressForm.progress" :step="10" show-stops :marks="{ 0: '0', 50: '50', 100: '完成' }" />
        </el-form-item>
        <el-form-item label="进展说明">
          <el-input v-model="progressForm.text" type="textarea" :rows="3" placeholder="本次办理进展说明" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="progressVisible = false">取消</el-button>
        <el-button type="primary" @click="submitProgress">提交进展</el-button>
      </template>
    </el-dialog>
  </PageContainer>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { View, Delete, Select, UserFilled, Promotion } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'

const {
  list, loading, total, page, pageSize, query,
  fetchList, search, onPageChange, onPageSizeChange,
  update, remove
} = useCrud('caseDelegations', {
  keywordFields: ['caseNo', 'applicant', 'caseDesc'],
  defaultQuery: { keyword: '', caseType: '', status: '' }
})

const caseTypeList = ['民事诉讼', '刑事辩护', '行政诉讼', '仲裁代理']
const caseTypeMap = {
  民事诉讼: { label: '民事诉讼', type: 'primary' },
  刑事辩护: { label: '刑事辩护', type: 'danger' },
  行政诉讼: { label: '行政诉讼', type: 'warning' },
  仲裁代理: { label: '仲裁代理', type: 'success' }
}
const statusMap = {
  pending: { label: '待审核', type: 'info' },
  approved: { label: '已通过', type: 'primary' },
  assigned: { label: '已分派', type: 'warning' },
  processing: { label: '办理中', type: 'warning' },
  completed: { label: '已完成', type: 'success' },
  rejected: { label: '已驳回', type: 'danger' }
}
const orgList = ['天禾律所', '国信公证处', '长三角调解中心', '合肥仲裁委员会']
const lawyerList = ['律师张三', '律师李四', '律师王五', '律师赵六']
const progressColor = '#1A3A6E'

const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '编号/委托人/案情' },
  { prop: 'caseType', label: '案件类型', type: 'select', options: [
    { label: '全部', value: '' }, ...caseTypeList.map((t) => ({ label: t, value: t }))
  ] },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '待审核', value: 'pending' },
    { label: '已通过', value: 'approved' },
    { label: '已分派', value: 'assigned' },
    { label: '办理中', value: 'processing' },
    { label: '已完成', value: 'completed' },
    { label: '已驳回', value: 'rejected' }
  ] }
]

const current = ref(null)
const detailVisible = ref(false)
const reviewVisible = ref(false)
const assignVisible = ref(false)
const progressVisible = ref(false)
const assignFormRef = ref()

const reviewForm = reactive({ pass: true, remark: '' })
const assignForm = reactive({ org: '', lawyer: '', remark: '' })
const assignRules = {
  org: [{ required: true, message: '请选择承办机构', trigger: 'change' }],
  lawyer: [{ required: true, message: '请选择承办律师', trigger: 'change' }]
}
const progressForm = reactive({ progress: 0, text: '' })

function nowStr() {
  const d = new Date()
  const p = (n) => (n < 10 ? '0' + n : '' + n)
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes())
}
function appendLog(row, text) {
  return [...(row.progressLog || []), { time: nowStr(), text }]
}

function openDetail(row) {
  current.value = row
  detailVisible.value = true
}

function openReview(row) {
  current.value = row
  reviewForm.pass = true
  reviewForm.remark = ''
  reviewVisible.value = true
}
async function submitReview() {
  const row = current.value
  if (reviewForm.pass) {
    await update(row.id, {
      ...row, status: 'approved', statusName: '已通过',
      reviewRemark: reviewForm.remark || '审核通过',
      progressLog: appendLog(row, '审核通过：' + (reviewForm.remark || '材料齐全，准予受理'))
    })
    ElMessage.success('已通过委托审核')
  } else {
    await update(row.id, {
      ...row, status: 'rejected', statusName: '已驳回',
      reviewRemark: reviewForm.remark || '审核驳回',
      progressLog: appendLog(row, '审核驳回：' + (reviewForm.remark || '材料不全'))
    })
    ElMessage.warning('已驳回委托申请')
  }
  reviewVisible.value = false
}

function openAssign(row) {
  current.value = row
  assignForm.org = ''
  assignForm.lawyer = ''
  assignForm.remark = ''
  assignVisible.value = true
}
async function submitAssign() {
  await assignFormRef.value.validate()
  const row = current.value
  await update(row.id, {
    ...row, status: 'assigned', statusName: '已分派',
    assignedOrg: assignForm.org, assignedTo: assignForm.lawyer, progress: 20,
    progressLog: appendLog(row, '已分派至' + assignForm.org + ' / ' + assignForm.lawyer + (assignForm.remark ? '：' + assignForm.remark : ''))
  })
  ElMessage.success('已分派给 ' + assignForm.lawyer)
  assignVisible.value = false
}

function openProgress(row) {
  current.value = row
  progressForm.progress = row.progress || 20
  progressForm.text = ''
  progressVisible.value = true
}
async function submitProgress() {
  if (!progressForm.text.trim()) {
    ElMessage.warning('请填写进展说明')
    return
  }
  const row = current.value
  const done = progressForm.progress >= 100
  await update(row.id, {
    ...row,
    status: done ? 'completed' : 'processing',
    statusName: done ? '已完成' : '办理中',
    progress: progressForm.progress,
    progressLog: appendLog(row, '进度更新至 ' + progressForm.progress + '%：' + progressForm.text)
  })
  ElMessage.success(done ? '案件已办结' : '进展已更新')
  progressVisible.value = false
}
</script>

<style scoped>
.text-mini { font-size: 12px; color: var(--el-text-color-secondary); }
.detail { padding: 4px; }
.section-title { margin: 20px 0 12px; font-size: 15px; font-weight: 600; }
</style>
