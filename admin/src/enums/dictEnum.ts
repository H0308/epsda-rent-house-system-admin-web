export const DictStatusCode = { DISABLED: 0, ENABLED: 1 } as const
export type DictStatus = keyof typeof DictStatusCode
export type DictStatusCode = (typeof DictStatusCode)[DictStatus]

const statusByCode = { 0: 'DISABLED', 1: 'ENABLED' } as const
export const toDictStatus = (code: DictStatusCode): DictStatus => statusByCode[code]
export const dictStatusLabels = { ENABLED: '启用', DISABLED: '禁用' } as const

const tagTypeByRequest = {
  PRIMARY: 'primary',
  SUCCESS: 'success',
  INFO: 'info',
  WARNING: 'warning',
  DANGER: 'danger'
} as const

export type DictTagType = keyof typeof tagTypeByRequest
export type DictTagElType = (typeof tagTypeByRequest)[DictTagType] | ''

const tagTypeByResponse = {
  '': null,
  primary: 'PRIMARY',
  success: 'SUCCESS',
  info: 'INFO',
  warning: 'WARNING',
  danger: 'DANGER'
} as const

export const toDictTagType = (type: DictTagElType): DictTagType | null => tagTypeByResponse[type]
export const toDictTagElType = (type: DictTagType | null): DictTagElType =>
  type === null ? '' : tagTypeByRequest[type]

export const dictTagLabels = {
  PRIMARY: '主要',
  SUCCESS: '成功',
  INFO: '信息',
  WARNING: '警告',
  DANGER: '危险'
} satisfies Record<DictTagType, string>

export const dictLimits = {
  codePattern: /^[a-z][a-z0-9_]{1,63}$/,
  fieldLength: 64,
  remarkLength: 255,
  batchSize: 50,
  minSort: -2147483648,
  maxSort: 2147483647
} as const
