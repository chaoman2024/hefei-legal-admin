// 字典常量 - 状态/类型映射
export const STATUS_MAP = {
  active: { label: '启用', type: 'success' },
  inactive: { label: '停用', type: 'info' },
  pending: { label: '待处理', type: 'warning' },
  processing: { label: '处理中', type: 'primary' },
  completed: { label: '已完成', type: 'success' },
  rejected: { label: '已驳回', type: 'danger' },
  closed: { label: '已关闭', type: 'info' }
}

export const ROLE_MAP = {
  super_admin: '超级管理员',
  admin: '管理员',
  operator: '运营人员',
  viewer: '查看者'
}

export const PRIORITY_MAP = {
  high: { label: '高', type: 'danger' },
  medium: { label: '中', type: 'warning' },
  low: { label: '低', type: 'info' }
}

export function getStatusTag(status) {
  return STATUS_MAP[status] || { label: status, type: 'info' }
}

export function getRoleLabel(role) {
  return ROLE_MAP[role] || role
}
