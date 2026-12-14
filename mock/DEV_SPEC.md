# 业务页开发规范(供页面开发参考)

所有列表型业务页严格遵循"新闻资讯/用户管理"样板范式。**禁止**自创布局或重复造轮子,必须复用以下既有基础设施。

## 必须复用的基础设施

### 通用组件(import 自 @/components/)
- `PageContainer.vue` — 页面外壳。props: `title`、`subtitle`;具名插槽 `#actions`(右上角按钮区)、默认插槽(页面主体)
- `SearchForm.vue` — 搜索栏。props: `fields`(数组)、`v-model`(query对象);事件 `@search`。field 结构:`{ prop, label, type:'input'|'select'|'daterange', options:[{label,value}], placeholder, default }`
- `DataTable.vue` — 表格+分页。props: `data`、`loading`、`total`、`page`、`pageSize`、`selectable`(开多选)、`emptyText`(默认"暂无数据");事件 `@update:page`、`@update:pageSize`、`@selection-change`、`@refresh`;具名插槽 `#toolbar`(表格上方左侧按钮区)、`#empty`(自定义空态,默认渲染 `el-empty`,与 loading 互斥);默认插槽放 `<el-table-column>`
- `FormDrawer.vue` — 抽屉表单。props: `v-model`(显隐)、`title`、`size`(默认520,**注意是 `size` 不是 `width`,el-drawer 透传**)、`submitting`、`submitText`;事件 `@submit`;默认插槽放 `<el-form>`
- `DictTag.vue` — 状态标签。props: `value`、`map`(自定义映射)。内置 active/inactive/published/draft/offline/pending/processing/completed/replied/good/medium/bad/high/low 等
- `RichEditor.vue` — 富文本。props: `v-model`、`height`、`placeholder`

### useCrud 组合式函数(import 自 @/composables/useCrud)
```js
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  save, update, remove, batchRemove, onSelectionChange
} = useCrud('资源名', {
  keywordFields: ['字段1', '字段2'],   // 关键词模糊匹配的字段
  defaultQuery: { keyword: '', status: '' }  // 默认查询条件
})
```
- `save(payload)` — 有 id 走更新,无 id 走新增,自动 toast
- `remove(id, name)` — 带确认弹窗
- `batchRemove()` — 批量删除选中项
- `update(id, payload)` — 直接更新(用于状态切换等行内操作)

### 工具
- `exportToCsv(filename, rows)` from `@/utils/export` — CSV 导出
- `formatDate/formatDateTime/formatRelative/formatMoney` from `@/utils/format`
- `request` from `@/api/request` — 需要额外接口时用(如下拉数据)

## 资源名 = mock 接口路径 = seed 集合名
列表查询走 `GET /api/{资源名}`,支持 page/pageSize/keyword/_keywordFields/任意字段精确筛选/sortBy/sortOrder。

## 加资源三步法
1. **`mock/seed.js`** 加数据集(用 `gen(n, (id, i) => ({...}))`),并 **bump `SEED_VERSION`**——否则旧浏览器 localStorage 挡住新 seed,演示空白。
2. **`mock/handlers/index.js`** 的 `RESOURCES` 数组加 resource 名,通用 `crudHandlers` 自动生成 6 个 REST 端点(GET 列表/GET 详情/POST/PUT/PATCH/DELETE)。需要特殊接口(如统计聚合、状态机操作)单独写在 `specialHandlers`。
3. **`src/router/modules/index.js`** 加路由,挂在对应 group children 数组,meta 至少给 `title/icon/perm`。

## 页面标准结构
```vue
<template>
  <PageContainer title="xx管理" subtitle="一句话说明">
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增</el-button>
    </template>
    <SearchForm :fields="searchFields" v-model="query" @search="search" />
    <DataTable :data="list" :loading="loading" :total="total" :page="page" :page-size="pageSize"
      selectable @update:page="onPageChange" @update:pageSize="onPageSizeChange"
      @selection-change="onSelectionChange" @refresh="fetchList">
      <template #toolbar>
        <el-button type="danger" plain :icon="Delete" :disabled="!selection.length" @click="batchRemove">批量删除</el-button>
        <el-button :icon="Download" plain @click="onExport">导出</el-button>
      </template>
      <el-table-column ... />
      <el-table-column label="操作" width="xxx" align="center" fixed="right">
        <template #default="{ row }"> ...行内按钮... </template>
      </el-table-column>
    </DataTable>
    <FormDrawer v-model="drawerVisible" :title="form.id ? '编辑' : '新增'" :submitting="submitting" @submit="handleSubmit">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px"> ... </el-form>
    </FormDrawer>
  </PageContainer>
</template>
```

## 硬性要求
1. `<script setup>` + Composition API,中文注释
2. 图标从 `@element-plus/icons-vue` 具名 import(Plus/Edit/Delete/Download/View/Check/Close 等)
3. 状态/类型字段用 `<DictTag>` 或 `<el-tag>` 渲染,不要裸文本
4. 表单必填项写 `rules`,提交前 `await formRef.value.validate()`
5. 主色 `var(--legal-primary)`,金色 `var(--legal-gold)`
6. 详情查看:简单的用 `el-drawer` 只读展示或 `ElMessageBox`,复杂的(工单/报修等有流程的)可用带步骤条/时间线的抽屉
7. 文件用 Write 工具整体写入,完整可运行;覆盖占位页前先 Read 一次
8. 不要 import 不存在的东西;Element 组件靠自动导入,无需手动 import el-xxx
9. 饼图/统计聚合的 groupBy 字段必须用 seed 里真实存在且非空的字段——状态枚举优先用中文 `statusName`(订单/AI 咨询/案件委托等),不要用英文 `status`(会显示 unpaid/paid 而非"未支付/已支付")
10. 改完 seed 跑一次 `npm run verify:stats`,23 项契约 + 11 维度饼图字段断言通过再提交
