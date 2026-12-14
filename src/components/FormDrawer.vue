<template>
  <el-drawer
    :model-value="modelValue"
    :title="title"
    :size="size"
    :close-on-click-modal="false"
    @update:model-value="(v) => $emit('update:modelValue', v)"
    @closed="$emit('closed')"
  >
    <div class="drawer-body">
      <slot />
    </div>
    <template #footer>
      <div class="drawer-footer">
        <el-button @click="$emit('update:modelValue', false)">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="$emit('submit')">
          {{ submitText }}
        </el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script setup>
defineProps({
  modelValue: Boolean,
  title: { type: String, default: '编辑' },
  size: { type: [String, Number], default: 520 },
  submitting: Boolean,
  submitText: { type: String, default: '保存' }
})
defineEmits(['update:modelValue', 'submit', 'closed'])
</script>

<style scoped>
.drawer-body { padding-bottom: 16px; }
.drawer-footer { text-align: right; }
</style>
