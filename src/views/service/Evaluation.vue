<template>
  <PageContainer title="评价投诉" subtitle="收集服务评价(好评/中评/差评)并受理回复">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增评价</el-button>
    </template>

    <!-- 好评率统计 -->
    <div class="eval-stat">
      <span>共 <b>{{ total }}</b> 条评价</span>
      <el-divider direction="vertical" />
      <span>好评率 <b class="rate-good">{{ goodRate }}%</b></span>
      <el-divider direction="vertical" />
      <span>平均评分 <b class="rate-score">{{ avgScore }}</b> 分</span>
    </div>

    <!-- 搜索筛选 -->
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

      <el-table-column prop="target" label="评价对象" min-width="140" show-overflow-tooltip />
      <el-table-column prop="targetType" label="类型" width="120" align="center">
        <template #default="{ row }">
          <el-tag size="small" effect="plain">{{ row.targetType }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="level" label="评级" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.level" /></template>
      </el-table-column>
      <el-table-column prop="score" label="评分" width="160" align="center">
        <template #default="{ row }">
          <el-rate :model-value="row.score" disabled size="small" />
        </template>
      </el-table-column>
      <el-table-column prop="content" label="评价内容" min-width="200" show-overflow-tooltip />
      <el-table-column prop="user" label="评价人" width="100" align="center" />
      <el-table-column prop="reply" label="回复状态" width="100" align="center">
        <template #default="{ row }">
          <DictTag :value="row.reply ? 'replied' : 'pending'" :map="replyMap" />
        </template>
      </el-table-column>
      <el-table-column prop="createTime" label="评价时间" width="160" align="center" />
      <el-table-column label="操作" width="220" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="View" @click="openView(row)">查看</el-button>
          <el-button link type="warning" :icon="ChatDotRound" @click="openReply(row)">回复</el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.target)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增/编辑抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑评价' : '新增评价'"
      :size="560"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="评价对象" prop="target">
          <el-input v-model="form.target" placeholder="请输入评价对象(机构/人员/配套)" />
        </el-form-item>
        <el-form-item label="服务类型" prop="targetType">
          <el-select v-model="form.targetType" placeholder="请选择服务类型" style="width: 100%">
            <el-option label="机构服务" value="机构服务" />
            <el-option label="人员服务" value="人员服务" />
            <el-option label="配套服务" value="配套服务" />
          </el-select>
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="评级" prop="level">
              <el-select v-model="form.level" placeholder="请选择评级" style="width: 100%" @change="onLevelChange">
                <el-option label="好评" value="good" />
                <el-option label="中评" value="medium" />
                <el-option label="差评" value="bad" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="评分" prop="score">
              <el-rate v-model="form.score" :max="5" show-score />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="评价人" prop="user">
          <el-input v-model="form.user" placeholder="请输入评价人" />
        </el-form-item>
        <el-form-item label="评价内容" prop="content">
          <el-input
            v-model="form.content"
            type="textarea"
            :rows="3"
            placeholder="请输入评价内容"
            maxlength="300"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="官方回复">
          <el-input
            v-model="form.reply"
            type="textarea"
            :rows="3"
            placeholder="可填写官方回复内容"
            maxlength="300"
            show-word-limit
          />
        </el-form-item>
      </el-form>
    </FormDrawer>

    <!-- 详情查看抽屉(只读) -->
    <el-drawer v-model="viewVisible" title="评价详情" size="480px">
      <el-descriptions :column="1" border>
        <el-descriptions-item label="评价对象">{{ current.target }}</el-descriptions-item>
        <el-descriptions-item label="服务类型">{{ current.targetType }}</el-descriptions-item>
        <el-descriptions-item label="评级">
          <DictTag :value="current.level" />
        </el-descriptions-item>
        <el-descriptions-item label="评分">
          <el-rate :model-value="current.score" disabled size="small" />
        </el-descriptions-item>
        <el-descriptions-item label="评价人">{{ current.user }}</el-descriptions-item>
        <el-descriptions-item label="评价时间">{{ current.createTime }}</el-descriptions-item>
        <el-descriptions-item label="评价内容">{{ current.content }}</el-descriptions-item>
        <el-descriptions-item label="官方回复">
          <span v-if="current.reply">{{ current.reply }}</span>
          <el-text v-else type="info">暂无回复</el-text>
        </el-descriptions-item>
      </el-descriptions>
    </el-drawer>

    <!-- 回复弹窗 -->
    <el-dialog v-model="replyVisible" title="回复评价" width="520px">
      <el-form label-width="72px">
        <el-form-item label="评价对象">
          <el-text>{{ current.target }}</el-text>
        </el-form-item>
        <el-form-item label="评价内容">
          <el-text type="info">{{ current.content }}</el-text>
        </el-form-item>
        <el-form-item label="回复内容">
          <el-input
            v-model="replyText"
            type="textarea"
            :rows="4"
            placeholder="请输入回复内容"
            maxlength="300"
            show-word-limit
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="replyVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitReply">提交回复</el-button>
      </template>
    </el-dialog>
  </PageContainer>
