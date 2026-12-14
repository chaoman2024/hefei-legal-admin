<template>
  <PageContainer title="产品订单" subtitle="小程序「法律产品」下单后的订单流转：收款 → 服务 → 完成，支持退款处理与全流程追踪">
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
      <template #toolbar>
        <el-button :icon="Download" plain @click="onExport">导出</el-button>
      </template>

      <el-table-column prop="orderNo" label="订单号" width="170" />
      <el-table-column prop="productName" label="产品" min-width="180" show-overflow-tooltip />
      <el-table-column prop="category" label="分类" width="100" align="center">
        <template #default="{ row }"><el-tag size="small" effect="plain">{{ row.category }}</el-tag></template>
      </el-table-column>
      <el-table-column prop="buyer" label="购买人" width="120" show-overflow-tooltip />
      <el-table-column label="数量" width="70" align="center">
        <template #default="{ row }">×{{ row.qty }}</template>
      </el-table-column>
      <el-table-column prop="amount" label="金额" width="110" align="right" sortable>
        <template #default="{ row }"><span class="amount">¥{{ formatMoney(row.amount) }}</span></template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" :map="statusMap" /></template>
      </el-table-column>
      <el-table-column prop="createTime" label="下单时间" width="150" align="center" />
      <el-table-column label="操作" width="220" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="View" @click="openDetail(row)">详情</el-button>
          <el-button v-if="row.status === 'unpaid'" link type="success" :icon="Money" @click="confirmPay(row)">确认收款</el-button>
          <el-button v-else-if="row.status === 'paid'" link type="warning" :icon="Promotion" @click="openServe(row)">开始服务</el-button>
          <el-button v-else-if="row.status === 'serving'" link type="success" :icon="Select" @click="completeOrder(row)">完成</el-button>
          <el-button v-else-if="row.status === 'refunding'" link type="danger" :icon="RefreshLeft" @click="confirmRefund(row)">确认退款</el-button>
          <el-button v-if="row.status === 'unpaid'" link type="info" :icon="CloseBold" @click="cancelOrder(row)">取消</el-button>
          <el-button v-else-if="canRefund(row.status)" link type="danger" :icon="RefreshLeft" @click="openRefund(row)">退款</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 订单详情 + 流转时间线 -->
    <el-drawer v-model="detailVisible" title="订单详情" size="600px">
      <div v-if="current" class="detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="订单号" :span="2">{{ current.orderNo }}</el-descriptions-item>
          <el-descriptions-item label="产品名称" :span="2">{{ current.productName }}</el-descriptions-item>
          <el-descriptions-item label="分类">{{ current.category }}</el-descriptions-item>
          <el-descriptions-item label="服务机构">{{ current.provider }}</el-descriptions-item>
          <el-descriptions-item label="购买人">{{ current.buyer }}</el-descriptions-item>
          <el-descriptions-item label="联系电话">{{ current.phone }}</el-descriptions-item>
          <el-descriptions-item label="单价">¥{{ formatMoney(current.unitPrice) }}</el-descriptions-item>
          <el-descriptions-item label="数量">×{{ current.qty }}</el-descriptions-item>
          <el-descriptions-item label="订单金额"><span class="amount">¥{{ formatMoney(current.amount) }}</span></el-descriptions-item>
          <el-descriptions-item label="支付方式">{{ current.payMethod }}</el-descriptions-item>
          <el-descriptions-item label="当前状态"><DictTag :value="current.status" :map="statusMap" /></el-descriptions-item>
          <el-descriptions-item label="服务人员">{{ current.servedBy || '—' }}</el-descriptions-item>
          <el-descriptions-item label="下单时间">{{ current.createTime }}</el-descriptions-item>
          <el-descriptions-item label="支付时间">{{ current.payTime || '—' }}</el-descriptions-item>
          <el-descriptions-item v-if="current.refundReason" label="退款原因" :span="2">{{ current.refundReason }}</el-descriptions-item>
          <el-descriptions-item v-if="current.remark" label="备注" :span="2">{{ current.remark }}</el-descriptions-item>
        </el-descriptions>

        <h4 class="section-title">流转记录</h4>
        <el-timeline v-if="(current.timeline || []).length">
          <el-timeline-item v-for="(log, idx) in current.timeline" :key="idx" :timestamp="log.time" placement="top">
            {{ log.text }}
          </el-timeline-item>
        </el-timeline>
        <el-empty v-else description="暂无流转记录" :image-size="80" />
      </div>
    </el-drawer>

    <!-- 开始服务:指派服务人员 -->
    <el-dialog v-model="serveVisible" title="开始服务" width="460px">
      <el-form ref="serveFormRef" :model="serveForm" :rules="serveRules" label-width="90px">
        <el-form-item label="订单号">{{ current?.orderNo }}</el-form-item>
        <el-form-item label="服务人员" prop="servedBy">
          <el-select v-model="serveForm.servedBy" placeholder="请选择服务人员" style="width: 100%">
            <el-option v-for="s in serverList" :key="s" :label="s" :value="s" />
          </el-select>
        </el-form-item>
        <el-form-item label="服务说明">
          <el-input v-model="serveForm.remark" type="textarea" :rows="2" placeholder="选填" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="serveVisible = false">取消</el-button>
        <el-button type="primary" @click="submitServe">确认指派</el-button>
      </template>
    </el-dialog>

    <!-- 发起退款 -->
    <el-dialog v-model="refundVisible" title="发起退款" width="460px">
      <el-form ref="refundFormRef" :model="refundForm" :rules="refundRules" label-width="90px">
        <el-form-item label="订单号">{{ current?.orderNo }}</el-form-item>
        <el-form-item label="退款金额">
          <span class="amount">¥{{ formatMoney(current?.amount || 0) }}</span>
          <span class="text-mini">(全额退款)</span>
        </el-form-item>
        <el-form-item label="退款原因" prop="reason">
          <el-input v-model="refundForm.reason" type="textarea" :rows="3" placeholder="请填写退款原因" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="refundVisible = false">取消</el-button>
        <el-button type="danger" @click="submitRefund">提交退款申请</el-button>
      </template>
    </el-dialog>
  </PageContainer>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { View, Download, Money, Promotion, Select, RefreshLeft, CloseBold } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'
