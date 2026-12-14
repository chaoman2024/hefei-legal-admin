<template>
  <PageContainer title="活动报名" subtitle="管理小程序智讯活动的报名名单、签到记录与积分明细">
    <template #actions>
      <el-button type="warning" :icon="TrophyBase" @click="openPointsRule">积分规则</el-button>
    </template>

    <!-- 搜索:关键词(报名编号/姓名/手机) + 活动 + 签到状态 -->
    <SearchForm :fields="searchFields" v-model="query" @search="search" />

    <!-- 分页表格 -->
    <DataTable
      :data="list"
      :loading="loading"
      :total="total"
      :page="page"
      :page-size="pageSize"
      selectable
      @update:page="onPageChange"
      @update:pageSize="onPageSizeChange"
      @selection-change="onSelectionChange"
      @refresh="fetchList"
    >
      <template #toolbar>
        <el-button type="danger" plain :icon="Delete" :disabled="!selection.length" @click="batchRemove">
          批量删除
        </el-button>
        <el-button :icon="Download" plain @click="onExport">导出</el-button>
      </template>

      <el-table-column prop="enrollNo" label="报名编号" width="150" />
      <el-table-column prop="activityTitle" label="活动名称" min-width="220" show-overflow-tooltip />
      <el-table-column prop="userName" label="报名人" width="110" align="center" />
      <el-table-column prop="phone" label="手机" width="130" align="center" />
      <el-table-column prop="enrollTime" label="报名时间" width="160" align="center" />
      <el-table-column prop="checkinStatus" label="签到状态" width="100" align="center">
        <template #default="{ row }"><DictTag :value="row.checkinStatus" :map="checkinStatusMap" /></template>
      </el-table-column>
      <el-table-column prop="points" label="积分" width="80" align="center" sortable>
        <template #default="{ row }">
          <span :style="{ color: row.points > 0 ? '#C9A84C' : '#909399', fontWeight: row.points > 0 ? '600' : '400' }">
            {{ row.points }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="180" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="View" @click="openDetail(row)">详情</el-button>
          <el-button
            v-if="row.checkinStatus === '未签到' && row.status === '有效'"
            link
            type="success"
            :icon="Select"
            @click="checkin(row)"
          >
            签到
          </el-button>
          <el-button link type="danger" :icon="Delete" @click="remove(row.id, row.userName)">删除</el-button>
        </template>
      </el-table-column>
    </DataTable>

    <!-- 详情抽屉 -->
    <el-drawer v-model="detailVisible" title="报名详情" size="500px">
      <div v-if="current" class="detail">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="报名编号">{{ current.enrollNo }}</el-descriptions-item>
          <el-descriptions-item label="活动名称">{{ current.activityTitle }}</el-descriptions-item>
          <el-descriptions-item label="报名人">{{ current.userName }}</el-descriptions-item>
          <el-descriptions-item label="手机号码">{{ current.phone }}</el-descriptions-item>
          <el-descriptions-item label="报名时间">{{ current.enrollTime }}</el-descriptions-item>
          <el-descriptions-item label="签到状态">
            <DictTag :value="current.checkinStatus" :map="checkinStatusMap" />
          </el-descriptions-item>
          <el-descriptions-item label="签到时间">
            {{ current.checkinTime || '—' }}
          </el-descriptions-item>
          <el-descriptions-item label="获得积分">
            <span :style="{ color: current.points > 0 ? '#C9A84C' : '#909399', fontWeight: '600', fontSize: '16px' }">
              {{ current.points }} 分
            </span>
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="current.status === '有效' ? 'success' : 'info'">{{ current.status }}</el-tag>
          </el-descriptions-item>
        </el-descriptions>
      </div>
    </el-drawer>

    <!-- 积分规则对话框 -->
    <el-dialog v-model="pointsRuleVisible" title="积分规则说明" width="500px">
      <div class="points-rule">
        <div class="rule-header">
          <el-icon :size="40" color="#C9A84C"><TrophyBase /></el-icon>
          <h3>用户积分获取规则</h3>
        </div>
        <el-divider />
        <div class="rule-list">
          <div class="rule-item">
            <div class="rule-icon checkin">✓</div>
            <div class="rule-content">
              <div class="rule-title">活动签到</div>
              <div class="rule-desc">参与法务区活动并完成签到</div>
            </div>
            <div class="rule-points">+10 分</div>
          </div>
          <div class="rule-item">
            <div class="rule-icon share">⇧</div>
            <div class="rule-content">
              <div class="rule-title">内容分享</div>
              <div class="rule-desc">分享活动、资讯到微信好友/朋友圈</div>
            </div>
            <div class="rule-points">+5 分</div>
          </div>
          <div class="rule-item">
            <div class="rule-icon comment">★</div>
            <div class="rule-content">
              <div class="rule-title">服务评价</div>
              <div class="rule-desc">对机构服务、活动体验进行评价</div>
            </div>
            <div class="rule-points">+3 分</div>
          </div>
        </div>
        <el-alert type="info" :closable="false" show-icon style="margin-top: 16px;">
          积分可用于兑换法律服务优惠券、活动报名优先权等权益（演示环境为占位功能）。
        </el-alert>
      </div>
      <template #footer>
        <el-button type="primary" @click="pointsRuleVisible = false">知道了</el-button>
      </template>
    </el-dialog>
  </PageContainer>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { TrophyBase, Delete, Download, View, Select } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import SearchForm from '@/components/SearchForm.vue'
import DataTable from '@/components/DataTable.vue'
import DictTag from '@/components/DictTag.vue'
import { useCrud } from '@/composables/useCrud'
import { exportToCsv } from '@/utils/export'
import { formatDateTime } from '@/utils/format'
import request from '@/api/request'

// 资源名 = activityEnrolls,关键词匹配报名编号/姓名/手机
const {
  list, loading, total, page, pageSize, query, selection,
  fetchList, search, onPageChange, onPageSizeChange,
  update, remove, batchRemove, onSelectionChange
} = useCrud('activityEnrolls', {
  keywordFields: ['enrollNo', 'userName', 'phone'],
  defaultQuery: { keyword: '', activityId: '', checkinStatus: '' }
})

// 签到状态映射
const checkinStatusMap = {
  未签到: { label: '未签到', type: 'info' },
  已签到: { label: '已签到', type: 'success' }
}

// 活动列表:从 activities 资源获取,用于筛选下拉
const activityOptions = ref([{ label: '全部活动', value: '' }])

// 获取活动列表
async function loadActivities() {
  try {
    const res = await request.get('/activities', { params: { page: 1, pageSize: 100 } })
    if (res.data && res.data.list) {
      activityOptions.value = [
        { label: '全部活动', value: '' },
        ...res.data.list.map((a) => ({ label: a.title, value: a.id }))
      ]
    }
  } catch (e) {
    console.warn('加载活动列表失败', e)
  }
}
loadActivities()

// 搜索字段:关键词 + 活动 + 签到状态
const searchFields = computed(() => [
  { prop: 'keyword', label: '关键词', type: 'input', placeholder: '报名编号/姓名/手机' },
  { prop: 'activityId', label: '活动', type: 'select', options: activityOptions.value },
  { prop: 'checkinStatus', label: '签到状态', type: 'select', options: [
    { label: '全部', value: '' },
    { label: '未签到', value: '未签到' },
    { label: '已签到', value: '已签到' }
  ] }
])

// 积分规则对话框
const pointsRuleVisible = ref(false)
function openPointsRule() {
  pointsRuleVisible.value = true
}

// 详情抽屉
const detailVisible = ref(false)
const current = ref(null)
function openDetail(row) {
  current.value = row
  detailVisible.value = true
}

// 签到操作:未签到 → 已签到,记录签到时间,积分+10
async function checkin(row) {
  await ElMessageBox.confirm(`确认为「${row.userName}」办理签到？签到后将获得 10 积分。`, '签到确认', {
    type: 'warning',
    confirmButtonText: '确认签到'
  })
  const now = formatDateTime(new Date())
  await update(row.id, {
    ...row,
    checkinStatus: '已签到',
    checkinTime: now,
    points: 10
  })
  ElMessage.success('签到成功，已获得 10 积分')
}

// CSV 导出
function onExport() {
  if (!list.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  const rows = list.value.map((r) => ({
    报名编号: r.enrollNo,
    活动名称: r.activityTitle,
    报名人: r.userName,
    手机: r.phone,
    报名时间: r.enrollTime,
    签到状态: r.checkinStatus,
    签到时间: r.checkinTime || '',
    积分: r.points,
    状态: r.status
  }))
  exportToCsv('活动报名_' + Date.now(), rows)
  ElMessage.success('已导出当前页 ' + rows.length + ' 条')
}
</script>

<style scoped>
.detail { padding: 4px; }

/* 积分规则对话框 */
.points-rule .rule-header {
  text-align: center;
  padding: 10px 0;
}
.points-rule .rule-header h3 {
  margin: 12px 0 0;
  font-size: 18px;
  color: #303133;
}

.rule-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.rule-item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px;
  background: #f8fafc;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  transition: all 0.3s;
}
.rule-item:hover {
  background: #fbf6e9;
  border-color: #d9cba0;
}

.rule-icon {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  font-size: 20px;
  font-weight: 600;
  flex-shrink: 0;
}
.rule-icon.checkin {
  background: #e8f5e9;
  color: #4caf50;
}
.rule-icon.share {
  background: #e3f2fd;
  color: #2196f3;
}
.rule-icon.comment {
  background: #fff3e0;
  color: #ff9800;
}

.rule-content {
  flex: 1;
}
.rule-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 4px;
}
.rule-desc {
  font-size: 13px;
  color: #909399;
  line-height: 1.6;
}

.rule-points {
  font-size: 18px;
  font-weight: 700;
  color: #C9A84C;
  flex-shrink: 0;
}
</style>
