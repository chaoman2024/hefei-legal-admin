<template>
  <el-tag :type="cfg.type" :effect="effect" size="small">{{ cfg.label }}</el-tag>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  value: [String, Number, Boolean],
  // 自定义映射 { key: { label, type } }
  map: { type: Object, default: () => ({}) },
  effect: { type: String, default: 'light' }
})

const builtin = {
  // 通用状态
  active: { label: '启用', type: 'success' },
  inactive: { label: '停用', type: 'info' },
  open: { label: '开放', type: 'success' },
  paused: { label: '暂停', type: 'warning' },
  published: { label: '已发布', type: 'success' },
  draft: { label: '草稿', type: 'info' },
  offline: { label: '已下架', type: 'info' },
  pending: { label: '待处理', type: 'warning' },
  assigned: { label: '已分派', type: 'primary' },
  processing: { label: '处理中', type: 'primary' },
  completed: { label: '已完成', type: 'success' },
  replied: { label: '已回复', type: 'success' },
  rejected: { label: '已驳回', type: 'danger' },
  closed: { label: '已关闭', type: 'info' },
  // 评价
  good: { label: '好评', type: 'success' },
  medium: { label: '中评', type: 'warning' },
  bad: { label: '差评', type: 'danger' },
  // 风险
  high: { label: '高', type: 'danger' },
  low: { label: '低', type: 'info' },
  // 布尔
  true: { label: '是', type: 'success' },
  false: { label: '否', type: 'info' }
}

const cfg = computed(() => {
  const merged = { ...builtin, ...props.map }
  return merged[String(props.value)] || { label: props.value, type: 'info' }
})
</script>
