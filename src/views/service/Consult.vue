<template>
  <PageContainer title="咨询记录" subtitle="查看用户咨询并回复处理">
    <!-- 咨询记录以用户提交为主,无新增入口,仅查看与回复 -->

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
        <el-button :icon="Download" plain @click="onExport">导出</el-button>
      </template>

      <el-table-column prop="nickname" label="昵称" width="140" show-overflow-tooltip>
        <template #default="{ row }">
          <el-tag v-if="row.top" size="small" type="warning" effect="dark" style="margin-right: 6px">顶</el-tag>
          <span>{{ row.nickname }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="question" label="咨询问题" min-width="260" show-overflow-tooltip />
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" /></template>
      </el-table-column>
      <el-table-column prop="top" label="置顶" width="80" align="center">
        <template #default="{ row }"><DictTag :value="row.top" :map="topMap" /></template>
      </el-table-column>
      <el-table-column prop="createTime" label="咨询时间" width="160" align="center" sortable />
      <el-table-column label="操作" width="240" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="ChatLineSquare" @click="openReply(row)">
            {{ row.status === 'replied' ? '查看' : '回复' }}
          </el-button>
          <el-button link type="warning" :icon="Top" @click="toggleTop(row)">
            {{ row.top ? '取消置顶' : '置顶' }}
          </el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.nickname)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 回复抽屉:展示用户咨询详情,填写回复内容 -->
    <FormDrawer
      v-model="drawerVisible"
      title="咨询回复"
      :size="560"
      :submitting="submitting"
      submit-text="提交回复"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="用户昵称">
          <el-input :model-value="form.nickname" disabled />
        </el-form-item>
        <el-form-item label="咨询时间">
          <el-input :model-value="form.createTime" disabled />
        </el-form-item>
        <el-form-item label="当前状态">
          <DictTag :value="form.status" />
        </el-form-item>
        <el-form-item label="咨询问题">
          <el-input :model-value="form.question" type="textarea" :rows="3" disabled />
        </el-form-item>
        <el-form-item label="回复内容" prop="reply">
          <el-input
            v-model="form.reply"
            type="textarea"
            :rows="5"
            placeholder="请输入回复内容,提交后将通知用户"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>
      </el-form>
    </FormDrawer>
  </PageContainer>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { Delete, Download, Top, ChatLineSquare } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// 列表 CRUD:关键词命中昵称/咨询问题
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  update, remove, batchRemove, onSelectionChange
} = useCrud('consults', {
  keywordFields: ['nickname', 'question'],
  defaultQuery: { keyword: '', status: '' }
})

// 搜索字段:关键词 + 状态
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '昵称/咨询问题' },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '待处理', value: 'pending' },
    { label: '已回复', value: 'replied' }
  ] }
]

// 置顶列的标签映射
const topMap = {
  true: { label: '置顶', type: 'warning' },
  false: { label: '普通', type: 'info' }
}

// 回复表单
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, user: [], nickname: '', question: '',
  status: 'pending', reply: '', top: false, createTime: ''
})
const form = reactive(emptyForm())

// 校验:回复内容必填
const rules = {
  reply: [{ required: true, message: '请输入回复内容', trigger: 'blur' }]
}

// 打开回复抽屉
function openReply(row) {
  Object.assign(form, emptyForm(), row)
  drawerVisible.value = true
}

// 提交回复:写入 reply 并将状态置为已回复
async function handleSubmit() {
  await formRef.value.validate()
  submitting.value = true
  try {
    await update(form.id, { ...form, reply: form.reply, status: 'replied' })
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

// 置顶切换
async function toggleTop(row) {
  await update(row.id, { ...row, top: !row.top })
}

// 导出当前页(user 为数组,导出展示 nickname)
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('咨询记录', list.value.map((r) => ({
    昵称: r.nickname,
    咨询问题: r.question,
    状态: r.status === 'replied' ? '已回复' : '待处理',
    置顶: r.top ? '是' : '否',
    回复内容: r.reply || '',
    咨询时间: r.createTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>
