<template>
  <div class="data-table legal-card">
    <!-- 工具栏 -->
    <div v-if="$slots.toolbar || showRefresh" class="table-toolbar">
      <div class="toolbar-left">
        <slot name="toolbar" />
      </div>
      <div class="toolbar-right">
        <el-tooltip content="刷新">
          <el-button :icon="Refresh" circle @click="$emit('refresh')" />
        </el-tooltip>
      </div>
    </div>

    <!-- 表格 -->
    <el-table
      :data="data"
      v-loading="loading"
      stripe
      border
      row-key="id"
      @selection-change="(rows) => $emit('selection-change', rows)"
      :height="height"
    >
      <el-table-column v-if="selectable" type="selection" width="48" reserve-selection />
      <el-table-column v-if="showIndex" type="index" label="#" width="56" align="center" />
      <slot />
      <!-- 统一空态:加载中不渲染(避免与 loading 遮罩重叠) -->
      <template #empty>
        <el-empty v-if="!loading" :image-size="90" :description="emptyText" />
      </template>
    </el-table>

    <!-- 分页 -->
    <div v-if="total > 0" class="table-pager">
      <el-pagination
        :current-page="page"
        :page-size="pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        background
        @current-change="(p) => $emit('update:page', p)"
        @size-change="(s) => { $emit('update:pageSize', s); $emit('update:page', 1) }"
      />
    </div>
  </div>
</template>

<script setup>
import { Refresh } from '@element-plus/icons-vue'

defineProps({
  data: { type: Array, default: () => [] },
  loading: Boolean,
  total: { type: Number, default: 0 },
  page: { type: Number, default: 1 },
  pageSize: { type: Number, default: 10 },
  selectable: Boolean,
  showIndex: { type: Boolean, default: true },
  showRefresh: { type: Boolean, default: true },
  height: [String, Number],
  emptyText: { type: String, default: '暂无数据' }
})

defineEmits(['update:page', 'update:pageSize', 'selection-change', 'refresh'])
</script>

<style scoped>
.data-table { padding: 16px; }
.table-toolbar {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 12px;
}
.toolbar-left { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.table-pager { display: flex; justify-content: flex-end; margin-top: 16px; }
</style>
