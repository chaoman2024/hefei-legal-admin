<template>
  <div class="legal-page profile">
    <div class="profile-grid">
      <!-- 左侧用户卡 -->
      <div class="legal-card user-card">
        <div class="avatar-wrap">
          <el-avatar :size="96" :src="avatarUrl">
            {{ avatarText }}
          </el-avatar>
          <el-button class="avatar-btn" type="primary" plain size="small" @click="onUploadAvatar">
            更换头像
          </el-button>
        </div>
        <div class="user-name">{{ form.name || userStore.username }}</div>
        <div class="user-role">
          <el-tag type="warning" effect="dark" size="small">{{ roleLabel }}</el-tag>
        </div>
        <el-divider />
        <ul class="user-meta">
          <li>
            <span class="meta-label">用户名</span>
            <span class="meta-value">{{ userStore.username }}</span>
          </li>
          <li>
            <span class="meta-label">所属部门</span>
            <span class="meta-value">合肥法务区运营中心</span>
          </li>
          <li>
            <span class="meta-label">上次登录</span>
            <span class="meta-value">{{ lastLogin }}</span>
          </li>
          <li>
            <span class="meta-label">登录 IP</span>
            <span class="meta-value">192.168.10.128</span>
          </li>
        </ul>
      </div>

      <!-- 右侧 tab -->
      <div class="legal-card content-card">
        <el-tabs v-model="active">
          <!-- 基本信息 -->
          <el-tab-pane label="基本信息" name="info">
            <el-form
              ref="infoFormRef"
              :model="form"
              :rules="infoRules"
              label-width="100"
              style="max-width: 520px"
            >
              <el-form-item label="姓名" prop="name">
                <el-input v-model="form.name" placeholder="请输入姓名" />
              </el-form-item>
              <el-form-item label="邮箱" prop="email">
                <el-input v-model="form.email" placeholder="name@example.com" />
              </el-form-item>
              <el-form-item label="手机号" prop="phone">
                <el-input v-model="form.phone" placeholder="11 位手机号" />
              </el-form-item>
              <el-form-item label="工号">
                <el-input :value="form.jobNo" disabled />
              </el-form-item>
              <el-form-item>
                <el-button type="primary" :loading="saving" @click="saveInfo">保存修改</el-button>
                <el-button @click="resetInfo">重置</el-button>
              </el-form-item>
            </el-form>
          </el-tab-pane>

          <!-- 修改密码 -->
          <el-tab-pane label="修改密码" name="pwd">
            <el-form
              ref="pwdFormRef"
              :model="pwdForm"
              :rules="pwdRules"
              label-width="100"
              style="max-width: 520px"
            >
              <el-form-item label="旧密码" prop="oldPwd">
                <el-input v-model="pwdForm.oldPwd" type="password" show-password />
              </el-form-item>
              <el-form-item label="新密码" prop="newPwd">
                <el-input v-model="pwdForm.newPwd" type="password" show-password />
              </el-form-item>
              <el-form-item label="确认密码" prop="confirmPwd">
                <el-input v-model="pwdForm.confirmPwd" type="password" show-password />
              </el-form-item>
              <el-form-item>
                <el-button type="primary" :loading="pwdSaving" @click="savePwd">提交</el-button>
                <el-button @click="resetPwd">清空</el-button>
              </el-form-item>
              <el-alert
                type="info"
                :closable="false"
                show-icon
                title="演示环境"
                description="该页面为演示版本,提交不会真正修改后端密码。"
              />
            </el-form>
          </el-tab-pane>

          <!-- 登录日志 -->
          <el-tab-pane label="登录日志" name="log">
            <el-table :data="loginLogs" stripe size="default" style="width:100%">
              <el-table-column prop="time" label="登录时间" width="180" />
              <el-table-column prop="ip" label="IP 地址" width="160" />
              <el-table-column prop="device" label="设备/浏览器" min-width="240" show-overflow-tooltip />
              <el-table-column prop="location" label="地点" width="140" />
              <el-table-column label="状态" width="100">
                <template #default="{ row }">
                  <el-tag :type="row.status === '成功' ? 'success' : 'danger'" size="small">
                    {{ row.status }}
                  </el-tag>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>
        </el-tabs>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()
const active = ref('info')

