<template>
  <PageContainer title="活动预约" subtitle="发布法务活动,管理线上报名、扫码签到与满意度评价">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">发布活动</el-button>
    </template>

    <!-- 搜索:关键词 + 状态 -->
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

      <el-table-column prop="title" label="活动标题" min-width="220" show-overflow-tooltip />
      <el-table-column prop="location" label="活动地点" width="150" align="center" show-overflow-tooltip />
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" :map="statusMap" /></template>
      </el-table-column>
      <!-- 报名进度:enrollCount / enrollLimit -->
      <el-table-column label="报名进度" width="180" align="center">
        <template #default="{ row }">
          <el-progress
            :percentage="enrollPercent(row)"
            :status="enrollPercent(row) >= 100 ? 'success' : ''"
            :stroke-width="14"
            text-inside
          />
          <span class="enroll-text">{{ row.enrollCount }} / {{ row.enrollLimit }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="checkinCount" label="签到数" width="90" align="center" sortable />
      <el-table-column prop="satisfaction" label="满意度" width="120" align="center" sortable>
        <template #default="{ row }">
          <el-rate :model-value="Number(row.satisfaction)" disabled size="small" />
        </template>
      </el-table-column>
      <el-table-column prop="startTime" label="开始时间" width="120" align="center" />
      <el-table-column label="操作" width="220" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button link type="success" :icon="View" @click="openDetail(row)">报名详情</el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.title)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增 / 编辑抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑活动' : '发布活动'"
      :size="600"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="活动标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入活动标题" maxlength="60" show-word-limit />
        </el-form-item>
        <el-form-item label="活动状态" prop="status">
          <el-select v-model="form.status" placeholder="请选择状态" style="width: 100%">
            <el-option label="未开始" value="未开始" />
            <el-option label="报名中" value="报名中" />
            <el-option label="已结束" value="已结束" />
          </el-select>
        </el-form-item>
        <el-form-item label="活动地点" prop="location">
          <el-input v-model="form.location" placeholder="请输入活动地点" maxlength="60" />
        </el-form-item>
        <!-- 起止时间:el-date-picker 范围选择 -->
        <el-form-item label="起止时间" prop="timeRange">
          <el-date-picker
            v-model="form.timeRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            value-format="YYYY-MM-DD HH:mm:ss"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="报名上限" prop="enrollLimit">
          <el-input-number v-model="form.enrollLimit" :min="1" :max="10000" :step="10" style="width: 100%" />
        </el-form-item>
        <el-form-item label="活动简介" prop="desc">
          <el-input
            v-model="form.desc"
            type="textarea"
            :rows="4"
            placeholder="请输入活动简介"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>
      </el-form>
    </FormDrawer>

    <!-- 报名详情抽屉:报名人数、签到率、满意度评分、二维码 -->
    <el-drawer v-model="detailVisible" title="报名详情" size="480">
      <div v-if="detail" class="detail-wrap">
        <h3 class="detail-title">{{ detail.title }}</h3>
        <div class="detail-meta">
          <DictTag :value="detail.status" :map="statusMap" />
          <span class="detail-loc">{{ detail.location }}</span>
        </div>
        <p class="detail-time">{{ detail.startTime }} ~ {{ detail.endTime }}</p>

        <!-- 关键指标 -->
        <div class="stat-grid">
          <div class="stat-card">
            <div class="stat-value">{{ detail.enrollCount }} / {{ detail.enrollLimit }}</div>
            <div class="stat-label">报名人数</div>
            <el-progress :percentage="enrollPercent(detail)" :stroke-width="8" :show-text="false" />
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ checkinRate(detail) }}%</div>
            <div class="stat-label">签到率（{{ detail.checkinCount }} 人签到）</div>
            <el-progress :percentage="checkinRate(detail)" status="success" :stroke-width="8" :show-text="false" />
          </div>
        </div>

        <!-- 满意度评分 -->
        <div class="satis-row">
          <span class="satis-label">满意度评分</span>
          <el-rate :model-value="Number(detail.satisfaction)" disabled show-score score-template="{value} 分" />
        </div>

        <!-- 报名二维码:qrcode 库生成,失败则占位图 -->
        <div class="qrcode-box">
          <div class="qrcode-title">活动报名二维码</div>
          <img v-if="qrcodeUrl" :src="qrcodeUrl" alt="报名二维码" class="qrcode-img" />
          <div v-else class="qrcode-placeholder">二维码生成中...</div>
          <p class="qrcode-tip">扫码进入小程序报名页</p>
        </div>

        <el-divider />
        <div class="detail-desc">
          <div class="desc-label">活动简介</div>
          <p>{{ detail.desc || '暂无简介' }}</p>
        </div>
      </div>
    </el-drawer>
  </PageContainer>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { Plus, Edit, Delete, Download, View } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import QRCode from 'qrcode'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// 资源名 = activities,关键词匹配标题/地点/简介
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, remove, batchRemove, onSelectionChange
} = useCrud('activities', {
  keywordFields: ['title', 'location', 'desc'],
  defaultQuery: { keyword: '', status: '' }
})