import { formatMoney } from '@/utils/format'

const {
  list, loading, total, page, pageSize, query,
  fetchList, search, onPageChange, onPageSizeChange, update
} = useCrud('productOrders', {
  keywordFields: ['orderNo', 'productName', 'buyer'],
  defaultQuery: { keyword: '', category: '', status: '' }
})

const categoryList = ['法律套餐', '咨询券', '文书代写', '代办服务']
const serverList = ['律师张三', '律师李四', '顾问王五', '公证员赵六']
const statusMap = {
  unpaid: { label: '待支付', type: 'info' },
  paid: { label: '已支付', type: 'primary' },
  serving: { label: '服务中', type: 'warning' },
  completed: { label: '已完成', type: 'success' },
  canceled: { label: '已取消', type: 'info' },
  refunding: { label: '退款中', type: 'danger' },
  refunded: { label: '已退款', type: 'danger' }
}
// 已支付/服务中/已完成可发起退款
const canRefund = (s) => ['paid', 'serving', 'completed'].includes(s)

const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '订单号/产品/购买人' },
  { prop: 'category', label: '分类', type: 'select', options: [
    { label: '全部', value: '' }, ...categoryList.map((c) => ({ label: c, value: c }))
  ] },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '待支付', value: 'unpaid' },
    { label: '已支付', value: 'paid' },
    { label: '服务中', value: 'serving' },
    { label: '已完成', value: 'completed' },
    { label: '已取消', value: 'canceled' },
    { label: '退款中', value: 'refunding' },
    { label: '已退款', value: 'refunded' }
  ] }
]

const current = ref(null)
const detailVisible = ref(false)
const serveVisible = ref(false)
const refundVisible = ref(false)
const serveFormRef = ref()
const refundFormRef = ref()
const serveForm = reactive({ servedBy: '', remark: '' })
const refundForm = reactive({ reason: '' })
const serveRules = { servedBy: [{ required: true, message: '请选择服务人员', trigger: 'change' }] }
const refundRules = { reason: [{ required: true, message: '请填写退款原因', trigger: 'blur' }] }

