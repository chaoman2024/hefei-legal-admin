<template>
  <PageContainer title="角色管理" subtitle="管理角色及其菜单/数据权限分配">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增角色</el-button>
    </template>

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

      <el-table-column prop="name" label="角色名" min-width="160" show-overflow-tooltip>
        <template #default="{ row }">
          <el-tag size="small" type="primary" effect="plain" style="margin-right: 6px">{{ row.name }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="code" label="编码" width="140" align="center">
        <template #default="{ row }"><span class="role-code">{{ row.code }}</span></template>
      </el-table-column>
      <el-table-column prop="dataScope" label="数据范围" width="150" align="center">
        <template #default="{ row }">
          <el-tag size="small" :type="dataScopeType(row.dataScope)">{{ row.dataScope }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="remark" label="备注" min-width="200" show-overflow-tooltip />
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" /></template>
      </el-table-column>
      <el-table-column prop="createTime" label="创建时间" width="160" align="center" />
      <el-table-column label="操作" width="260" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button link type="warning" :icon="Setting" @click="openPerm(row)">分配权限</el-button>
          <el-button
            link
            type="danger"
            :icon="Delete"
            :disabled="row.code === 'admin'"
            @click="remove(row.id, row.name)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增/编辑抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑角色' : '新增角色'"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="角色名" prop="name">
          <el-input v-model="form.name" placeholder="请输入角色名称" maxlength="30" show-word-limit />
        </el-form-item>
        <el-form-item label="编码" prop="code">
          <el-input v-model="form.code" :disabled="!!form.id" placeholder="英文唯一编码,如 operator" />
        </el-form-item>
        <el-form-item label="数据范围" prop="dataScope">
          <el-select v-model="form.dataScope" placeholder="请选择数据范围" style="width: 100%">
            <el-option v-for="s in dataScopeOptions" :key="s" :label="s" :value="s" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" :rows="3" placeholder="角色用途说明" maxlength="100" show-word-limit />
        </el-form-item>
      </el-form>
    </FormDrawer>

    <!-- 分配权限抽屉 -->
    <el-drawer v-model="permVisible" :title="`分配权限 - ${permRole.name || ''}`" size="420">
      <div class="perm-tip">勾选该角色可访问的菜单与功能权限</div>
      <div class="perm-toolbar">
        <el-button link type="primary" @click="checkAll(true)">全选</el-button>
        <el-button link type="info" @click="checkAll(false)">全不选</el-button>
        <el-checkbox v-model="expandAll" @change="toggleExpand">展开/折叠</el-checkbox>
      </div>
      <el-tree
        ref="treeRef"
        :data="permTree"
        :props="{ label: 'label', children: 'children' }"
        node-key="key"
        show-checkbox
        :default-expand-all="expandAll"
        class="perm-tree"
      />
      <template #footer>
        <el-button @click="permVisible = false">取消</el-button>
        <el-button type="primary" :loading="permSubmitting" @click="savePerm">保存权限</el-button>
      </template>
    </el-drawer>
  </PageContainer>
</template>

<script setup>
import { ref, reactive, nextTick } from 'vue'
import { Plus, Edit, Delete, Download, Setting } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// CRUD:资源名 roles
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('roles', {
  keywordFields: ['name', 'code'],
  defaultQuery: { keyword: '', dataScope: '' }
})

// 数据范围候选
const dataScopeOptions = ['全部', '本部门及以下', '本部门', '仅本人']

// 搜索字段
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '角色名/编码' },
  { prop: 'dataScope', label: '数据范围', type: 'select', options: [
    { label: '全部', value: '' },
    ...dataScopeOptions.map((s) => ({ label: s, value: s }))
  ] }
]

// 数据范围标签色
function dataScopeType(scope) {
  return ({ 全部: 'danger', 本部门及以下: 'warning', 本部门: 'primary', 仅本人: 'info' })[scope] || 'info'
}

// ===== 新增/编辑表单 =====
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, name: '', code: '', dataScope: '本部门', remark: '', perms: [], status: 'active'
})
const form = reactive(emptyForm())

