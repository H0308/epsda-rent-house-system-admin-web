export const operLogDictCodes = {
  type: 'system_oper_type',
  status: 'system_oper_status'
} as const

export const operLogOperatorLabels = {
  admin: '管理员',
  user: '普通用户',
  anonymous: '匿名'
} as const

export type OperatorType = keyof typeof operLogOperatorLabels

export function getOperLogOperatorLabel(type: string): string {
  return Object.hasOwn(operLogOperatorLabels, type)
    ? operLogOperatorLabels[type as OperatorType]
    : type || '—'
}

export const OperLogStatusCode = { FAILURE: 0, SUCCESS: 1 } as const
export type OperLogStatus = (typeof OperLogStatusCode)[keyof typeof OperLogStatusCode]

export const operLogStatusFallback = {
  [OperLogStatusCode.FAILURE]: { label: '失败', tagType: 'danger' },
  [OperLogStatusCode.SUCCESS]: { label: '成功', tagType: 'success' }
} as const

export const operLogLimits = {
  batchDeleteMax: 100,
  retentionDaysMin: 1,
  retentionDaysMax: 3650,
  retentionDaysDefault: 90
} as const
