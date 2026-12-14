<template>
  <div class="login-container">
    <div class="login-card">
      <div class="login-header">
        <img class="logo-img" :src="baseUrl + 'logo.png'" alt="合肥法务区" />
        <h1 class="login-title">合肥法务区管理平台</h1>
        <p class="login-subtitle">政务后台，数据安全可靠</p>
      </div>

      <el-form
        ref="loginFormRef"
        :model="loginForm"
        :rules="loginRules"
        class="login-form"
        @keyup.enter="handleLogin"
      >
        <el-form-item prop="username">
          <el-input
            v-model="loginForm.username"
            placeholder="请输入用户名"
            size="large"
            :prefix-icon="User"
          />
        </el-form-item>

        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            size="large"
            show-password
            :prefix-icon="Lock"
          />
        </el-form-item>

        <el-form-item prop="captcha">
          <div class="captcha-row">
            <el-input
              v-model="loginForm.captcha"
              placeholder="请输入验证码"
              size="large"
              maxlength="4"
              :prefix-icon="Key"
              class="captcha-input"
            />
            <canvas
              ref="captchaCanvasRef"
              class="captcha-canvas"
              width="120"
              height="40"
              @click="refreshCaptcha"
            />
          </div>
        </el-form-item>

        <div class="login-extra">
          <el-checkbox v-model="loginForm.remember">记住我</el-checkbox>
          <span class="forgot-link">忘记密码？</span>
        </div>

        <el-button
          type="primary"
          size="large"
          class="login-button"
          :loading="loading"
          @click="handleLogin"
        >
          {{ loading ? '登录中...' : '登 录' }}
        </el-button>

        <div class="demo-tip">
          <p class="demo-title">演示账号 admin / admin</p>
          <p class="demo-roles">支持角色：super_admin / admin / operator / viewer</p>
        </div>
      </el-form>
    </div>

    <div class="login-footer">
      <span>© 2026 合肥法务区管理平台 · 政务专用</span>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onBeforeUnmount } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, Key } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
const baseUrl = import.meta.env.BASE_URL || '/'
 '@/stores/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const loginFormRef = ref(null)
const captchaCanvasRef = ref(null)
const loading = ref(false)
const captchaCode = ref('')

const loginForm = reactive({
  username: 'admin',
  password: 'admin',
  captcha: '',
  remember: true
})

const validateCaptcha = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请输入验证码'))
  } else if (value.toLowerCase() !== captchaCode.value.toLowerCase()) {
    callback(new Error('验证码不正确'))
  } else {
    callback()
  }
}

const loginRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度 3-20 位', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 3, max: 30, message: '密码长度 3-30 位', trigger: 'blur' }
  ],
  captcha: [
    { required: true, validator: validateCaptcha, trigger: 'blur' }
  ]
}

function generateCaptcha() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

function drawCaptcha() {
  const canvas = captchaCanvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  const w = canvas.width
  const h = canvas.height

  captchaCode.value = generateCaptcha()

  // 背景
  ctx.fillStyle = '#f4f7fb'
  ctx.fillRect(0, 0, w, h)

  // 干扰线
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = `rgba(${rand(120, 200)}, ${rand(120, 200)}, ${rand(120, 200)}, 0.6)`
    ctx.beginPath()
    ctx.moveTo(rand(0, w), rand(0, h))
    ctx.lineTo(rand(0, w), rand(0, h))
    ctx.stroke()
  }

  // 干扰点
  for (let i = 0; i < 30; i++) {
    ctx.fillStyle = `rgba(${rand(80, 180)}, ${rand(80, 180)}, ${rand(80, 180)}, 0.5)`
    ctx.fillRect(rand(0, w), rand(0, h), 2, 2)
  }

  // 文字
  const text = captchaCode.value
  ctx.font = 'bold 22px "Microsoft YaHei", sans-serif'
  ctx.textBaseline = 'middle'
  for (let i = 0; i < text.length; i++) {
    const x = 14 + i * 26
    const y = h / 2 + rand(-3, 3)
    const angle = (rand(-20, 20) * Math.PI) / 180
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.fillStyle = `rgb(${rand(20, 80)}, ${rand(40, 100)}, ${rand(80, 160)})`
    ctx.fillText(text[i], 0, 0)
    ctx.restore()
  }
}

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function refreshCaptcha() {
  drawCaptcha()
  loginForm.captcha = ''
}