// 状态为中文枚举,自定义 DictTag 映射
const statusMap = {
  报名中: { label: '报名中', type: 'success' },
  已结束: { label: '已结束', type: 'info' },
  未开始: { label: '未开始', type: 'warning' }
}

// 搜索字段:关键词 + 状态
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '标题/地点/简介' },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '未开始', value: '未开始' },
    { label: '报名中', value: '报名中' },
    { label: '已结束', value: '已结束' }
  ] }
]

// 报名进度百分比(封顶 100)
function enrollPercent(row) {
  if (!row || !row.enrollLimit) return 0
  return Math.min(100, Math.round((row.enrollCount / row.enrollLimit) * 100))
}
// 签到率 = 签到数 / 报名数
function checkinRate(row) {
  if (!row || !row.enrollCount) return 0
  return Math.min(100, Math.round((row.checkinCount / row.enrollCount) * 100))
}

// ===== 新增 / 编辑表单 =====
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, title: '', status: '未开始', location: '',
  startTime: '', endTime: '', timeRange: [],
  enrollLimit: 100, enrollCount: 0, checkinCount: 0,
  satisfaction: 0, qrcode: '', desc: ''
})
const form = reactive(emptyForm())

const rules = {
  title: [{ required: true, message: '请输入活动标题', trigger: 'blur' }],
  status: [{ required: true, message: '请选择活动状态', trigger: 'change' }],
  location: [{ required: true, message: '请输入活动地点', trigger: 'blur' }],
  timeRange: [{
    required: true,
    validator: (rule, value, cb) => (value && value.length === 2 ? cb() : cb(new Error('请选择起止时间'))),
    trigger: 'change'
  }],
  enrollLimit: [{ required: true, message: '请输入报名上限', trigger: 'blur' }]
}

// 填充表单,startTime/endTime 映射到 timeRange
function resetForm(data) {
  Object.assign(form, emptyForm(), data || {})
  form.timeRange = data && data.startTime && data.endTime ? [data.startTime, data.endTime] : []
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
    // 将范围选择器拆回 startTime / endTime,移除临时字段
    const payload = { ...form, startTime: form.timeRange[0], endTime: form.timeRange[1] }
    delete payload.timeRange
    await save(payload)
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

// ===== 报名详情抽屉 =====
const detailVisible = ref(false)
const detail = ref(null)
const qrcodeUrl = ref('')

async function openDetail(row) {
  detail.value = row
  qrcodeUrl.value = ''
  detailVisible.value = true
  // 用 qrcode 库生成报名二维码(数据为小程序报名页跳转标识)
  try {
    const content = row.qrcode || `hefei-legal://activity/enroll?id=${row.id}`
    qrcodeUrl.value = await QRCode.toDataURL(content, { width: 180, margin: 1 })
  } catch (e) {
    qrcodeUrl.value = ''
  }
}

// ===== CSV 导出 =====
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('活动预约', list.value.map((r) => ({
    活动标题: r.title,
    状态: r.status,
    活动地点: r.location,
    开始时间: r.startTime,
    结束时间: r.endTime,
    已报名: r.enrollCount,
    报名上限: r.enrollLimit,
    签到数: r.checkinCount,
    满意度: r.satisfaction
  })))
  ElMessage.success('已导出当前页数据')
}
</script>

<style scoped>
.enroll-text { display: block; margin-top: 2px; font-size: 12px; color: #6b7280; }

/* 详情抽屉 */
.detail-title { margin: 0 0 8px; font-size: 18px; color: var(--legal-primary); }
.detail-meta { display: flex; align-items: center; gap: 10px; margin-bottom: 6px; }
.detail-loc { font-size: 13px; color: #6b7280; }
.detail-time { margin: 0 0 16px; font-size: 13px; color: #909399; }

.stat-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 18px; }
.stat-card {
  padding: 14px;
  background: #f8fafc;
  border: 1px solid #eef0f3;
  border-radius: 8px;
}
.stat-value { font-size: 20px; font-weight: 600; color: var(--legal-primary); }
.stat-label { margin: 4px 0 8px; font-size: 12px; color: #6b7280; }

.satis-row { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; }
.satis-label { font-size: 13px; color: #606266; }

.qrcode-box { text-align: center; padding: 16px; background: #fbf6e9; border-radius: 8px; }
.qrcode-title { font-size: 13px; color: var(--legal-gold); margin-bottom: 12px; }
.qrcode-img { width: 180px; height: 180px; }
.qrcode-placeholder {
  width: 180px; height: 180px; line-height: 180px;
  margin: 0 auto; background: #fff; border: 1px dashed #d9cba0;
  color: #b8a980; font-size: 13px;
}
.qrcode-tip { margin: 10px 0 0; font-size: 12px; color: #b8a980; }

.detail-desc .desc-label { font-size: 13px; color: #606266; margin-bottom: 6px; }
.detail-desc p { margin: 0; font-size: 13px; color: #6b7280; line-height: 1.8; }
</style>
