<template>
  <PageContainer title="智能咨询模板" subtitle="固定问答话术配置，未知复杂问题可转人工客服">
    <template #actions>
      <el-button type="warning" :icon="Service" @click="openTransferConfig">转人工配置</el-button>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增模板</el-button>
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
        <el-button type="danger" plain :icon="Delete" :disabled="!selection.length" @click="batchRemove">
          批量删除
        </el-button>
      </template>

      <el-table-column prop="question" label="问题" min-width="220" show-overflow-tooltip />
      <el-table-column prop="answer" label="回答" min-width="260" show-overflow-tooltip>
        <template #default="{ row }">
          <span class="text-secondary">{{ row.answer.slice(0, 40) }}...</span>
        </template>
      </el-table-column>
      <el-table-column prop="category" label="分类" width="110" align="center">
        <template #default="{ row }"><DictTag :value="row.category" :map="categoryMap" /></template>
      </el-table-column>
      <el-table-column prop="useCount" label="使用次数" width="100" align="center" sortable />
      <el-table-column prop="transferHuman" label="转人工" width="90" align="center">
        <template #default="{ row }">
          <el-tag :type="row.transferHuman ? 'warning' : 'info'" size="small">
            {{ row.transferHuman ? '是' : '否' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="90" align="center">
        <template #default="{ row }"><DictTag :value="row.status" :map="statusMap" /></template>
      </el-table-column>
      <el-table-column prop="sort" label="排序" width="80" align="center" />
      <el-table-column label="操作" width="200" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button
            link
            :type="row.status === 'active' ? 'warning' : 'success'"
            :icon="row.status === 'active' ? SwitchButton : CircleCheck"
            @click="toggleStatus(row)"
          >
            {{ row.status === 'active' ? '停用' : '启用' }}
          </el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.question)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑模板' : '新增模板'"
      :submitting="submitting"
      @submit="handleSubmit"
      size="640px"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="问题" prop="question">
          <el-input v-model="form.question" placeholder="用户常问的问题" maxlength="200" show-word-limit />
        </el-form-item>
        <el-form-item label="标准回答" prop="answer">
          <el-input
            v-model="form.answer"
            type="textarea"
            :rows="5"
            placeholder="智能客服的标准回答"
            maxlength="800"
            show-word-limit
          />
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="分类" prop="category">
              <el-select v-model="form.category" placeholder="请选择分类" style="width: 100%">
                <el-option v-for="c in categoryList" :key="c" :label="c" :value="c" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="排序" prop="sort">
              <el-input-number v-model="form.sort" :min="1" :max="999" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="关键词" prop="keywords">
          <el-input v-model="form.keywords" placeholder="逗号分隔，用于匹配识别，如：合同,解除,赔偿" />
        </el-form-item>
        <el-form-item label="转人工" prop="transferHuman" class="switch-item">
          <el-switch v-model="form.transferHuman" active-text="匹配后转人工" inactive-text="直接回答" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio value="active">启用</el-radio>
            <el-radio value="inactive">停用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
    </FormDrawer>

    <!-- 转人工配置对话框 -->
    <el-dialog v-model="transferConfigVisible" title="未知复杂问题转人工配置" width="780px" :close-on-click-modal="false">
      <el-tabs v-model="activeTab" type="border-card">
        <!-- Tab 1: 触发条件 -->
        <el-tab-pane label="触发条件" name="trigger">
          <el-form :model="transferConfig" label-width="160px">
            <el-form-item label="启用转人工功能">
              <el-switch v-model="transferConfig.enabled" active-text="开启" inactive-text="关闭" />
              <div class="form-tip">关闭后所有未匹配问题将仅返回兜底话术</div>
            </el-form-item>
            <el-divider content-position="left">自动触发条件</el-divider>
            <el-form-item label="无匹配时转人工">
              <el-switch v-model="transferConfig.triggerOnNoMatch" />
              <div class="form-tip">用户问题命中不到任何模板时自动转人工</div>
            </el-form-item>
            <el-form-item label="无匹配次数阈值" v-if="transferConfig.triggerOnNoMatch">
              <el-input-number v-model="transferConfig.noMatchThreshold" :min="1" :max="10" />
              <span class="inline-tip">连续 {{ transferConfig.noMatchThreshold }} 次未命中后触发</span>
            </el-form-item>
            <el-form-item label="负反馈时转人工">
              <el-switch v-model="transferConfig.triggerOnNegativeFeedback" />
              <div class="form-tip">用户对回答点"无帮助"或"不满意"后触发</div>
            </el-form-item>
            <el-divider content-position="left">强制转人工关键词</el-divider>
            <el-form-item label="关键词列表">
              <el-input
                v-model="transferConfig.forceKeywords"
                type="textarea"
                :rows="3"
                placeholder="逗号分隔，如：投诉,紧急,人工,起诉"
              />
              <div class="form-tip">用户提问中包含任一关键词时直接转人工，不走 AI 应答</div>
            </el-form-item>
            <el-form-item label="关键词预览">
              <div class="keyword-preview">
                <el-tag
                  v-for="kw in keywordList"
                  :key="kw"
                  type="warning"
                  effect="light"
                  closable
                  @close="removeKeyword(kw)"
                >{{ kw }}</el-tag>
                <span v-if="!keywordList.length" class="text-empty">暂无关键词</span>
              </div>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- Tab 2: 工作时间 -->
        <el-tab-pane label="工作时间" name="hours">
          <el-form :model="transferConfig.workingHours" label-width="160px">
            <el-form-item label="启用工作时间限制">
              <el-switch v-model="transferConfig.workingHours.enabled" />
              <div class="form-tip">关闭后 7×24 小时均可转人工</div>
            </el-form-item>
            <template v-if="transferConfig.workingHours.enabled">
              <el-form-item label="服务时段">
                <el-time-picker
                  v-model="transferConfig.workingHours.startTime"
                  format="HH:mm"
                  value-format="HH:mm"
                  placeholder="开始时间"
                  style="width: 140px"
                />
                <span style="margin: 0 12px">至</span>
                <el-time-picker
                  v-model="transferConfig.workingHours.endTime"
                  format="HH:mm"
                  value-format="HH:mm"
                  placeholder="结束时间"
                  style="width: 140px"
                />
              </el-form-item>
              <el-form-item label="工作日">
                <el-checkbox-group v-model="transferConfig.workingHours.workdays">
                  <el-checkbox :value="1">周一</el-checkbox>
                  <el-checkbox :value="2">周二</el-checkbox>
                  <el-checkbox :value="3">周三</el-checkbox>
                  <el-checkbox :value="4">周四</el-checkbox>
                  <el-checkbox :value="5">周五</el-checkbox>
                  <el-checkbox :value="6">周六</el-checkbox>
                  <el-checkbox :value="7">周日</el-checkbox>
                </el-checkbox-group>
              </el-form-item>
            </template>
          </el-form>
        </el-tab-pane>

        <!-- Tab 3: 客服分组 -->
        <el-tab-pane label="客服分组" name="groups">
          <div class="group-actions">
            <el-button type="primary" size="small" :icon="Plus" @click="addGroup">新增分组</el-button>
            <span class="text-mini">按模板分类自动路由到对应客服组,提高响应效率</span>
          </div>
          <el-table :data="transferConfig.customerGroups" border stripe size="small" style="margin-top: 12px">
            <el-table-column prop="name" label="分组名称" min-width="140">
              <template #default="{ row }">
                <el-input v-model="row.name" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="负责分类" min-width="240">
              <template #default="{ row }">
                <el-select v-model="row.categories" multiple size="small" style="width: 100%" placeholder="选择负责分类">
                  <el-option v-for="c in categoryList" :key="c" :label="c" :value="c" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="在线/总数" width="120" align="center">
              <template #default="{ row }">
                <el-tag :type="row.onlineCount > 0 ? 'success' : 'info'" size="small">
                  {{ row.onlineCount }} / {{ row.totalCount }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="80" align="center">
              <template #default="{ $index }">
                <el-button link type="danger" size="small" @click="removeGroup($index)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <!-- Tab 4: 提示语 -->
        <el-tab-pane label="提示语" name="tips">
          <el-form :model="transferConfig" label-width="140px">
            <el-form-item label="转接提示语">
              <el-input
                v-model="transferConfig.transferTip"
                type="textarea"
                :rows="2"
                placeholder="正在为您转接人工客服..."
                maxlength="100"
                show-word-limit
              />
            </el-form-item>
            <el-form-item label="非工作时间提示">
              <el-input
                v-model="transferConfig.offlineTip"
                type="textarea"
                :rows="3"
                placeholder="当前为非工作时间..."
                maxlength="200"
                show-word-limit
              />
            </el-form-item>
            <el-form-item label="排队等待提示">
              <el-input
                v-model="transferConfig.queueTip"
                type="textarea"
                :rows="2"
                placeholder="使用 {n} 占位预计等待分钟数"
                maxlength="200"
                show-word-limit
              />
              <div class="form-tip">支持 <code>{n}</code> 占位符，自动替换为预计等待分钟数</div>
            </el-form-item>
            <el-form-item label="无客服在线提示">
              <el-input
                v-model="transferConfig.noAgentTip"
                type="textarea"
                :rows="2"
                placeholder="抱歉，当前所有客服都在忙..."
                maxlength="200"
                show-word-limit
              />
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- Tab 5: 运行数据 -->
        <el-tab-pane label="运行数据" name="stats">
          <div class="stats-grid">
            <div class="stat-card">
              <div class="stat-label">今日转人工</div>
              <div class="stat-value">{{ transferConfig.stats?.todayTransfers || 0 }}</div>
              <div class="stat-unit">次</div>
            </div>
            <div class="stat-card success">
              <div class="stat-label">今日已解决</div>
              <div class="stat-value">{{ transferConfig.stats?.todayResolved || 0 }}</div>
              <div class="stat-unit">次</div>
            </div>
            <div class="stat-card warning">
              <div class="stat-label">平均响应时间</div>
              <div class="stat-value">{{ transferConfig.stats?.avgResponseTime || 0 }}</div>
              <div class="stat-unit">秒</div>
            </div>
            <div class="stat-card primary">
              <div class="stat-label">满意度</div>
              <div class="stat-value">{{ transferConfig.stats?.satisfactionRate || 0 }}</div>
              <div class="stat-unit">%</div>
            </div>
          </div>
          <div class="stat-tip">
            <el-icon><InfoFilled /></el-icon>
            数据每 5 分钟自动刷新，可前往「数据统计」页面查看完整报表
          </div>
          <div v-if="transferConfig.updateTime" class="update-time">
            最后更新：{{ transferConfig.updateTime }}
          </div>
        </el-tab-pane>
      </el-tabs>
      <template #footer>
        <el-button @click="transferConfigVisible = false">取消</el-button>
        <el-button type="primary" :loading="configSubmitting" @click="submitTransferConfig">保存配置</el-button>
      </template>
    </el-dialog>
  </PageContainer>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { Plus, Edit, Delete, SwitchButton, CircleCheck, Service, InfoFilled } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import request from '@/api/request'

const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('consultTemplates', {
  keywordFields: ['question', 'answer', 'keywords'],
  defaultQuery: { keyword: '', category: '', status: '' }
})

const categoryList = ['劳动法', '知识产权', '房产法', '公司法', '合同法', '其他']
const categoryMap = {
  劳动法: { label: '劳动法', type: 'primary' },
  知识产权: { label: '知识产权', type: 'success' },
  房产法: { label: '房产法', type: 'warning' },
  公司法: { label: '公司法', type: 'danger' },
  合同法: { label: '合同法', type: 'info' },
  其他: { label: '其他', type: '' }
}
const statusMap = {
  active: { label: '启用', type: 'success' },
  inactive: { label: '停用', type: 'info' }
}

const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '问题/回答/关键词' },
  { prop: 'category', label: '分类', type: 'select', options: [
    { label: '全部', value: '' }, ...categoryList.map((c) => ({ label: c, value: c }))
  ] },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '启用', value: 'active' },
    { label: '停用', value: 'inactive' }
  ] }
]

