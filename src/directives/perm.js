// v-perm 按钮级权限指令
// 用法:<el-button v-perm="'system:user:add'">新增</el-button>
//      <el-button v-perm="['a','b']">至少一个权限</el-button>
import { useUserStore } from '@/stores/user'

export const permDirective = {
  mounted(el, binding) {
    const userStore = useUserStore()
    const value = binding.value
    if (!value) return

    let ok = false
    if (Array.isArray(value)) {
      ok = value.some((k) => userStore.hasPerm(k))
    } else {
      ok = userStore.hasPerm(value)
    }

    if (!ok) {
      el.parentNode && el.parentNode.removeChild(el)
    }
  }
}

export function registerDirectives(app) {
  app.directive('perm', permDirective)
}
