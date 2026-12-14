import dayjs from 'dayjs'

export function formatDate(date, fmt = 'YYYY-MM-DD') {
  if (!date) return ''
  return dayjs(date).format(fmt)
}

export function formatDateTime(date) {
  return formatDate(date, 'YYYY-MM-DD HH:mm:ss')
}

export function formatRelative(date) {
  if (!date) return ''
  const d = dayjs(date)
  const now = dayjs()
  const diff = now.diff(d, 'minute')
  if (diff < 1) return '刚刚'
  if (diff < 60) return diff + ' 分钟前'
  if (diff < 1440) return Math.floor(diff / 60) + ' 小时前'
  return d.format('MM-DD HH:mm')
}

export function formatMoney(num) {
  if (num === null || num === undefined) return '-'
  return Number(num).toLocaleString('zh-CN', { style: 'currency', currency: 'CNY' })
}

export function formatNumber(num) {
  if (num === null || num === undefined) return '-'
  return Number(num).toLocaleString('zh-CN')
}
