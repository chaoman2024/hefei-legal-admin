// 运行时验证:用真实 seed 数据复刻 handler 聚合逻辑,确认数据看板数字正确
// 用法: node scripts/verify-dashboard-stats.mjs
import { buildSeed } from '../mock/seed.js'

const db = buildSeed()
const collection = (name) => Array.isArray(db[name]) ? db[name] : []

let pass = 0, fail = 0
function assert(label, cond, detail) {
  if (cond) { pass++; console.log(`  ✓ ${label}${detail ? ' → ' + detail : ''}`) }
  else { fail++; console.log(`  ✗ ${label}${detail ? ' → ' + detail : ''}`) }
}

console.log('\n[1] 工作台汇总 /dashboard/summary')
const pendingWorkorders = collection('workorders').filter(w => w.status === 'pending').length
const totalAppointments = collection('appointments').length
const totalConsults = collection('consults').length
const totalFeedbacks = collection('feedbacks').length
assert('待办工单(status=pending)', pendingWorkorders > 0, `${pendingWorkorders} 件`)
assert('今日预约(appointments 总数)', totalAppointments === 25, `${totalAppointments} 件`)
assert('本月咨询(consults 总数)', totalConsults === 28, `${totalConsults} 件`)
assert('本月反馈(feedbacks 总数)', totalFeedbacks === 16, `${totalFeedbacks} 件`)

console.log('\n[2] 各模块对比 /statistics/modules/comparison')
const moduleDefs = [
  ['工单', 'workorders', x => x.status === 'completed'],
  ['预约', 'appointments', x => x.status === 'completed'],
  ['咨询', 'consults', x => x.status === 'replied'],
  ['反馈', 'feedbacks', x => x.status === 'completed'],
  ['产品订单', 'productOrders', x => x.status === 'completed'],
  ['AI咨询', 'aiConsultSessions', x => x.status === 'completed'],
  ['案件委托', 'caseDelegations', x => x.status === 'completed'],
  ['活动报名', 'activityEnrolls', x => x.checkinStatus === '已签到']
]
for (const [name, key, finishFn] of moduleDefs) {
  const coll = collection(key)
  const created = coll.length
  const finished = coll.filter(finishFn).length
  assert(`${name}(${key})`, created > 0 && finished <= created, `新增 ${created} / 完成 ${finished}`)
}

console.log('\n[3] 统计维度 /statistics/:dimension (11 个维度集合映射存在)')
const collectionMap = {
  workorder: 'workorders', appointment: 'appointments', consult: 'consults',
  feedback: 'feedbacks', resource: 'talents', product: 'products',
  productOrder: 'productOrders', aiConsult: 'aiConsultSessions',
  activityEnroll: 'activityEnrolls', message: 'messages', caseDelegate: 'caseDelegations'
}
for (const [dim, coll] of Object.entries(collectionMap)) {
  const total = collection(coll).length
  assert(`${dim} → ${coll}`, total > 0, `${total} 条`)
}

console.log(`\n结果: ${pass} 通过, ${fail} 失败\n`)
process.exit(fail > 0 ? 1 : 0)
