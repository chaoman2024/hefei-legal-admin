// 汇总所有 mock handlers
import { http, HttpResponse, delay } from 'msw'
import { crudHandlers, ok, BASE } from '../factory'
import { collection, resetDb, persist } from '../db'

// 标准 CRUD 资源清单(resource 名 = 接口路径 = seed 集合名)
const RESOURCES = [
  // 运营
  'news', 'notices', 'activities', 'banners', 'messages', 'activityEnrolls',
  // 资源
  'institutions', 'staff', 'windows', 'talents', 'cases', 'policies',
  // 服务
  'workorders', 'appointments', 'applications', 'businesses', 'consults', 'feedbacks', 'evaluations', 'consultTemplates', 'caseDelegations',
  'products', 'productOrders', 'aiConsultSessions',
  // 工具
  'contractReviews', 'contractTemplates', 'documentTemplates',
  // 内部
  'venues', 'venueBookings', 'coops', 'visitors', 'parkingCoupons', 'parkingSpaces', 'repairs', 'rentNotices', 'contracts', 'companies', 'invites',
  // 系统
  'departments', 'users', 'roles', 'processes', 'menus', 'logs'
]

// 特殊接口:不走标准 CRUD
const specialHandlers = [
  // 工作台统计汇总
  http.get(`${BASE}/dashboard/summary`, async () => {
    await delay(150)
    const pendingWorkorders = collection('workorders').filter((w) => w.status === 'pending').length
    const totalAppointments = collection('appointments').length
    const totalConsults = collection('consults').length
    const totalFeedbacks = collection('feedbacks').length
    return ok({
      cards: [
        { key: 'workorder', label: '待办工单', value: pendingWorkorders, trend: 12, up: true },
        { key: 'appointment', label: '今日预约', value: totalAppointments, trend: 8, up: true },
        { key: 'consult', label: '本月咨询', value: totalConsults, trend: 23, up: true },
        { key: 'feedback', label: '本月反馈', value: totalFeedbacks, trend: 5, up: true }
      ]
    })
  }),

  // 数据看板指标
  http.get(`${BASE}/dashboardMetrics`, async () => {
    await delay(120)
    return ok(collection('dashboardMetrics'))
  }),

  // 各模块业务量对比(给柱状图用)
  http.get(`${BASE}/statistics/modules/comparison`, async () => {
    await delay(180)
    const modules = [
      { name: '工单', key: 'workorders', created: 0, finished: 0 },
      { name: '预约', key: 'appointments', created: 0, finished: 0 },
      { name: '咨询', key: 'consults', created: 0, finished: 0 },
      { name: '反馈', key: 'feedbacks', created: 0, finished: 0 },
      { name: '产品订单', key: 'productOrders', created: 0, finished: 0 },
      { name: 'AI咨询', key: 'aiConsultSessions', created: 0, finished: 0 },
      { name: '案件委托', key: 'caseDelegations', created: 0, finished: 0 },
      { name: '活动报名', key: 'activityEnrolls', created: 0, finished: 0 }
    ]
    modules.forEach(m => {
      const coll = collection(m.key)
      m.created = coll.length
      // 统计"已完成"状态的数量
      if (m.key === 'workorders') m.finished = coll.filter(x => x.status === 'completed').length
      else if (m.key === 'appointments') m.finished = coll.filter(x => x.status === 'completed').length
      else if (m.key === 'consults') m.finished = coll.filter(x => x.status === 'replied').length
      else if (m.key === 'feedbacks') m.finished = coll.filter(x => x.status === 'completed').length
      else if (m.key === 'productOrders') m.finished = coll.filter(x => x.status === 'completed').length
      else if (m.key === 'aiConsultSessions') m.finished = coll.filter(x => x.status === 'completed').length
      else if (m.key === 'caseDelegations') m.finished = coll.filter(x => x.status === 'completed').length
      else if (m.key === 'activityEnrolls') m.finished = coll.filter(x => x.checkinStatus === '已签到').length
      else m.finished = Math.floor(m.created * 0.8) // 默认 80% 完成率
    })
    return ok({ modules })
  }),

  // 统计:按维度聚合(给数据统计页用)
  http.get(`${BASE}/statistics/:dimension`, async ({ params }) => {
    await delay(200)
    const dim = params.dimension
    const labelMap = {
      workorder: '工单', appointment: '预约', consult: '咨询', feedback: '反馈', resource: '资源',
      product: '法律产品', productOrder: '产品订单', aiConsult: 'AI咨询', activityEnroll: '活动报名',
      message: '消息推送', caseDelegate: '案件委托'
    }
    // 生成近 7 天趋势(基于真实数据总量,用伪随机分布到 7 天)
    const collectionMap = {
      workorder: 'workorders', appointment: 'appointments', consult: 'consults',
      feedback: 'feedbacks', resource: 'talents', product: 'products',
      productOrder: 'productOrders', aiConsult: 'aiConsultSessions',
      activityEnroll: 'activityEnrolls', message: 'messages', caseDelegate: 'caseDelegations'
    }
    const collName = collectionMap[dim]
    const total = collName ? collection(collName).length : 50
    const avg = Math.floor(total / 7)
    const trend = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(Date.now() - (6 - i) * 86400000)
      const variance = Math.floor((Math.sin(i * 1.2 + dim.length) * 0.3 + 1) * avg)
      return {
        date: (d.getMonth() + 1) + '/' + d.getDate(),
        value: Math.max(1, variance)
      }
    })
    // 分类占比:从真实数据按 groupBy 字段动态聚合,永不与列表页漂移
    // labelFn 把原始字段值映射为中文展示名(没配则原样展示)
    const pieConfig = {
      workorder: { field: 'type' },
      appointment: { field: 'service' },
      consult: { field: 'status', labelFn: v => ({ pending: '待回复', replied: '已回复' }[v] || v) },
      feedback: { field: 'type' },
      resource: { field: 'categoryName' },
      product: { field: 'category' },
      productOrder: { field: 'statusName' },
      aiConsult: { field: 'statusName' },
      activityEnroll: { field: 'checkinStatus' },
      message: { field: 'statusName' },
      caseDelegate: { field: 'statusName' }
    }
    let pie = [{ name: '其他', value: total }]
    const cfg = pieConfig[dim]
    if (cfg && collName) {
      const counter = {}
      collection(collName).forEach((item) => {
        const raw = item[cfg.field]
        if (raw === undefined || raw === null || raw === '') return
        const name = cfg.labelFn ? cfg.labelFn(raw) : String(raw)
        counter[name] = (counter[name] || 0) + 1
      })
      const entries = Object.entries(counter)
      if (entries.length) pie = entries.map(([name, value]) => ({ name, value }))
    }
    return ok({ dimension: dim, label: labelMap[dim] || dim, trend, pie })
  }),

  // 重置演示数据
  http.post(`${BASE}/system/reset-demo`, async () => {
    await delay(300)
    resetDb()
    return ok({ reset: true })
  }),

  // 智能咨询-转人工配置(GET/PUT)
  http.get(`${BASE}/transferHumanConfig`, async () => {
    await delay(120)
    const cfg = collection('transferHumanConfig')
    return ok(cfg[0] || {})
  }),
  http.put(`${BASE}/transferHumanConfig`, async ({ request }) => {
    await delay(200)
    const body = await request.json()
    const cfg = collection('transferHumanConfig')
    if (cfg.length === 0) {
      cfg.push({ id: 1, ...body, updateTime: new Date().toISOString().slice(0, 19).replace('T', ' ') })
    } else {
      cfg[0] = { ...cfg[0], ...body, updateTime: new Date().toISOString().slice(0, 19).replace('T', ' ') }
    }
    persist()
    return ok(cfg[0])
  }),

  // AI 咨询-限次配置(GET/PUT,补齐已有的 PUT)
  http.get(`${BASE}/aiConsultQuota`, async () => {
    await delay(120)
    const cfg = collection('aiConsultQuota')
    return ok(cfg[0] || {})
  }),
  http.put(`${BASE}/aiConsultQuota`, async ({ request }) => {
    await delay(200)
    const body = await request.json()
    const cfg = collection('aiConsultQuota')
    if (cfg.length === 0) {
      cfg.push({ id: 1, ...body, updateTime: new Date().toISOString().slice(0, 19).replace('T', ' ') })
    } else {
      cfg[0] = { ...cfg[0], ...body, updateTime: new Date().toISOString().slice(0, 19).replace('T', ' ') }
    }
    persist()
    return ok(cfg[0])
  })
]

// 组装:特殊接口在前(避免被 CRUD 的 /:id 抢匹配),再展开所有 CRUD
export const handlers = [
  ...specialHandlers,
  ...RESOURCES.flatMap((r) => crudHandlers(r))
]
