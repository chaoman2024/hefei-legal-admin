<template>
  <PageContainer title="部门管理" subtitle="按组织架构维护部门职级、负责人与排序">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增部门</el-button>
    </template>

    <!-- 搜索:关键词(部门名/负责人) -->
    <SearchForm :fields="searchFields" v-model="query" @search="search" />

    <!-- 树形表格:数据量小,pageSize 设大不真正分页;treeData 由扁平 parentId 列表构建 -->
    <DataTable
      :data="treeData"
      :loading="loading"
      :total="total"
      :page="page"
      :page-size="pageSize"
      :show-index="false"
      selectable
      @update:page="onPageChange"
      @update:pageSize="onPageSizeChange"
      @selection-change="onSelectionChange"
      @refresh="fetchList"
    >
      <template #toolbar>
        <el-button type="danger" plain :icon="Delete" :disabled="!selection.length" @click="onBatchRemove">
          批量删除
        </el-button>
        <el-button :icon="Download" plain @click="onExport">导出</el-button>
      </template>

      <el-table-column prop="name" label="部门名称" min-width="240" show-overflow-tooltip />
      <el-table-column prop="manager" label="负责人" width="140" align="center">
        <template #default="{ row }">
          <span>{{ row.manager || '—' }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="level" label="层级" width="120" align="center">
        <template #default="{ row }"><DictTag :value="row.level" :map="levelMap" /></template>
      </el-table-column>
      <el-table-column prop="sort" label="排序" width="90" align="center" sortable />
      <el-table-column label="操作" width="240" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button link type="success" :icon="FolderAdd" @click="openAddChild(row)">新增子部门</el-button>
          <el-button link type="danger" :icon="Delete" @click="removeDept(row)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增/编辑抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑部门' : '新增部门'"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="部门名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入部门名称" maxlength="30" show-word-limit />
        </el-form-item>
        <el-form-item label="上级部门" prop="parentId">
          <!-- parentId=0 表示顶级部门;编辑时已排除自身及子孙,避免循环引用 -->
          <el-select v-model="form.parentId" placeholder="请选择上级部门" style="width: 100%">
            <el-option label="顶级部门(无上级)" :value="0" />
            <el-option v-for="d in parentOptions" :key="d.id" :label="d.name" :value="d.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="负责人" prop="manager">
          <el-input v-model="form.manager" placeholder="请输入部门负责人" maxlength="20" />
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number v-model="form.sort" :min="1" :max="999" controls-position="right" style="width: 160px" />
          <span class="form-tip">数值越小越靠前</span>
        </el-form-item>
      </el-form>
    </FormDrawer>
  </PageContainer>
</template>

<script setup>
// 部门管理:组织架构树形维护(新增/编辑/新增子部门/删除/批量删除/导出)
import { ref, reactive, computed, onMounted } from 'vue'
import { Plus, Edit, Delete, Download, FolderAdd } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'
import request from '@/api/request'

// 数据量小:pageSize 设大,一次性拉全量,不做真正分页
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, remove, batchRemove, onSelectionChange
} = useCrud('departments', {
  pageSize: 200,
  keywordFields: ['name', 'manager'],
  defaultQuery: { keyword: '' }
})

// 搜索字段:关键词模糊匹配部门名/负责人
const searchFields = ref([
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '部门名称/负责人' }
])

// 层级 → DictTag 映射(用作类型标签,避免裸文本)
const levelMap = {
  1: { label: '一级部门', type: 'danger' },
  2: { label: '二级部门', type: 'warning' },
  3: { label: '三级部门', type: 'primary' },
  4: { label: '四级部门', type: 'info' }
}

// 将扁平 parentId 列表构建成树;搜索后父节点缺失的游离节点提升为根节点展示
const treeData = computed(() => {
  const rows = list.value.map((r) => ({ ...r, children: undefined }))
  const map = {}
  rows.forEach((r) => { map[r.id] = r })
  const roots = []
  rows.forEach((r) => {
    const parent = r.parentId && r.parentId !== 0 ? map[r.parentId] : null
    if (parent) {
      ;(parent.children || (parent.children = [])).push(r)
    } else {
      roots.push(r)
    }
  })
  return roots
})

// 上级部门下拉数据(独立全量拉取,不受列表搜索影响)
const deptOptions = ref([])
async function loadDeptOptions() {
  const data = await request.get('/departments', { params: { page: 1, pageSize: 200 } })
  deptOptions.value = data.rows || []
}
onMounted(loadDeptOptions)

// 可选上级:编辑时排除自身及其所有子孙,防止形成环
const parentOptions = computed(() => {
  const all = deptOptions.value
  if (!form.id) return all
  const banned = new Set([form.id])
  let changed = true
  while (changed) {
    changed = false
    all.forEach((d) => {
      if (banned.has(d.parentId) && !banned.has(d.id)) {
        banned.add(d.id)
        changed = true
      }
    })
  }
  return all.filter((d) => !banned.has(d.id))
})

// 抽屉 + 表单
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({ id: null, name: '', parentId: 0, level: 1, manager: '', sort: 1 })
const form = reactive(emptyForm())

const rules = {
  name: [{ required: true, message: '请输入部门名称', trigger: 'blur' }],
  parentId: [{ required: true, message: '请选择上级部门', trigger: 'change' }],
  manager: [{ required: true, message: '请输入部门负责人', trigger: 'blur' }],
  sort: [{ required: true, type: 'number', message: '请输入排序值', trigger: 'blur' }]
}

function resetForm(data) {
  Object.assign(form, emptyForm(), data || {})
}
// 新增顶级部门
function openCreate() {
  resetForm()
  drawerVisible.value = true
}
// 在某部门下新增子部门:预填上级
function openAddChild(row) {
  resetForm({ parentId: row.id })
  drawerVisible.value = true
}
// 编辑
function openEdit(row) {
  // 仅取本体字段,避免把构建出的 children 带进表单
  const { children, ...rest } = row
  resetForm(rest)
  drawerVisible.value = true
}

async function handleSubmit() {
  await formRef.value.validate()
  submitting.value = true
  try {
    // 根据上级部门自动推导层级:顶级为 1,否则父级层级 +1
    const parent = deptOptions.value.find((d) => d.id === form.parentId)
    form.level = form.parentId && parent ? parent.level + 1 : 1
    await save({ ...form })
    drawerVisible.value = false
    loadDeptOptions()
  } finally {
    submitting.value = false
  }
}

// 删除:存在子部门时拦截,提示先处理子级
async function removeDept(row) {
  const hasChild = deptOptions.value.some((d) => d.parentId === row.id)
  if (hasChild) {
    ElMessage.warning('该部门下还有子部门,请先删除或转移子部门')
    return
  }
  try {
    await remove(row.id, row.name)
    loadDeptOptions()
  } catch (e) {
    // 用户取消确认,忽略
  }
}

// 批量删除后同步刷新上级下拉
async function onBatchRemove() {
  try {
    await batchRemove()
    loadDeptOptions()
  } catch (e) {
    // 用户取消确认,忽略
  }
}

// 导出当前列表为 CSV(导出扁平数据)
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  const levelText = (lv) => (levelMap[lv] ? levelMap[lv].label : lv)
  exportToCsv('部门管理', list.value.map((r) => ({
    部门名称: r.name,
    负责人: r.manager,
    层级: levelText(r.level),
    排序: r.sort
  })))
  ElMessage.success('已导出部门数据')
}
</script>

<style scoped>
.form-tip {
  margin-left: 12px;
  font-size: 12px;
  color: #9ca3af;
}
</style>
