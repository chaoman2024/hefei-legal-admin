<template>
  <PageContainer title="入驻企业" subtitle="入驻企业管理、企业账号生成与房间关联">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增企业</el-button>
    </template>

    <!-- 搜索:关键词(企业名/联系人) + 状态 -->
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

      <el-table-column prop="name" label="企业名称" min-width="200" show-overflow-tooltip />
      <el-table-column prop="account" label="企业账号" width="150" align="center" />
      <el-table-column prop="creditCode" label="统一社会信用代码" width="200" align="center" show-overflow-tooltip />
      <el-table-column prop="contact" label="联系人" width="100" align="center" />
      <el-table-column prop="phone" label="联系电话" width="140" align="center" />
      <el-table-column prop="room" label="房间" width="110" align="center" />
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }">
          <DictTag :value="row.status" :map="statusMap" />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="330" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <!-- 停用/启用:在 active 与 inactive 间切换 -->
          <el-button
            link
            :type="row.status === 'active' ? 'info' : 'success'"
            @click="toggleStatus(row)"
          >
            {{ row.status === 'active' ? '停用' : '启用' }}
          </el-button>
          <!-- 标记腾退:将状态置为 moved_out -->
          <el-button link type="warning" @click="markMovedOut(row)" :disabled="row.status === 'moved_out'">
            标记腾退
          </el-button>
          <el-button link type="warning" :icon="Key" @click="resetPwd(row)">重置密码</el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.name)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增/编辑抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑企业' : '新增企业'"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="企业名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入企业全称" maxlength="60" />
        </el-form-item>
        <!-- 编辑态展示已生成的企业账号(只读) -->
        <el-form-item v-if="form.id" label="企业账号">
          <el-input v-model="form.account" disabled placeholder="新增提交后自动生成" />
        </el-form-item>
        <el-form-item label="信用代码" prop="creditCode">
          <el-input v-model="form.creditCode" placeholder="18 位统一社会信用代码" maxlength="18" />
        </el-form-item>
        <el-form-item label="联系人" prop="contact">
          <el-input v-model="form.contact" placeholder="企业联系人姓名" />
        </el-form-item>
        <el-form-item label="联系电话" prop="phone">
          <el-input v-model="form.phone" placeholder="手机号" maxlength="11" />
        </el-form-item>
        <el-form-item label="房间号" prop="room">
          <el-input v-model="form.room" placeholder="如 A-1201" />
        </el-form-item>
      </el-form>
    </FormDrawer>
  </PageContainer>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { Plus, Edit, Delete, Download, Key } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// 状态字段自定义映射(seed 仅 active/inactive,腾退为业务扩展态)
const statusMap = {
  active: { text: '在驻', type: 'success' },
  inactive: { text: '停用', type: 'info' },
  moved_out: { text: '已腾退', type: 'danger' }
}

const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('companies', {
  keywordFields: ['name', 'contact'], // 关键词匹配企业名/联系人
  defaultQuery: { keyword: '', status: '' }
})

// 搜索栏:关键词 + 状态
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '企业名称/联系人' },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '在驻', value: 'active' },
    { label: '停用', value: 'inactive' },
    { label: '已腾退', value: 'moved_out' }
  ] }
]

// 表单
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, name: '', account: '', creditCode: '',
  contact: '', phone: '', room: '', status: 'active'
})
const form = reactive(emptyForm())

// 校验规则
const rules = {
  name: [{ required: true, message: '请输入企业名称', trigger: 'blur' }],
  creditCode: [
    { required: true, message: '请输入统一社会信用代码', trigger: 'blur' },
    { pattern: /^[0-9A-HJ-NPQRTUWXY]{18}$/, message: '应为 18 位统一社会信用代码', trigger: 'blur' }
  ],
  contact: [{ required: true, message: '请输入联系人', trigger: 'blur' }],
  phone: [
    { required: true, message: '请输入联系电话', trigger: 'blur' },
    { pattern: /^1\d{10}$/, message: '手机号格式不正确', trigger: 'blur' }
  ],
  room: [{ required: true, message: '请输入房间号', trigger: 'blur' }]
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
    const isCreate = !form.id
    if (isCreate) {
      // 新增时自动生成企业账号
      form.account = 'QY' + Date.now().toString().slice(-8)
      form.createTime = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
    }
    await save({ ...form })
    drawerVisible.value = false
    if (isCreate) {
      ElMessage.success('已生成企业账号:' + form.account)
    }
  } finally {
    submitting.value = false
  }
}

// 停用/启用切换
async function toggleStatus(row) {
  const next = row.status === 'active' ? 'inactive' : 'active'
  await update(row.id, { ...row, status: next })
}

// 标记腾退
function markMovedOut(row) {
  ElMessageBox.confirm('确认将企业「' + row.name + '」标记为已腾退?', '标记腾退', {
    type: 'warning'
  }).then(async () => {
    await update(row.id, { ...row, status: 'moved_out' })
  }).catch(() => {})
}

// 重置密码(演示 toast)
function resetPwd(row) {
  ElMessageBox.confirm('确认将企业账号「' + row.account + '」的密码重置为默认密码 123456?', '重置密码', {
    type: 'warning'
  }).then(() => {
    ElMessage.success('密码已重置为 123456(演示)')
  }).catch(() => {})
}

// CSV 导出
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('入驻企业', list.value.map((r) => ({
    企业名称: r.name,
    企业账号: r.account,
    统一社会信用代码: r.creditCode,
    联系人: r.contact,
    联系电话: r.phone,
    房间: r.room,
    状态: statusMap[r.status]?.text || r.status,
    入驻时间: r.createTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>
