export const AccountTypeCode = { ADMIN: 'admin', USER: 'user' } as const
export const EnableStatusCode = { DISABLED: 0, ENABLED: 1 } as const
export const PermissionTypeCode = { DIRECTORY: 1, MENU: 2, BUTTON: 3 } as const

export type AccountType = keyof typeof AccountTypeCode
export type EnableStatus = keyof typeof EnableStatusCode
export type PermissionType = keyof typeof PermissionTypeCode

export type AccountCode = (typeof AccountTypeCode)[AccountType]
export type StatusCode = (typeof EnableStatusCode)[EnableStatus]
export type PermissionCode = (typeof PermissionTypeCode)[PermissionType]

const accountTypeByCode = { admin: 'ADMIN', user: 'USER' } as const
const statusByCode = { 0: 'DISABLED', 1: 'ENABLED' } as const
const permissionTypeByCode = { 1: 'DIRECTORY', 2: 'MENU', 3: 'BUTTON' } as const

export const toAccountType = (code: AccountCode): AccountType => accountTypeByCode[code]
export const toEnableStatus = (code: StatusCode): EnableStatus => statusByCode[code]
export const toPermissionType = (code: PermissionCode): PermissionType => permissionTypeByCode[code]

export const accountTypeLabels = { ADMIN: '管理员', USER: '普通用户' } as const
export const statusLabels = { ENABLED: '启用', DISABLED: '禁用' } as const
export const permissionTypeLabels = {
  DIRECTORY: '目录',
  MENU: '菜单',
  BUTTON: '按钮或接口'
} as const

export const LoginMethod = { PASSWORD: 'PASSWORD', EMAIL_CODE: 'EMAIL_CODE' } as const
export type LoginMethod = (typeof LoginMethod)[keyof typeof LoginMethod]

export const VerifyCodeScene = {
  LOGIN: 'LOGIN',
  REGISTER: 'REGISTER',
  RESET_PASSWORD: 'RESET_PASSWORD'
} as const
export type VerifyCodeScene = (typeof VerifyCodeScene)[keyof typeof VerifyCodeScene]

export const authLimits = {
  email: 128,
  name: 64,
  passwordMin: 8,
  passwordMax: 64,
  verifyCode: 6,
  codeCooldownSeconds: 60,
  permissionCode: 128,
  remark: 255,
  avatarBytes: 5 * 1024 * 1024
} as const

export const rootPermissionId = '0'
export const builtInRoleCodes = ['SUPER_ADMIN', 'USER'] as const

export const CaptchaScene = {
  ADMIN_LOGIN: 'ADMIN_LOGIN',
  USER_LOGIN: 'USER_LOGIN',
  SEND_EMAIL_CODE: 'SEND_EMAIL_CODE'
} as const
export type CaptchaScene = (typeof CaptchaScene)[keyof typeof CaptchaScene]

export const CaptchaMode = {
  ALWAYS: 'ALWAYS',
  RISK_BASED: 'RISK_BASED',
  DISABLED: 'DISABLED'
} as const
export type CaptchaMode = (typeof CaptchaMode)[keyof typeof CaptchaMode]

export const CaptchaType = {
  SLIDER: 'SLIDER'
} as const
export type CaptchaType = (typeof CaptchaType)[keyof typeof CaptchaType]

export const CaptchaTrackType = {
  DOWN: 'DOWN',
  MOVE: 'MOVE',
  UP: 'UP'
} as const
export type CaptchaTrackType = (typeof CaptchaTrackType)[keyof typeof CaptchaTrackType]

export const AuthBizCode = {
  CAPTCHA_INVALID: 'A400004',
  CAPTCHA_REQUIRED: 'A428001',
  CAPTCHA_TOO_FREQUENT: 'A429005'
} as const
