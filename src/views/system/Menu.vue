<template>
  <PageContainer title="菜单管理" subtitle="系统菜单的新增、编辑、排序与权限配置">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增菜单</el-button>
    </template>

    <!-- 搜索:按菜单名称关键词过滤 -->
    <SearchForm :fields="searchFields" v-model="query" @search="search" />

    <!-- 树形表格:treeData 由扁平列表转换而来,parentId=0 为顶级;不分页、不多选 -->
    <DataTable
      :data="treeData"
      :loading="loading"
      :show-index="false"
      @refresh="fetchList"
    >
      <template #toolbar>
        <el-button :icon="Download" plain @click="onExport">导出</el-button>
        <span class="tree-tip">共 {{ list.length }} 个菜单节点</span>
      </template>

      <!-- 菜单名称:带图标(图标已在 main.js 全局注册,用 <component :is> 动态渲染) -->
      <el-table-column prop="name" label="菜单名称" min-width="220">
        <template #default="{ row }">
          <el-icon v-if="row.icon" class="menu-icon"><component :is="row.icon" /></el-icon>
          <span>{{ row.name }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="path" label="路由路径" min-width="160" show-overflow-tooltip>
        <template #default="{ row }">
          <span class="path-text">{{ row.path }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="type" label="类型" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.type" :map="typeMap" /></template>
      </el-table-column>
      <el-table-column prop="perm" label="权限标识" min-width="160" align="center">
        <template #default="{ row }">
          <span v-if="row.perm" class="perm-text">{{ row.perm }}</span>
          <span v-else class="perm-empty">—</span>
        </template>
      </el-table-column>
      <el-table-column prop="sort" label="排序" width="80" align="center" />
      <el-table-column label="操作" width="260" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button link type="success" :icon="Plus" @click="openCreateChild(row)">新增子菜单</el-button>
          <el-button link type="danger" :icon="Delete" @click="onRemove(row)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增/编辑抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑菜单' : '新增菜单'"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="92px">
        <el-form-item label="菜单名称" prop="name">
          <el-input v-model="form.name" placeholder="如:系统管理" maxlength="20" />
        </el-form-item>
        <el-form-item label="上级菜单" prop="parentId">
          <el-select v-model="form.parentId" placeholder="选择上级菜单" style="width: 100%">
            <el-option label="顶级菜单" :value="0" />
            <el-option v-for="m in parentOptions" :key="m.id" :label="m.name" :value="m.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="菜单类型" prop="type">
          <el-radio-group v-model="form.type">
            <el-radio value="dir">目录</el-radio>
            <el-radio value="menu">菜单</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="路由路径" prop="path">
          <el-input v-model="form.path" placeholder="如:/system" />
        </el-form-item>
        <el-form-item label="图标名称" prop="icon">
          <el-input v-model="form.icon" placeholder="Element Plus 图标名,如 Setting">
            <template v-if="form.icon" #prefix>
              <el-icon><component :is="form.icon" /></el-icon>
            </template>
          </el-input>
        </el-form-item>
        <el-form-item label="权限标识" prop="perm">
          <el-input v-model="form.perm" placeholder="如:system:menu:view(目录可留空)" />
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number v-model="form.sort" :min="0" :max="999" />
        </el-form-item>
      </el-form>
    </FormDrawer>
  </PageContainer>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { Plus, Edit, Delete, Download } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// 菜单为树形结构,一次性拉取全部节点(pageSize 设大),在前端转树、不分页
const {
  list, loading, query,
  fetchList, search,
  save, remove
} = useCrud('menus', {
  pageSize: 1000,
  keywordFields: ['name'],
  defaultQuery: { keyword: '' }
})

// 类型标签映射(DictTag 自定义 map)
const typeMap = {
  dir: { label: '目录', type: 'warning' },
  menu: { label: '菜单', type: 'primary' }
}

// 搜索字段:菜单名称关键词
const searchFields = ref([
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '菜单名称' }
])

// 扁平列表 -> 树:parentId=0 或父节点缺失(搜索过滤后)视为根
const treeData = computed(() => buildTree(list.value))

function buildTree(items) {
  const map = new Map()
  items.forEach((it) => map.set(it.id, { ...it, children: [] }))
  const roots = []
  map.forEach((node) => {
    const parent = node.parentId && map.get(node.parentId)
    if (parent) parent.children.push(node)
    else roots.push(node)
  })
  // 按 sort 升序排列,并删除空 children(避免叶子节点出现展开箭头)
  const normalize = (nodes) => {
    nodes.sort((a, b) => (a.sort || 0) - (b.sort || 0))
    nodes.forEach((n) => {
      if (n.children.length) normalize(n.children)
      else delete n.children
    })
  }
  normalize(roots)
  return roots
}

// 上级菜单候选:仅目录可作为父级;编辑时排除自身及其后代,避免成环
const parentOptions = computed(() => {
  const excluded = form.id ? new Set([form.id, ...getDescendantIds(form.id)]) : new Set()
  return list.value.filter((m) => m.type === 'dir' && !excluded.has(m.id))
})

function getDescendantIds(id) {
  const result = []
  const collect = (pid) => {
    list.value
      .filter((m) => m.parentId === pid)
      .forEach((c) => {
        result.push(c.id)
        collect(c.id)
      })
  }
  collect(id)
  return result
}

// 抽屉与表单
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, name: '', parentId: 0, path: '', icon: '', type: 'dir', perm: '', sort: 1
})
const form = reactive(emptyForm())