const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, question: '', answer: '', category: '劳动法',
  keywords: '', useCount: 0, status: 'active', transferHuman: false, sort: 100
})
const form = reactive(emptyForm())

const rules = {
  question: [{ required: true, message: '请输入问题', trigger: 'blur' }],
  answer: [{ required: true, message: '请输入标准回答', trigger: 'blur' }],
  category: [{ required: true, message: '请选择分类', trigger: 'change' }],
  sort: [{ required: true, message: '请输入排序', trigger: 'blur' }]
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

function toggleStatus(row) {
  const newStatus = row.status === 'active' ? 'inactive' : 'active'
  update(row.id, { ...row, status: newStatus })
  ElMessage.success((newStatus === 'active' ? '已启用' : '已停用') + '模板：' + row.question)
}

// ===== 转人工配置 =====
const transferConfigVisible = ref(false)
const configSubmitting = ref(false)
const activeTab = ref('trigger')
const transferConfig = reactive({
  enabled: true,
  triggerOnNoMatch: true,
  noMatchThreshold: 3,
  triggerOnNegativeFeedback: true,
  forceKeywords: '',
  workingHours: { enabled: true, startTime: '09:00', endTime: '18:00', workdays: [1, 2, 3, 4, 5] },
  customerGroups: [],
  transferTip: '',
  offlineTip: '',
  queueTip: '',
  noAgentTip: '',
  stats: { todayTransfers: 0, todayResolved: 0, avgResponseTime: 0, satisfactionRate: 0 },
  updateTime: ''
})

// 关键词列表(从字符串解析)
const keywordList = computed(() => {
  if (!transferConfig.forceKeywords) return []
  return transferConfig.forceKeywords.split(',').map(k => k.trim()).filter(Boolean)
})

function removeKeyword(kw) {
  transferConfig.forceKeywords = keywordList.value.filter(k => k !== kw).join(',')
}

function addGroup() {
  transferConfig.customerGroups.push({
    id: Date.now(),
    name: '新分组',
    categories: [],
    onlineCount: 0,
    totalCount: 0
  })
}

function removeGroup(idx) {
  transferConfig.customerGroups.splice(idx, 1)
}

async function loadTransferConfig() {
  try {
    const data = await request.get('/transferHumanConfig')
    if (data && data.id) Object.assign(transferConfig, data)
  } catch (e) {
    // 忽略,使用默认值
  }
}

function openTransferConfig() {
  loadTransferConfig()
  activeTab.value = 'trigger'
  transferConfigVisible.value = true
}

async function submitTransferConfig() {
  if (!transferConfig.workingHours.workdays.length && transferConfig.workingHours.enabled) {
    ElMessage.warning('请至少选择一个工作日')
    return
  }
  configSubmitting.value = true
  try {
    await request.put('/transferHumanConfig', { ...transferConfig })
    ElMessage.success('转人工配置已保存')
    transferConfigVisible.value = false
  } finally {
    configSubmitting.value = false
  }
}

onMounted(() => {
  loadTransferConfig()
})
</script>

<style scoped>
.text-secondary {
  color: var(--el-text-color-secondary);
  font-size: 13px;
}
.text-mini {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-left: 12px;
}
.text-empty {
  color: var(--el-text-color-placeholder);
  font-size: 13px;
}
.form-tip {
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  line-height: 1.4;
}
.form-tip code {
  background: #f5f5f5;
  padding: 1px 6px;
  border-radius: 3px;
  color: #C9A84C;
}
.inline-tip {
  margin-left: 12px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
/* 转人工开关:文字防换行,两侧标签留间距,避免被挤成竖排 */
.switch-item :deep(.el-switch) {
  --el-switch-width: auto;
}
.switch-item :deep(.el-switch__label) {
  white-space: nowrap;
}
.switch-item :deep(.el-switch__label--left) {
  margin-right: 10px;
}
.switch-item :deep(.el-switch__label.is-active) {
  color: var(--legal-primary, var(--el-color-primary));
}
.keyword-preview {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 8px;
  border: 1px dashed #dcdfe6;
  border-radius: 4px;
  min-height: 40px;
  align-items: center;
}
.group-actions {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
}
.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 20px;
}
.stat-card {
  background: linear-gradient(135deg, #f5f7fa 0%, #e4e8ed 100%);
  padding: 20px;
  border-radius: 8px;
  text-align: center;
  border-left: 4px solid var(--legal-primary, #1A3A6E);
}
.stat-card.success { border-left-color: #67C23A; background: linear-gradient(135deg, #f0f9eb 0%, #e1f3d8 100%); }
.stat-card.warning { border-left-color: #E6A23C; background: linear-gradient(135deg, #fdf6ec 0%, #faecd8 100%); }
.stat-card.primary { border-left-color: #C9A84C; background: linear-gradient(135deg, #fdf8e9 0%, #faf0c9 100%); }
.stat-label {
  font-size: 13px;
  color: var(--el-text-color-secondary);
  margin-bottom: 8px;
}
.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  line-height: 1.2;
  display: inline-block;
}
.stat-unit {
  font-size: 13px;
  color: var(--el-text-color-secondary);
  margin-left: 4px;
  display: inline-block;
}
.stat-tip {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 14px;
  background: #ecf5ff;
  border-radius: 4px;
  color: #409EFF;
  font-size: 13px;
}
.update-time {
  margin-top: 12px;
  text-align: right;
  font-size: 12px;
  color: var(--el-text-color-placeholder);
}
:deep(.el-tabs--border-card) {
  box-shadow: none;
}
:deep(.el-tabs--border-card > .el-tabs__content) {
  padding: 20px;
}
</style>
