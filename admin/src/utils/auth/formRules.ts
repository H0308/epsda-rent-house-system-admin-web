import type { FormItemRule } from 'element-plus'
import { authLimits } from '@/enums/authEnum'

export const emailRules: FormItemRule[] = [
  { required: true, message: '请输入邮箱', trigger: 'blur' },
  { type: 'email', max: authLimits.email, message: '请输入有效的邮箱地址', trigger: 'blur' }
]

export const passwordLengthRule: FormItemRule = {
  min: authLimits.passwordMin,
  max: authLimits.passwordMax,
  message: `密码长度需在 ${authLimits.passwordMin} 至 ${authLimits.passwordMax} 位之间`,
  trigger: 'blur'
}