const rules = {
  name: [{ required: true, message: '请输入菜单名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择菜单类型', trigger: 'change' }],
  path: [{ required: true, message: '请输入路由路径', trigger: 'blur' }],
  sort: [{ required: true, message: '请输入排序值', trigger: 'blur' }]
}

// 仅拷贝表单关心的字段,避免把树节点的 children 带进表单
function resetForm(data) {
  const base = emptyForm()
  if (data) {
    base.id = data.id
    base.name = data.name
    base.parentId = data.parentId
    base.path = data.path
    base.icon = data.icon
    base.type = data.type
    base.perm = data.perm
    base.sort = data.sort
  }
  Object.assign(form, base)
}

function openCreate() {
  resetForm()
  drawerVisible.value = true
}
function openCreateChild(row) {
  resetForm()
  form.parentId = row.id   // 父级设为当前行
  form.type = 'menu'       // 子节点默认按菜单创建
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
    // 显式构造 payload,剔除 children 等无关字段
    await save({
      id: form.id,
      name: form.name,
      parentId: form.parentId,
      path: form.path,
      icon: form.icon,
      type: form.type,
      perm: form.perm,
      sort: form.sort
    })
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

// 删除:存在子菜单时先拦截,需先处理子级
function onRemove(row) {
  if (row.children && row.children.length) {
    ElMessage.warning('「' + row.name + '」下还有子菜单,请先删除子菜单')
    return
  }
  remove(row.id, row.name)
}

// 导出全部菜单为 CSV(扁平结构)
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('菜单列表', list.value.map((r) => ({
    菜单名称: r.name,
    路由路径: r.path,
    图标: r.icon,
    类型: r.type === 'dir' ? '目录' : '菜单',
    权限标识: r.perm,
    排序: r.sort,
    上级ID: r.parentId
  })))
  ElMessage.success('已导出全部菜单')
}
</script>

<style scoped>
.menu-icon {
  vertical-align: middle;
  margin-right: 6px;
  color: var(--legal-primary);
}
.path-text {
  font-family: 'SFMono-Regular', Consolas, Monaco, monospace;
  font-size: 13px;
  color: #475569;
}
.perm-text {
  font-family: 'SFMono-Regular', Consolas, Monaco, monospace;
  font-size: 12px;
  color: #64748b;
}
.perm-empty { color: #cbd5e1; }
.tree-tip {
  margin-left: 8px;
  font-size: 13px;
  color: #94a3b8;
}
</style>