function resolveRoles(username) {
  const u = (username || '').toLowerCase()
  if (u === 'super_admin') return ['super_admin']
  if (u === 'operator') return ['operator']
  if (u === 'viewer') return ['viewer']
  return ['admin']
}

function genToken() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `tk_${crypto.randomUUID()}`
  }
  return `tk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
}

async function handleLogin() {
  if (!loginFormRef.value) return
  try {
    await loginFormRef.value.validate()
  } catch (e) {
    return
  }

  loading.value = true
  try {
    const username = loginForm.username.trim()
    const roles = resolveRoles(username)
    const token = genToken()

    await userStore.login({
      username,
      token,
      roles,
      permissions: ['*']
    })

    ElMessage.success('登录成功')
    const redirect = (route.query.redirect && String(route.query.redirect)) || '/dashboard/index'
    router.push(redirect)
  } catch (err) {
    ElMessage.error(err?.message || '登录失败，请重试')
    refreshCaptcha()
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  drawCaptcha()
})

onBeforeUnmount(() => {
  // no-op
})
</script>

<style scoped>
.login-container {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  background: linear-gradient(135deg, #1A3A6E 0%, #2d5ba0 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  overflow: hidden;
}

.login-container::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image:
    radial-gradient(circle at 20% 30%, rgba(255, 255, 255, 0.08) 0, transparent 40%),
    radial-gradient(circle at 80% 70%, rgba(201, 168, 76, 0.10) 0, transparent 45%);
  pointer-events: none;
}

.login-card {
  position: relative;
  width: 420px;
  background: #ffffff;
  border-radius: 24px;
  padding: 40px 36px 32px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.25);
  z-index: 1;
}

.login-header {
  text-align: center;
  margin-bottom: 28px;
}

.logo-img {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  object-fit: cover;
  margin-bottom: 12px;
  box-shadow: 0 4px 16px rgba(201,168,76,0.3);
}

.login-title {
  font-size: 22px;
  font-weight: 600;
  color: var(--legal-primary, #1A3A6E);
  margin: 0 0 8px;
  letter-spacing: 1px;
}

.login-subtitle {
  font-size: 13px;
  color: #8a94a6;
  margin: 0;
}

.login-form {
  margin-top: 8px;
}

.captcha-row {
  display: flex;
  width: 100%;
  gap: 10px;
  align-items: center;
}

.captcha-input {
  flex: 1;
}

.captcha-canvas {
  width: 120px;
  height: 40px;
  border-radius: 6px;
  border: 1px solid #e3e8f0;
  cursor: pointer;
  background: #f4f7fb;
  flex-shrink: 0;
}

.login-extra {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: -4px 0 18px;
  font-size: 13px;
}

.forgot-link {
  color: var(--legal-primary, #1A3A6E);
  cursor: pointer;
  user-select: none;
}

.forgot-link:hover {
  color: var(--legal-gold, #C9A84C);
}

.login-button {
  width: 100%;
  height: 44px;
  font-size: 15px;
  letter-spacing: 4px;
  background: var(--legal-primary, #1A3A6E);
  border-color: var(--legal-primary, #1A3A6E);
  border-radius: 8px;
}

.login-button:hover,
.login-button:focus {
  background: #2d5ba0;
  border-color: #2d5ba0;
}

.demo-tip {
  margin-top: 18px;
  padding: 12px 14px;
  background: #f4f7fb;
  border-left: 3px solid var(--legal-gold, #C9A84C);
  border-radius: 6px;
}

.demo-title {
  margin: 0 0 4px;
  font-size: 13px;
  color: var(--legal-primary, #1A3A6E);
  font-weight: 600;
}

.demo-roles {
  margin: 0;
  font-size: 12px;
  color: #6b7689;
}

.login-footer {
  position: absolute;
  bottom: 20px;
  left: 0;
  right: 0;
  text-align: center;
  color: rgba(255, 255, 255, 0.7);
  font-size: 12px;
  letter-spacing: 0.5px;
  z-index: 1;
}
</style>
