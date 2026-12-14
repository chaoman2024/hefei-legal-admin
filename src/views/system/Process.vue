<template>
  <PageContainer title="流程管理" subtitle="为合同/行政/采购/入驻等事项绘制审批流程">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增流程</el-button>
    </template>

    <!-- 搜索:关键词(流程名)+ 业务类型 -->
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

      <el-table-column prop="name" label="流程名" min-width="200" show-overflow-tooltip />
      <el-table-column prop="bizType" label="业务类型" width="120" align="center">
        <template #default="{ row }">
          <el-tag size="small" :type="bizTagType(row.bizType)">{{ row.bizType }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="nodeCount" label="节点数" width="90" align="center" sortable />
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" /></template>
      </el-table-column>
      <el-table-column prop="createTime" label="创建时间" width="160" align="center" />
      <el-table-column label="操作" width="300" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button link type="success" :icon="Share" @click="openDesigner(row)">设计流程</el-button>
          <el-button link :type="row.status === 'active' ? 'info' : 'warning'" @click="toggleStatus(row)">
            {{ row.status === 'active' ? '停用' : '启用' }}
          </el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.name)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增/编辑流程表单 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑流程' : '新增流程'"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="流程名" prop="name">
          <el-input v-model="form.name" placeholder="请输入流程名称" maxlength="40" show-word-limit />
        </el-form-item>
        <el-form-item label="业务类型" prop="bizType">
          <el-select v-model="form.bizType" placeholder="请选择业务类型" style="width: 100%">
            <el-option v-for="t in bizTypes" :key="t" :label="t" :value="t" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio value="active">启用</el-radio>
            <el-radio value="draft">草稿</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
    </FormDrawer>

    <!-- 流程设计抽屉:用 el-steps 预览 + 节点列表增删 -->
    <FormDrawer
      v-model="designerVisible"
      :title="'设计流程 · ' + designerName"
      :size="640"
      :submitting="designerSaving"
      submit-text="保存流程"
      @submit="saveDesign"
    >
      <div class="designer">
        <!-- 审批节点可视化预览 -->
        <el-steps
          v-if="nodes.length"
          :active="nodes.length"
          align-center
          finish-status="success"
          class="designer-steps"
        >
          <el-step
            v-for="(n, i) in nodes"
            :key="i"
            :title="n.name || '未命名节点'"
            :description="n.approver || '未指定审批人'"
          />
        </el-steps>
        <el-empty v-else description="暂无审批节点,点击下方按钮添加" :image-size="80" />

        <!-- 节点编辑列表:每节点含 名称 + 审批人 + 审批条件 -->
        <div v-for="(node, idx) in nodes" :key="idx" class="node-card">
          <div class="node-head">
            <span class="node-index">节点 {{ idx + 1 }}</span>
            <div class="node-ops">
              <el-button link :icon="Top" :disabled="idx === 0" @click="moveNode(idx, -1)">上移</el-button>
              <el-button link :icon="Bottom" :disabled="idx === nodes.length - 1" @click="moveNode(idx, 1)">下移</el-button>
              <el-button link type="danger" :icon="Delete" @click="removeNode(idx)">删除</el-button>
            </div>
          </div>
          <el-form label-width="76px" class="node-form">
            <el-form-item label="节点名称">
              <el-input v-model="node.name" placeholder="如:部门负责人审批" maxlength="30" />
            </el-form-item>
            <el-form-item label="审批人">
              <el-select v-model="node.approver" placeholder="选择审批人" style="width: 100%">
                <el-option v-for="a in approverOptions" :key="a" :label="a" :value="a" />
              </el-select>
            </el-form-item>
            <el-form-item label="审批条件">
              <el-input v-model="node.condition" placeholder="如:金额 ≤ 5万元 / 无条件直接审批" maxlength="60" />
            </el-form-item>
          </el-form>
        </div>

        <el-button type="primary" plain :icon="Plus" class="add-node-btn" @click="addNode">
          添加审批节点
        </el-button>
      </div>
    </FormDrawer>
  </PageContainer>
</template>

