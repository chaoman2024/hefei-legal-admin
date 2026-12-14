<template>
  <div class="search-form legal-card" v-if="fields.length">
    <el-form :inline="true" :model="model" @submit.prevent>
      <el-form-item
        v-for="f in fields"
        :key="f.prop"
        :label="f.label"
      >
        <!-- 文本输入 -->
        <el-input
          v-if="!f.type || f.type === 'input'"
          v-model="model[f.prop]"
          :placeholder="f.placeholder || '请输入'"
          clearable
          style="width: 180px"
          @keyup.enter="emitSearch"
        />
        <!-- 下拉选择 -->
        <el-select
          v-else-if="f.type === 'select'"
          v-model="model[f.prop]"
          :placeholder="f.placeholder || '请选择'"
          clearable
          style="width: 160px"
        >
          <el-option
            v-for="opt in f.options"
            :key="opt.value"
            :label="opt.label"
            :value="opt.value"
          />
        </el-select>
        <!-- 日期范围 -->
        <el-date-picker
          v-else-if="f.type === 'daterange'"
          v-model="model[f.prop]"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          value-format="YYYY-MM-DD"
          style="width: 240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :icon="Search" @click="emitSearch">查询</el-button>
        <el-button :icon="Refresh" @click="reset">重置</el-button>
      </el-form-item>
    </el-form>
  </div>
</template>

<script setup>
import { reactive, watch } from 'vue'
import { Search, Refresh } from '@element-plus/icons-vue'

const props = defineProps({
  // [{ prop, label, type, options, placeholder }]
  fields: { type: Array, default: () => [] },
  modelValue: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['update:modelValue', 'search', 'reset'])

const model = reactive({ ...props.modelValue })

// 初始化默认值
props.fields.forEach((f) => {
  if (!(f.prop in model)) model[f.prop] = f.default ?? ''
})

watch(model, () => emit('update:modelValue', { ...model }), { deep: true })

function emitSearch() {
  emit('update:modelValue', { ...model })
  emit('search', { ...model })
}
function reset() {
  props.fields.forEach((f) => { model[f.prop] = f.default ?? '' })
  emit('update:modelValue', { ...model })
  emit('reset')
  emit('search', { ...model })
}
</script>

<style scoped>
.search-form { margin-bottom: 16px; padding-bottom: 2px; }
.search-form :deep(.el-form-item) { margin-bottom: 14px; margin-right: 16px; }
</style>
