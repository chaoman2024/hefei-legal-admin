<template>
  <div class="rich-editor" style="border: 1px solid #dcdfe6; border-radius: 4px; overflow: hidden">
    <Toolbar
      :editor="editorRef"
      :default-config="toolbarConfig"
      mode="default"
      style="border-bottom: 1px solid #e5e7eb"
    />
    <Editor
      :model-value="modelValue"
      :default-config="editorConfig"
      mode="default"
      :style="{ height: height, overflowY: 'hidden' }"
      @on-created="handleCreated"
      @on-change="(e) => $emit('update:modelValue', e.getHtml())"
    />
  </div>
</template>

<script setup>
import { ref, shallowRef, onBeforeUnmount } from 'vue'
import '@wangeditor/editor/dist/css/style.css'
import { Editor, Toolbar } from '@wangeditor/editor-for-vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  height: { type: String, default: '320px' },
  placeholder: { type: String, default: '请输入内容...' }
})
defineEmits(['update:modelValue'])

const editorRef = shallowRef()

// 工具栏精简(去掉视频/全屏等演示用不到的)
const toolbarConfig = {
  excludeKeys: ['group-video', 'fullScreen', 'insertTable']
}
const editorConfig = ref({
  placeholder: props.placeholder,
  // 演示环境图片直接转 base64,不走上传接口
  MENU_CONF: {
    uploadImage: {
      base64LimitSize: 5 * 1024 * 1024,
      customUpload(file, insertFn) {
        const reader = new FileReader()
        reader.onload = () => insertFn(reader.result, file.name, '')
        reader.readAsDataURL(file)
      }
    }
  }
})

function handleCreated(editor) {
  editorRef.value = editor
}

onBeforeUnmount(() => {
  const editor = editorRef.value
  if (editor) editor.destroy()
})
</script>
