export const paramValueTypeLabels = {
  STRING: '字符串',
  NUMBER: '数字',
  BOOLEAN: '布尔值',
  JSON: 'JSON'
} as const

export type ParamValueType = keyof typeof paramValueTypeLabels

export const paramValueTypeTagTypes = {
  STRING: 'info',
  NUMBER: 'primary',
  BOOLEAN: 'success',
  JSON: 'warning'
} as const satisfies Record<ParamValueType, 'primary' | 'success' | 'info' | 'warning'>

export const paramBooleanValues = { TRUE: 'true', FALSE: 'false' } as const

/** 免登录公开接口返回的参数键（与后端 SystemParamKeys.PUBLIC_KEYS 白名单对应） */
export const publicParamKeys = { siteName: 'sys.site_name' } as const

export const paramLimits = {
  keyPattern: /^[a-z][a-z0-9_.]{1,63}$/,
  numberPattern: /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/,
  keyLength: 64,
  nameLength: 64,
  valueLength: 1024,
  remarkLength: 255
} as const

export function getParamValueTypeLabel(type: string): string {
  return Object.hasOwn(paramValueTypeLabels, type)
    ? paramValueTypeLabels[type as ParamValueType]
    : type || '—'
}
