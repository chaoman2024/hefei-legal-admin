<template>
  <PageContainer title="法律产品" subtitle="管理小程序「法律产品」货架：法律套餐 / 咨询券 / 文书代写 / 代办服务的上架与定价">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">上架产品</el-button>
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
        <el-button :icon="Download" plain @click="onExport">导出</el-button>
      </template>

      <el-table-column prop="productNo" label="产品编号" width="100" />
      <el-table-column prop="name" label="产品名称" min-width="220" show-overflow-tooltip />
      <el-table-column prop="category" label="分类" width="110" align="center">
        <template #default="{ row }"><DictTag :value="row.category" :map="categoryMap" /></template>
      </el-table-column>
      <el-table-column prop="price" label="价格" width="120" align="right" sortable>
        <template #default="{ row }">
          <span class="price">¥{{ formatMoney(row.price) }}</span>
          <span class="unit">/{{ row.unit }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="provider" label="服务机构" width="150" show-overflow-tooltip />
      <el-table-column prop="salesCount" label="销量" width="90" align="center" sortable />
      <el-table-column prop="stock" label="库存" width="90" align="center">
        <template #default="{ row }">
          <span :class="{ 'stock-zero': row.stock === 0 }">{{ row.stock }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="90" align="center">
        <template #default="{ row }"><DictTag :value="row.status" :map="statusMap" /></template>
      </el-table-column>
      <el-table-column label="操作" width="210" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button
            link
            :type="row.status === 'onsale' ? 'warning' : 'success'"
            :icon="row.status === 'onsale' ? SwitchButton : CircleCheck"
            :disabled="row.status === 'soldout'"
            @click="toggleSale(row)"
          >
            {{ row.status === 'onsale' ? '下架' : '上架' }}
          </el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.name)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <FormDrawer
      v-model="drawerVisible"
      :title="form.id ? '编辑产品' : '上架产品'"
      :submitting="submitting"
      @submit="handleSubmit"
      size="640px"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="产品名称" prop="name">
          <el-input v-model="form.name" placeholder="如：企业法律顾问年度套餐" maxlength="50" show-word-limit />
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
            <el-form-item label="服务机构" prop="provider">
              <el-select v-model="form.provider" placeholder="请选择机构" style="width: 100%">
                <el-option v-for="p in providerList" :key="p" :label="p" :value="p" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="8">
            <el-form-item label="售价(元)" prop="price">
              <el-input-number v-model="form.price" :min="0" :precision="0" :step="100" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="原价(元)" prop="originalPrice">
              <el-input-number v-model="form.originalPrice" :min="0" :precision="0" :step="100" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="计价单位" prop="unit">
              <el-select v-model="form.unit" placeholder="单位" style="width: 100%">
                <el-option v-for="u in unitList" :key="u" :label="u" :value="u" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="8">
            <el-form-item label="库存" prop="stock">
              <el-input-number v-model="form.stock" :min="0" :step="10" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="排序" prop="sort">
              <el-input-number v-model="form.sort" :min="0" :max="999" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="状态" prop="status">
              <el-select v-model="form.status" style="width: 100%">
                <el-option label="上架" value="onsale" />
                <el-option label="下架" value="offsale" />
                <el-option label="售罄" value="soldout" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="产品简介" prop="summary">
          <el-input v-model="form.summary" type="textarea" :rows="2" maxlength="120" show-word-limit
            placeholder="一句话卖点,展示在小程序列表" />
        </el-form-item>
        <el-form-item label="详细说明" prop="detail">
          <el-input v-model="form.detail" type="textarea" :rows="4" maxlength="500" show-word-limit
            placeholder="服务内容、交付方式、注意事项等" />
        </el-form-item>
      </el-form>
    </FormDrawer>
  </PageContainer>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { Plus, Edit, Delete, Download, SwitchButton, CircleCheck } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import FormDrawer from '@/components/FormDrawer.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'
import { formatMoney } from '@/utils/format'

const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('products', {
  keywordFields: ['name', 'productNo', 'provider'],
  defaultQuery: { keyword: '', category: '', status: '' }
})

const categoryList = ['法律套餐', '咨询券', '文书代写', '代办服务']
const providerList = ['天禾律所', '国信公证处', '长三角调解中心', '合肥仲裁委员会']
const unitList = ['年', '次', '份', '项', '小时']
const categoryMap = {
  法律套餐: { label: '法律套餐', type: 'primary' },
  咨询券: { label: '咨询券', type: 'success' },
  文书代写: { label: '文书代写', type: 'warning' },
  代办服务: { label: '代办服务', type: 'danger' }
}
const statusMap = {
  onsale: { label: '上架', type: 'success' },
  offsale: { label: '下架', type: 'info' },
  soldout: { label: '售罄', type: 'warning' }
}

const searchFields = [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '名称/编号/机构' },
  { prop: 'category', label: '分类', type: 'select', options: [
    { label: '全部', value: '' }, ...categoryList.map((c) => ({ label: c, value: c }))
  ] },
  { prop: 'status', label: '状态', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '上架', value: 'onsale' },
    { label: '下架', value: 'offsale' },
    { label: '售罄', value: 'soldout' }
  ] }
]

const drawerVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const emptyForm = () => ({
  id: null, productNo: '', name: '', category: '法律套餐', provider: '天禾律所',
  price: 0, originalPrice: 0, unit: '次', stock: 50, sort: 100,
  status: 'onsale', salesCount: 0, summary: '', detail: ''
})
const form = reactive(emptyForm())

const rules = {
  name: [{ required: true, message: '请输入产品名称', trigger: 'blur' }],
  category: [{ required: true, message: '请选择分类', trigger: 'change' }],
  provider: [{ required: true, message: '请选择服务机构', trigger: 'change' }],
  price: [{ required: true, message: '请输入售价', trigger: 'blur' }],
  unit: [{ required: true, message: '请选择计价单位', trigger: 'change' }]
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

// 上架/下架切换(售罄状态不允许直接切,需先编辑补库存)
function toggleSale(row) {
  const newStatus = row.status === 'onsale' ? 'offsale' : 'onsale'
  update(row.id, { ...row, status: newStatus })
  ElMessage.success((newStatus === 'onsale' ? '已上架：' : '已下架：') + row.name)
}

function onExport() {
  const rows = list.value.map((r) => ({
    产品编号: r.productNo, 产品名称: r.name, 分类: r.category, 服务机构: r.provider,
    售价: r.price, 计价单位: r.unit, 库存: r.stock, 销量: r.salesCount,
    状态: statusMap[r.status]?.label || r.status
  }))
  exportToCsv('法律产品_' + Date.now(), rows)
  ElMessage.success('已导出当前页 ' + rows.length + ' 条')
}
</script>

<style scoped>
.price { color: var(--legal-gold, #C9A84C); font-weight: 600; }
.unit { color: var(--el-text-color-secondary); font-size: 12px; }
.stock-zero { color: var(--el-color-danger); }
</style>