</template>

<script setup>
// 评价投诉 - 服务评价的收集、查看、回复与管理
import { ref, reactive, computed } from 'vue'
import { Plus, Delete, Download, View, ChatDotRound } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// CRUD:资源名 evaluations,关键词匹配 target/content
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('evaluations', {
  keywordFields: ['target', 'content'],
  defaultQuery: { keyword: '', level: '', targetType: '' }
})

// 回复状态映射(自定义)
const replyMap = {
  replied: { label: '已回复', type: 'success' },
  pending: { label: '待回复', type: 'info' }
}

// 搜索字段:关键词 + 评级 + 类型
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '对象/内容' },
  { prop: 'level', label: '评级', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '好评', value: 'good' },
    { label: '中评', value: 'medium' },
    { label: '差评', value: 'bad' }
  ] },
  { prop: 'targetType', label: '类型', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '机构服务', value: '机构服务' },
    { label: '人员服务', value: '人员服务' },
    { label: '配套服务', value: '配套服务' }
  ] }
]

// 好评率 / 平均分(基于当前页数据统计)
const goodRate = computed(() => {
  if (!list.value.length) return 0
  const good = list.value.filter((r) => r.level === 'good').length
  return Math.round((good / list.value.length) * 100)
})
const avgScore = computed(() => {
  if (!list.value.length) return 0
  const sum = list.value.reduce((acc, r) => acc + (Number(r.score) || 0), 0)
  return (sum / list.value.length).toFixed(1)
})

// 表单
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, target: '', targetType: '机构服务', level: 'good',
  score: 5, content: '', user: '', reply: ''
})
const form = reactive(emptyForm())

const rules = {
  target: [{ required: true, message: '请输入评价对象', trigger: 'blur' }],
  targetType: [{ required: true, message: '请选择服务类型', trigger: 'change' }],
  level: [{ required: true, message: '请选择评级', trigger: 'change' }],
  score: [{ required: true, type: 'number', min: 1, message: '请打分', trigger: 'change' }],
  user: [{ required: true, message: '请输入评价人', trigger: 'blur' }],
  content: [{ required: true, message: '请输入评价内容', trigger: 'blur' }]
}

function resetForm(data) {
  Object.assign(form, emptyForm(), data || {})
}
function openCreate() {
  resetForm()
  drawerVisible.value = true
}

// 评级联动评分:选好评默认5分,中评3分,差评1分
function onLevelChange(val) {
  form.score = val === 'good' ? 5 : val === 'medium' ? 3 : 1
}

async function handleSubmit() {
  await formRef.value.validate()
  submitting.value = true
  try {
    // 新增时补充评价时间
    if (!form.id) {
      form.createTime = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
    }
    await save({ ...form })
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

// 详情查看
const viewVisible = ref(false)
const current = reactive(emptyForm())
function openView(row) {
  Object.assign(current, row)
  viewVisible.value = true
}

// 回复
const replyVisible = ref(false)
const replyText = ref('')
function openReply(row) {
  Object.assign(current, row)
  replyText.value = row.reply || ''
  replyVisible.value = true
}
async function submitReply() {
  if (!replyText.value.trim()) {
    ElMessage.warning('请输入回复内容')
    return
  }
  submitting.value = true
  try {
    await update(current.id, { ...current, reply: replyText.value.trim() })
    replyVisible.value = false
    ElMessage.success('回复成功')
  } finally {
    submitting.value = false
  }
}

// CSV 导出当前页
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  const levelText = { good: '好评', medium: '中评', bad: '差评' }
  exportToCsv('评价投诉', list.value.map((r) => ({
    评价对象: r.target,
    类型: r.targetType,
    评级: levelText[r.level] || r.level,
    评分: r.score,
    评价内容: r.content,
    评价人: r.user,
    回复: r.reply || '',
    评价时间: r.createTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>

<style scoped>
.eval-stat {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 12px;
  padding: 10px 16px;
  background: #f7f9fc;
  border-radius: 6px;
  font-size: 13px;
  color: #6b7280;
}
.eval-stat b { color: var(--legal-primary); font-size: 15px; }
.eval-stat .rate-good { color: #16a34a; }
.eval-stat .rate-score { color: var(--legal-gold); }
</style>
