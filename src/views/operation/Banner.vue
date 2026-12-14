<template>
  <PageContainer title="信息管理" subtitle="管理移动端首页轮播图与跳转配置">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增轮播图</el-button>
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

      <!-- 图片缩略图 -->
      <el-table-column label="图片" width="120" align="center">
        <template #default="{ row }">
          <el-image
            :src="row.image || placeholder"
            :preview-src-list="[row.image || placeholder]"
            fit="cover"
            preview-teleported
            style="width: 80px; height: 45px; border-radius: 4px"
          >
            <template #error>
              <div class="img-fallback">无图</div>
            </template>
          </el-image>
        </template>
      </el-table-column>
      <el-table-column prop="title" label="标题" min-width="200" show-overflow-tooltip />
      <!-- 跳转类型 -->
      <el-table-column prop="linkType" label="跳转类型" width="120" align="center">
        <template #default="{ row }">
          <el-tag size="small" :type="linkTypeTagType(row.linkType)">{{ linkTypeLabel(row.linkType) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="linkTarget" label="跳转目标" min-width="160" show-overflow-tooltip>
        <template #default="{ row }">
          <span>{{ row.linkType === 'none' ? '—' : (row.linkTarget || '—') }}</span>
        </template>
      </el-table-column>
      <!-- 排序:行内上移/下移 -->
      <el-table-column prop="sort" label="排序" width="130" align="center" sortable>
        <template #default="{ row, $index }">
          <span style="margin-right: 8px">{{ row.sort }}</span>
          <el-button link type="primary" :icon="Top" :disabled="$index === 0" @click="moveUp($index)" />
          <el-button link type="primary" :icon="Bottom" :disabled="$index === list.length - 1" @click="moveDown($index)" />
        </template>
      </el-table-column>
      <!-- 状态:DictTag 渲染 -->
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.status" /></template>
      </el-table-column>
      <el-table-column prop="createTime" label="创建时间" width="160" align="center" />
      <el-table-column label="操作" width="200" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button link :type="row.status === 'active' ? 'info' : 'success'" @click="toggleStatus(row)">
            {{ row.status === 'active' ? '停用' : '启用' }}
          </el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.title)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 新增/编辑抽屉 -->
    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑轮播图' : '新增轮播图'"
      :size="560"
      :submitting="submitting"
      @submit="handleSubmit"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入轮播图标题" maxlength="40" show-word-limit />
        </el-form-item>
        <el-form-item label="图片URL" prop="image">
          <el-input v-model="form.image" placeholder="请输入图片链接(支持上传后回填)" />
        </el-form-item>
        <!-- 图片预览 -->
        <el-form-item label="图片预览">
          <el-image
            :src="form.image || placeholder"
            fit="cover"
            style="width: 200px; height: 112px; border-radius: 6px; border: 1px solid var(--el-border-color)"
          >
            <template #error>
              <div class="img-fallback" style="width: 200px; height: 112px">暂无图片</div>
            </template>
          </el-image>
        </el-form-item>
        <el-form-item label="跳转类型" prop="linkType">
          <el-select v-model="form.linkType" placeholder="请选择跳转类型" style="width: 100%" @change="onLinkTypeChange">
            <el-option v-for="opt in linkTypeOptions" :key="opt.value" :label="opt.label" :value="opt.value" />
          </el-select>
        </el-form-item>
        <!-- 跳转目标:仅在需要跳转时显示 -->
        <el-form-item v-if="form.linkType !== 'none'" label="跳转目标" prop="linkTarget">
          <el-input v-model="form.linkTarget" :placeholder="linkTargetPlaceholder" />
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number v-model="form.sort" :min="0" :max="999" controls-position="right" style="width: 160px" />
          <span class="form-tip">数值越小越靠前</span>
        </el-form-item>
        <el-form-item label="状态">
          <el-switch
            v-model="form.status"
            active-value="active"
            inactive-value="inactive"
            active-text="启用"
            inactive-text="停用"
          />
        </el-form-item>
      </el-form>
    </FormDrawer>
  </PageContainer>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { Plus, Edit, Delete, Download, Top, Bottom } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'

// 占位图(无图片或加载失败时使用):内联 SVG data-URI,不依赖外部网络
const placeholder = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
    <rect width="320" height="180" fill="#f0f3f9"/>
    <rect x="0.5" y="0.5" width="319" height="179" fill="none" stroke="#dde4ee"/>
    <g fill="#aeb8c8">
      <rect x="120" y="62" width="80" height="56" rx="4" fill="none" stroke="#aeb8c8" stroke-width="2"/>
      <circle cx="142" cy="82" r="7"/>
      <path d="M128 112l22-24 16 16 12-10 18 18z"/>
    </g>
    <text x="160" y="146" font-family="-apple-system,sans-serif" font-size="13" fill="#9aa4b5" text-anchor="middle">暂无图片</text>
  </svg>`
)

// 跳转类型字典
const linkTypeOptions = [
  { label: '活动页', value: 'activity' },
  { label: '政策详情', value: 'policy' },
  { label: '无跳转', value: 'none' }
]
const linkTypeLabel = (v) => linkTypeOptions.find((o) => o.value === v)?.label || v || '—'
const linkTypeTagType = (v) => ({ activity: 'success', policy: 'warning', none: 'info' }[v] || 'info')

// CRUD:资源名 banners -> GET /api/banners
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('banners', {
  keywordFields: ['title', 'linkTarget'],
  defaultQuery: { keyword: '', linkType: '', status: '' }
})

// 搜索栏配置
const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '标题/跳转目标' },
  { prop: 'linkType', label: '跳转类型', type: 'select', options: [
    { label: '全部', value: '' }, ...linkTypeOptions
  ] },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' }, { label: '启用', value: 'active' }, { label: '停用', value: 'inactive' }
  ] }
]

// 表单
const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, title: '', image: '', linkType: 'none', linkTarget: '', sort: 0, status: 'active'
})
const form = reactive(emptyForm())

// 跳转目标输入提示随类型变化
const linkTargetPlaceholder = computed(() => ({
  activity: '请输入活动ID或活动页路径',
  policy: '请输入政策ID或政策详情路径'
}[form.linkType] || '请输入跳转目标'))

// 表单校验规则
const rules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  image: [{ required: true, message: '请输入图片URL', trigger: 'blur' }],
  linkType: [{ required: true, message: '请选择跳转类型', trigger: 'change' }],
  linkTarget: [{
    validator: (_rule, value, callback) => {
      // 非"无跳转"类型时,跳转目标必填
      if (form.linkType !== 'none' && !value) {
        callback(new Error('请输入跳转目标'))
      } else {
        callback()
      }
    },
    trigger: 'blur'
  }],
  sort: [{ required: true, message: '请输入排序值', trigger: 'blur' }]
}

function resetForm(data) {
  Object.assign(form, emptyForm(), data || {})
}

// 切换跳转类型:选择"无跳转"时清空目标
function onLinkTypeChange(val) {
  if (val === 'none') form.linkTarget = ''
}

function openCreate() {
  resetForm()
  // 新增时排序默认排在已有数据之后
  form.sort = (list.value.reduce((max, r) => Math.max(max, Number(r.sort) || 0), 0)) + 1
  drawerVisible.value = true
}
function openEdit(row) {
  resetForm(row)
  drawerVisible.value = true
}

// 提交新增/编辑
async function handleSubmit() {
  await formRef.value.validate()
  submitting.value = true
  try {
    // 新增时补充创建时间
    if (!form.id) {
      form.createTime = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
    }
    await save({ ...form })
    drawerVisible.value = false
  } finally {
    submitting.value = false
  }
}

// 启用/停用切换
async function toggleStatus(row) {
  const next = row.status === 'active' ? 'inactive' : 'active'
  await update(row.id, { ...row, status: next })
}

// 上移:与上一行交换 sort 值
async function moveUp(index) {
  if (index <= 0) return
  await swapSort(list.value[index], list.value[index - 1])
}
// 下移:与下一行交换 sort 值
async function moveDown(index) {
  if (index >= list.value.length - 1) return
  await swapSort(list.value[index], list.value[index + 1])
}
// 交换两行的 sort 后分别 update,刷新顺序
async function swapSort(a, b) {
  const sortA = a.sort
  const sortB = b.sort
  await update(a.id, { ...a, sort: sortB })
  await update(b.id, { ...b, sort: sortA })
  ElMessage.success('排序已调整')
  fetchList()
}

// 导出当前页 CSV
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  exportToCsv('首页轮播图', list.value.map((r) => ({
    标题: r.title,
    图片URL: r.image,
    跳转类型: linkTypeLabel(r.linkType),
    跳转目标: r.linkType === 'none' ? '' : (r.linkTarget || ''),
    排序: r.sort,
    状态: r.status === 'active' ? '启用' : '停用',
    创建时间: r.createTime
  })))
  ElMessage.success('已导出当前页数据')
}
</script>

<style scoped>
/* 图片加载失败/无图占位 */
.img-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 80px;
  height: 45px;
  background: #f5f7fa;
  color: #909399;
  font-size: 12px;
  border-radius: 4px;
}
.form-tip {
  margin-left: 12px;
  color: #909399;
  font-size: 12px;
}
</style>
