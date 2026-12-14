<template>
  <div class="error-page">
    <div class="error-card">
      <div class="error-code">403</div>
      <div class="error-deco"></div>
      <h2 class="error-title">访问被拒绝</h2>
      <p class="error-desc">您没有权限访问此页面，请联系管理员</p>
      <div class="error-actions">
        <el-button type="primary" size="large" @click="goHome">返回首页</el-button>
        <el-button size="large" @click="handleLogout">退出登录</el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()

function goHome() {
  router.push('/')
}

async function handleLogout() {
  try {
    await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
      type: 'warning',
      confirmButtonText: '确定',
      cancelButtonText: '取消'
    })
    userStore.logout()
    router.push('/login')
  } catch (e) {
    // cancelled
  }
}
</script>

<style scoped>
.error-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f5f7fa 0%, #e8eef7 100%);
  padding: 24px;
}

.error-card {
  position: relative;
  width: 100%;
  max-width: 520px;
  padding: 56px 40px 48px;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 12px 40px rgba(26, 58, 110, 0.08);
  text-align: center;
}

.error-code {
  font-size: 140px;
  font-weight: 800;
  line-height: 1;
  letter-spacing: -4px;
  color: var(--legal-primary);
  text-shadow: 0 6px 16px rgba(26, 58, 110, 0.15);
}

.error-deco {
  width: 64px;
  height: 4px;
  margin: 16px auto 24px;
  border-radius: 2px;
  background: var(--legal-primary);
}

.error-title {
  margin: 0 0 12px;
  font-size: 22px;
  font-weight: 600;
  color: #1f2937;
}

.error-desc {
  margin: 0 0 32px;
  font-size: 14px;
  color: #6b7280;
  line-height: 1.6;
}

.error-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
}
</style>