function nowStr() {
  const d = new Date()
  const p = (n) => (n < 10 ? '0' + n : '' + n)
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes())
}
function appendLog(row, text) {
  return [...(row.timeline || []), { time: nowStr(), text }]
}

function openDetail(row) {
  current.value = row
  detailVisible.value = true
}

// 待支付 → 确认收款 → 已支付
async function confirmPay(row) {
  await ElMessageBox.confirm('确认已收到该订单款项?', '确认收款', { type: 'success', confirmButtonText: '确认收款' })
  await update(row.id, {
    ...row, status: 'paid', statusName: '已支付', payTime: nowStr(),
    timeline: appendLog(row, '确认收款,金额 ¥' + formatMoney(row.amount) + '(' + row.payMethod + ')')
  })
  ElMessage.success('已确认收款')
}

// 待支付 → 取消
async function cancelOrder(row) {
  await ElMessageBox.confirm('确认取消该订单?', '取消订单', { type: 'warning', confirmButtonText: '取消订单', cancelButtonText: '返回' })
  await update(row.id, {
    ...row, status: 'canceled', statusName: '已取消',
    timeline: appendLog(row, '订单已取消')
  })
  ElMessage.success('订单已取消')
}

// 已支付 → 开始服务(指派)→ 服务中
function openServe(row) {
  current.value = row
  serveForm.servedBy = ''
  serveForm.remark = ''
  serveVisible.value = true
}
async function submitServe() {
  await serveFormRef.value.validate()
  const row = current.value
  await update(row.id, {
    ...row, status: 'serving', statusName: '服务中', servedBy: serveForm.servedBy,
    timeline: appendLog(row, '开始服务,指派给 ' + serveForm.servedBy + (serveForm.remark ? '：' + serveForm.remark : ''))
  })
  ElMessage.success('已指派给 ' + serveForm.servedBy)
  serveVisible.value = false
}

// 服务中 → 完成
async function completeOrder(row) {
  await ElMessageBox.confirm('确认该订单服务已完成?', '完成订单', { type: 'success', confirmButtonText: '确认完成' })
  await update(row.id, {
    ...row, status: 'completed', statusName: '已完成',
    timeline: appendLog(row, '服务已完成,订单办结')
  })
  ElMessage.success('订单已完成')
}

// 发起退款 → 退款中
function openRefund(row) {
  current.value = row
  refundForm.reason = ''
  refundVisible.value = true
}
async function submitRefund() {
  await refundFormRef.value.validate()
  const row = current.value
  await update(row.id, {
    ...row, status: 'refunding', statusName: '退款中', refundReason: refundForm.reason,
    timeline: appendLog(row, '发起退款,原因：' + refundForm.reason)
  })
  ElMessage.warning('已提交退款申请,待财务确认')
  refundVisible.value = false
}

// 退款中 → 确认退款 → 已退款
async function confirmRefund(row) {
  await ElMessageBox.confirm('确认已完成退款 ¥' + formatMoney(row.amount) + '?', '确认退款', { type: 'warning', confirmButtonText: '确认退款' })
  await update(row.id, {
    ...row, status: 'refunded', statusName: '已退款',
    timeline: appendLog(row, '退款已完成,退还 ¥' + formatMoney(row.amount))
  })
  ElMessage.success('退款已完成')
}

function onExport() {
  const rows = list.value.map((r) => ({
    订单号: r.orderNo, 产品: r.productName, 分类: r.category, 购买人: r.buyer,
    数量: r.qty, 金额: r.amount, 状态: statusMap[r.status]?.label || r.status,
    服务人员: r.servedBy || '', 下单时间: r.createTime
  }))
  exportToCsv('产品订单_' + Date.now(), rows)
  ElMessage.success('已导出当前页 ' + rows.length + ' 条')
}
</script>

<style scoped>
.amount { color: var(--legal-gold, #C9A84C); font-weight: 600; }
.text-mini { font-size: 12px; color: var(--el-text-color-secondary); margin-left: 8px; }
.detail { padding: 4px; }
.section-title { margin: 20px 0 12px; font-size: 15px; font-weight: 600; }
</style>