const rules = {
  name: [{ required: true, message: '请输入角色名', trigger: 'blur' }],
  code: [
    { required: true, message: '请输入编码', trigger: 'blur' },
    { pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/, message: '以字母开头,仅含字母/数字/下划线', trigger: 'blur' }
  ],
  dataScope: [{ required: true, message: '请选择数据范围', trigger: 'change' }]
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
    // 新增角色默认无创建时间则补当前时间
    if (!form.id && !form.createTime) {
      form.createTime = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
    }
    await save({ ...form })
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

// ===== 分配权限 =====
// 菜单权限树(硬编码,key 即 perms 中的权限 key)
const permTree = [
  { key: 'operation', label: '运营管理', children: [
    { key: 'operation:news', label: '新闻资讯' },
    { key: 'operation:banner', label: '轮播管理' },
    { key: 'operation:notice', label: '公告通知' }
  ] },
  { key: 'resource', label: '资源管理', children: [
    { key: 'resource:law', label: '法律法规' },
    { key: 'resource:case', label: '典型案例' },
    { key: 'resource:doc', label: '文书模板' }
  ] },
  { key: 'service', label: '服务管理', children: [
    { key: 'service:consult', label: '法律咨询' },
    { key: 'service:appoint', label: '预约办理' },
    { key: 'service:complaint', label: '投诉建议' }
  ] },
  { key: 'tool', label: '工具管理', children: [
    { key: 'tool:calc', label: '法务计算器' },
    { key: 'tool:contract', label: '合同生成' },
    { key: 'tool:risk', label: '风险评估' }
  ] },
  { key: 'internal', label: '内部管理', children: [
    { key: 'internal:task', label: '任务管理' },
    { key: 'internal:approval', label: '审批流程' },
    { key: 'internal:meeting', label: '会议管理' }
  ] },
  { key: 'stats', label: '数据统计', children: [
    { key: 'stats:overview', label: '运营概览' },
    { key: 'stats:report', label: '统计报表' }
  ] },
  { key: 'system', label: '系统管理', children: [
    { key: 'system:user', label: '用户管理' },
    { key: 'system:role', label: '角色管理' },
    { key: 'system:dept', label: '部门管理' },
    { key: 'system:log', label: '操作日志' }
  ] }
]

const permVisible = ref(false)
const permSubmitting = ref(false)
const permRole = reactive({ id: null, name: '' })
const treeRef = ref()
const expandAll = ref(true)

async function openPerm(row) {
  permRole.id = row.id
  permRole.name = row.name
  permRole.row = row
  permVisible.value = true
  // 等抽屉与树渲染后回填已选权限
  await nextTick()
  treeRef.value?.setCheckedKeys(row.perms || [], false)
}

// 全选/全不选
function checkAll(checked) {
  if (checked) {
    const allKeys = []
    permTree.forEach((m) => m.children?.forEach((c) => allKeys.push(c.key)))
    treeRef.value?.setCheckedKeys(allKeys, false)
  } else {
    treeRef.value?.setCheckedKeys([], false)
  }
}

// 展开/折叠
function toggleExpand(val) {
  const nodes = treeRef.value?.store?._getAllNodes() || []
  nodes.forEach((n) => { n.expanded = val })
}

async function savePerm() {
  permSubmitting.value = true
  try {
    // 取完全勾选的节点 + 半选父节点,完整保留权限层级
    const checked = treeRef.value.getCheckedKeys(false)
    const halfChecked = treeRef.value.getHalfCheckedKeys()
    const perms = [...checked, ...halfChecked]
    await update(permRole.id, { ...permRole.row, perms })
    ElMessage.success('权限已保存')
    permVisible.value = false
  } finally {
    permSubmitting.value = false
  }
}

// 导出 CSV
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('角色管理', list.value.map((r) => ({
    角色名: r.name, 编码: r.code, 数据范围: r.dataScope,
    备注: r.remark, 状态: r.status, 创建时间: r.createTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>

<style scoped>
.role-code {
  font-family: 'SF Mono', Menlo, Consolas, monospace;
  color: var(--legal-primary);
}
.perm-tip {
  font-size: 13px;
  color: #6b7280;
  margin-bottom: 12px;
}
.perm-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-bottom: 8px;
  margin-bottom: 4px;
  border-bottom: 1px solid #f0f0f0;
}
.perm-tree {
  margin-top: 8px;
}
</style>
