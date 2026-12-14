<template>
  <div class="page-container">
    <div v-if="title || $slots.actions" class="page-header">
      <div class="page-title">
        <span class="title-bar"></span>
        <span>{{ title }}</span>
        <span v-if="subtitle" class="page-subtitle">{{ subtitle }}</span>
      </div>
      <div class="page-actions">
        <slot name="actions" />
      </div>
    </div>
    <div class="page-body">
      <slot />
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: String,
  subtitle: String
})
</script>

<style scoped>
.page-container { padding: 20px; }
.page-header {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 18px;
}
.page-title {
  display: flex; align-items: center; gap: 10px;
  font-size: 18px; font-weight: 700; color: #1f2937;
}
.title-bar {
  display: inline-block; width: 4px; height: 18px;
  background: linear-gradient(180deg, var(--legal-primary), var(--legal-gold));
  border-radius: 2px;
}
.page-subtitle { font-size: 12px; color: #9ca3af; font-weight: normal; margin-left: 10px; }
.page-body { }
</style>
