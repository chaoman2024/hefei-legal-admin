// 租金缴费时间表生成器
// 根据合同的起止日期、月租金、付款周期，自动计算每期应缴金额和到期日

const CYCLE_MONTHS = {
  monthly: 1,    // 月付
  quarterly: 3,  // 季付
  semiAnnual: 6, // 半年付
  annual: 12     // 年付
}

const CYCLE_LABELS = {
  monthly: '月付',
  quarterly: '季付',
  semiAnnual: '半年付',
  annual: '年付'
}

function pad(n) { return n < 10 ? '0' + n : '' + n }

function fmtDate(d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
}

// 加 N 个月,处理月末边界(如 1/31 + 1月 = 2月最后一天)
function addMonths(date, months) {
  const d = new Date(date)
  const targetMonth = d.getMonth() + months
  d.setDate(1)
  d.setMonth(targetMonth)
  // 跨月时取目标月的最后一天和原 day 中较小者
  const origDay = new Date(date).getDate()
  const lastDayOfTarget = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  d.setDate(Math.min(origDay, lastDayOfTarget))
  return d
}

/**
 * 根据合同生成缴费时间表
 * @param {Object} contract 合同对象
 * @param {Object} options { type: 'rent' | 'property' | 'both', dueOffsetDays: 缴费期限提前几天, includeOverdue: 是否包含已过期账期 }
 * @returns {Array} 时间表数组,每项 = 一张通知单数据
 */
export function generateRentSchedule(contract, options = {}) {
  const { type = 'both', dueOffsetDays = 5, includeOverdue = true } = options
  const months = CYCLE_MONTHS[contract.paymentCycle] || 3
  const start = new Date(contract.startDate)
  const end = new Date(contract.endDate)
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const schedule = []
  let periodStart = new Date(start)
  let periodIndex = 1

  while (periodStart < end) {
    const periodEnd = addMonths(periodStart, months)
    const actualEnd = periodEnd > end ? end : periodEnd
    // 实际月数(可能最后一期不足整周期)
    const actualMonths = Math.max(1, Math.round((actualEnd - periodStart) / (30 * 86400000)))
    const ratio = Math.min(1, actualMonths / months)

    // 缴费期限 = 账期开始日期前 dueOffsetDays 天
    const dueDate = new Date(periodStart)
    dueDate.setDate(dueDate.getDate() - dueOffsetDays)

    // 跳过已过期账期(可选)
    if (!includeOverdue && dueDate < today) {
      periodStart = periodEnd
      periodIndex++
      continue
    }

    const periodLabel = fmtDate(periodStart).slice(0, 7) +
      (months > 1 ? ' ~ ' + fmtDate(addMonths(periodStart, months - 1)).slice(0, 7) : '')

    const baseInfo = {
      contractId: contract.id,
      contractNo: contract.contractNo,
      company: contract.company,
      room: contract.room,
      periodIndex,
      period: periodLabel,
      periodStart: fmtDate(periodStart),
      periodEnd: fmtDate(actualEnd),
      dueDate: fmtDate(dueDate),
      noticeDate: fmtDate(today),
      status: '未读',
      pushStatus: 'pending',
      pushTime: '',
      remark: '由合同 ' + contract.contractNo + ' 自动生成 第' + periodIndex + '期'
    }

    // 租金通知单
    if (type === 'rent' || type === 'both') {
      const rentAmount = Math.round(contract.monthlyRent * months * ratio)
      schedule.push({
        ...baseInfo,
        type: '租金催缴',
        amount: rentAmount,
        noticeNo: '' // 后续在导入时统一生成
      })
    }

    // 物业费通知单
    if (type === 'property' || type === 'both') {
      const propertyAmount = Math.round(contract.monthlyProperty * months * ratio)
      schedule.push({
        ...baseInfo,
        type: '物业费催缴',
        amount: propertyAmount,
        noticeNo: ''
      })
    }

    periodStart = periodEnd
    periodIndex++

    // 安全保护:防止死循环(最多 60 期)
    if (periodIndex > 60) break
  }

  return schedule
}

/**
 * 计算合同总览统计
 */
export function getContractSummary(contract) {
  const months = CYCLE_MONTHS[contract.paymentCycle] || 3
  const totalMonths = Math.round(
    (new Date(contract.endDate) - new Date(contract.startDate)) / (30 * 86400000)
  )
  const totalPeriods = Math.ceil(totalMonths / months)
  const perPeriodRent = contract.monthlyRent * months
  const perPeriodProperty = contract.monthlyProperty * months
  return {
    cycleLabel: CYCLE_LABELS[contract.paymentCycle] || contract.paymentCycle,
    totalMonths,
    totalPeriods,
    perPeriodRent,
    perPeriodProperty,
    perPeriodTotal: perPeriodRent + perPeriodProperty,
    contractTotal: (contract.monthlyRent + contract.monthlyProperty) * totalMonths
  }
}

export const PAYMENT_CYCLE_OPTIONS = [
  { label: '月付', value: 'monthly' },
  { label: '季付', value: 'quarterly' },
  { label: '半年付', value: 'semiAnnual' },
  { label: '年付', value: 'annual' }
]

export { CYCLE_LABELS, CYCLE_MONTHS }
