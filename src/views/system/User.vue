<template>
  <PageContainer title="用户管理" subtitle="管理后台账号、角色与权限">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增用户</el-button>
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

      <el-table-column prop="username" label="用户名" width="140" />
      <el-table-column prop="name" label="姓名" width="120" />
      <el-table-column prop="deptName" label="部门" width="140" align="center" />
      <el-table-column prop="roleName" label="角色" width="130" align="center">
        <template #default="{ row }">
          <el-tag size="small" type="primary">{{ row.roleName }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="phone" label="手机号" width="140" align="center" />
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-switch
            :model-value="row.status === 'active'"
            @change="(v) => toggleStatus(row, v)"
          />
        </template>
      </el-table-column>
      <el-table-column prop="lastLogin" label="最后登录" width="160" align="center" />
      <el-table-column label="操作" width="240" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button link type="warning" :icon="Key" @click="resetPwd(row)">重置密码</el-button>
          <el-button link type="danger" :icon="Delete" :disabled="row.username === 'admin'" @click="remove(row.id, row.username)">注销</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑用户' : '新增用户'"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" :disabled="!!form.id" placeholder="登录账号" />
        </el-form-item>
        <el-form-item label="姓名" prop="name">
          <el-input v-model="form.name" placeholder="真实姓名" />
        </el-form-item>
        <el-form-item v-if="!form.id" label="初始密码" prop="password">
          <el-input v-model="form.password" type="password" show-password placeholder="初始登录密码" />
        </el-form-item>
        <el-form-item label="部门" prop="deptName">
          <el-select v-model="form.deptName" placeholder="选择部门" style="width: 100%">
            <el-option v-for="d in deptOptions" :key="d" :label="d" :value="d" />
          </el-select>
        </el-form-item>
        <el-form-item label="角色" prop="roleCode">
          <el-select v-model="form.roleCode" placeholder="选择角色" style="width: 100%" @change="onRoleChange">
            <el-option v-for="r in roleOptions" :key="r.code" :label="r.name" :value="r.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="form.phone" placeholder="手机号" maxlength="11" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="form.email" placeholder="邮箱(选填)" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio value="active">启用</el-radio>
            <el-radio value="inactive">停用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
    </FormDrawer>
  </PageContainer>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { Plus, Edit, Delete, Key } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import { useCrud } from '@/composables/useCrud'
import request from '@/api/request'

const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('users', {
  keywordFields: ['username', 'name', 'phone'],
  defaultQuery: { keyword: '', status: '', roleCode: '' }
})

const roleOptions = ref([])
const deptOptions = ['综合办', '仲裁科', '公证科', '调解科', '运营组', '宣传部']

const searchFields = ref([
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '用户名/姓名/手机' },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' }, { label: '启用', value: 'active' }, { label: '停用', value: 'inactive' }
  ] },
  { prop: 'roleCode', label: '角色', type: 'select', options: [] }
])

onMounted(async () => {
  const data = await request.get('/roles', { params: { page: 1, pageSize: 100 } })
  roleOptions.value = data.rows || []
  searchFields.value[2].options = [
    { label: '全部', value: '' },
    ...roleOptions.value.map((r) => ({ label: r.name, value: r.code }))
  ]
})

const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, username: '', name: '', password: '', deptName: '综合办',
  roleCode: 'operator', roleName: '运营人员', phone: '', email: '', status: 'active'
})
const form = reactive(emptyForm())

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入初始密码', trigger: 'blur' }],
  deptName: [{ required: true, message: '请选择部门', trigger: 'change' }],
  roleCode: [{ required: true, message: '请选择角色', trigger: 'change' }],
  phone: [{ pattern: /^1\d{10}$/, message: '手机号格式不正确', trigger: 'blur' }]
}

function onRoleChange(code) {
  const r = roleOptions.value.find((x) => x.code === code)
  if (r) form.roleName = r.name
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

async function toggleStatus(row, val) {
  await update(row.id, { ...row, status: val ? 'active' : 'inactive' })
}

function resetPwd(row) {
  ElMessageBox.confirm('确认将「' + row.username + '」的密码重置为默认密码 123456?', '重置密码', {
    type: 'warning'
  }).then(() => {
    ElMessage.success('密码已重置为 123456(演示)')
  }).catch(() => {})
}
</script>