<script setup>
// 流程管理 - 审批流程的增删改查 + 在线流程设计
import { ref, reactive } from 'vue'
import { Plus, Edit, Delete, Download, Share, Top, Bottom } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// 资源名 processes -> GET /api/processes
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('processes', {
  keywordFields: ['name'],
  defaultQuery: { keyword: '', bizType: '' }
})

// 业务类型字典
const bizTypes = ['合同', '行政', '采购', '入驻']
// 审批人候选(演示数据)
const approverOptions = ['部门负责人', '分管领导', '财务主管', '法务专员', '管委会主任', '运营组']

// 搜索字段:关键词(name)+ 业务类型
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '流程名称' },
  { prop: 'bizType', label: '业务类型', type: 'select', options: [
    { label: '全部', value: '' },
    ...bizTypes.map((t) => ({ label: t, value: t }))
  ] }
]

// 业务类型标签配色
function bizTagType(t) {
  return { 合同: 'primary', 行政: 'success', 采购: 'warning', 入驻: 'danger' }[t] || 'info'
}

// ---------------- 新增/编辑流程 ----------------
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, name: '', bizType: '合同', nodeCount: 0, status: 'draft', nodes: []
})
const form = reactive(emptyForm())

const rules = {
  name: [{ required: true, message: '请输入流程名称', trigger: 'blur' }],
  bizType: [{ required: true, message: '请选择业务类型', trigger: 'change' }]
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
    // 新增时若无创建时间则补当前时间
    if (!form.id && !form.createTime) {
      form.createTime = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
    }
    await save({ ...form })
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

// 行内:启用/停用
async function toggleStatus(row) {
  const next = row.status === 'active' ? 'draft' : 'active'
  await update(row.id, { ...row, status: next })
}

// ---------------- 流程设计 ----------------
const designerVisible = ref(false)
const designerSaving = ref(false)
const designerName = ref('')
const designerRow = ref(null)
// 本地维护的审批节点数组(演示)
const nodes = ref([])

function openDesigner(row) {
  designerRow.value = row
  designerName.value = row.name
  // 深拷贝行上已有节点,避免直接改动列表数据
  nodes.value = Array.isArray(row.nodes)
    ? row.nodes.map((n) => ({ name: n.name, approver: n.approver, condition: n.condition }))
    : []
  designerVisible.value = true
}

function addNode() {
  nodes.value.push({ name: '', approver: '', condition: '无条件直接审批' })
}
function removeNode(idx) {
  nodes.value.splice(idx, 1)
}
// 节点上移/下移
function moveNode(idx, dir) {
  const target = idx + dir
  if (target < 0 || target >= nodes.value.length) return
  const arr = nodes.value
  ;[arr[idx], arr[target]] = [arr[target], arr[idx]]
}

async function saveDesign() {
  // 校验节点完整性
  if (!nodes.value.length) {
    ElMessage.warning('请至少添加一个审批节点')
    return
  }
  const invalid = nodes.value.some((n) => !n.name || !n.approver)
  if (invalid) {
    ElMessage.warning('每个节点的名称与审批人均为必填')
    return
  }
  designerSaving.value = true
  try {
    const row = designerRow.value
    // 同步节点数据 + 节点数到该流程
    await update(row.id, { ...row, nodes: nodes.value, nodeCount: nodes.value.length })
    designerVisible.value = false
    ElMessage.success('流程设计已保存')
  } finally {
    designerSaving.value = false
  }
}

// CSV 导出当前页
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('审批流程', list.value.map((r) => ({
    流程名: r.name, 业务类型: r.bizType, 节点数: r.nodeCount,
    状态: r.status === 'active' ? '启用' : '草稿', 创建时间: r.createTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>

<style scoped>
.designer-steps {
  margin: 8px 0 24px;
}
.node-card {
  border: 1px solid #ebeef5;
  border-radius: 6px;
  padding: 14px 16px 2px;
  margin-bottom: 14px;
  background: #fafafa;
}
.node-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}
.node-index {
  font-weight: 600;
  color: var(--legal-primary);
}
.node-ops :deep(.el-button) {
  margin-left: 4px;
}
.add-node-btn {
  width: 100%;
  margin-top: 4px;
}
</style>