const roleLabel = computed(() => {
  const map = { admin: '系统管理员', operator: '运营人员', auditor: '审核员' }
  return map[userStore.roles?.[0]] || '运营人员'
})
const avatarUrl = computed(() => userStore.userInfo?.avatar || '')
const avatarText = computed(() => (userStore.userInfo?.name || userStore.username || 'U').slice(0, 1).toUpperCase())
const lastLogin = '2026-05-29 18:42:11'

// 基本信息表单
const infoFormRef = ref(null)
const form = reactive({
  name: '',
  email: '',
  phone: '',
  jobNo: 'HFLA-2026-0086'
})
const infoRules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: ['blur', 'change'] }
  ],
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确', trigger: 'blur' }
  ]
}

function loadInfo() {
  const u = userStore.userInfo || {}
  form.name = u.name || u.username || ''
  form.email = u.email || 'admin@hefei-legal.gov.cn'
  form.phone = u.phone || '13800138000'
}
onMounted(loadInfo)

const saving = ref(false)
async function saveInfo() {
  if (!infoFormRef.value) return
  await infoFormRef.value.validate(valid => {
    if (!valid) return
    saving.value = true
    setTimeout(() => {
      userStore.updateProfile({
        name: form.name,
        email: form.email,
        phone: form.phone
      })
      saving.value = false
      ElMessage.success('基本信息保存成功')
    }, 400)
  })
}
function resetInfo() {
  loadInfo()
  infoFormRef.value?.clearValidate()
}

// 密码表单
const pwdFormRef = ref(null)
const pwdForm = reactive({ oldPwd: '', newPwd: '', confirmPwd: '' })
const pwdRules = {
  oldPwd: [{ required: true, message: '请输入旧密码', trigger: 'blur' }],
  newPwd: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度 6-20 位', trigger: 'blur' }
  ],
  confirmPwd: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (_, val, cb) => {
        if (val !== pwdForm.newPwd) cb(new Error('两次密码不一致'))
        else cb()
      },
      trigger: 'blur'
    }
  ]
}
const pwdSaving = ref(false)
async function savePwd() {
  if (!pwdFormRef.value) return
  await pwdFormRef.value.validate(valid => {
    if (!valid) return
    pwdSaving.value = true
    setTimeout(() => {
      pwdSaving.value = false
      ElMessage.success('密码修改成功(演示)')
      resetPwd()
    }, 400)
  })
}
function resetPwd() {
  pwdForm.oldPwd = ''
  pwdForm.newPwd = ''
  pwdForm.confirmPwd = ''
  pwdFormRef.value?.clearValidate()
}

// 登录日志
const loginLogs = [
  { time: '2026-05-30 09:02:18', ip: '192.168.10.128', device: 'Chrome 120 / Windows 11', location: '安徽合肥', status: '成功' },
  { time: '2026-05-29 18:42:11', ip: '192.168.10.128', device: 'Chrome 120 / Windows 11', location: '安徽合肥', status: '成功' },
  { time: '2026-05-29 09:15:36', ip: '10.20.31.55', device: 'Safari 17 / macOS 14', location: '安徽合肥', status: '成功' },
  { time: '2026-05-28 22:08:47', ip: '116.230.45.12', device: 'Chrome 120 / Android 14', location: '安徽合肥', status: '失败' },
  { time: '2026-05-28 08:56:02', ip: '192.168.10.128', device: 'Chrome 120 / Windows 11', location: '安徽合肥', status: '成功' }
]

function onUploadAvatar() {
  ElMessage.info('头像上传功能将在后端联调后开放(演示)')
}
</script>

<style scoped>
.profile-grid {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 16px;
}

/* 左侧用户卡 */
.user-card { display: flex; flex-direction: column; align-items: center; }
.avatar-wrap { display: flex; flex-direction: column; align-items: center; gap: 8px; padding-top: 8px; }
.avatar-btn { margin-top: 4px; }
.user-name { margin-top: 12px; font-size: 18px; font-weight: 600; color: var(--legal-primary); }
.user-role { margin-top: 6px; }
.user-meta { list-style: none; padding: 0; margin: 0; width: 100%; }
.user-meta li { display: flex; justify-content: space-between; padding: 8px 4px; font-size: 13px; border-bottom: 1px dashed var(--legal-border); }
.user-meta li:last-child { border-bottom: none; }
.meta-label { color: #6b7280; }
.meta-value { color: #111827; max-width: 60%; text-align: right; word-break: break-all; }

/* 右侧 */
.content-card { min-height: 480px; }

@media (max-width: 900px) {
  .profile-grid { grid-template-columns: 1fr; }
}
</style>
