import request from '@/utils/http'

const publicAuth = '/api/auth'
const adminAuth = '/api/admin/auth'

export function fetchLogin(data: Api.Auth.LoginParams) {
  return request.post<Api.Auth.LoginResponse>({ url: `${publicAuth}/admin/login`, data })
}

export function sendEmailCode(data: Api.Auth.SendEmailCodeRequest) {
  return request.post<void>({ url: `${publicAuth}/email/code`, data, showSuccessMessage: true })
}

export function fetchGetUserInfo() {
  return request.get<Api.Auth.AdminProfileVO>({ url: `${adminAuth}/me` })
}

export function logoutAdmin() {
  return request.post<void>({ url: `${adminAuth}/logout`, skipSessionLogout: true })
}

export function changeAdminPassword(data: Api.Auth.ChangePasswordRequest) {
  return request.put<void>({ url: `${adminAuth}/password`, data, showSuccessMessage: true })
}

export function uploadAdminAvatar(file: File) {
  const data = new FormData()
  data.append('file', file)
  return request.post<string>({ url: `${adminAuth}/avatar`, data, showSuccessMessage: true })
}

export function fetchCaptchaPolicy(data: Api.Auth.CaptchaPolicyRequest) {
  return request.post<Api.Auth.CaptchaPolicyVO>({ url: `${publicAuth}/captcha/policy`, data })
}

export function fetchCaptchaChallenge(data: Api.Auth.CaptchaChallengeRequest) {
  return request.post<Api.Auth.CaptchaChallengeVO>({
    url: `${publicAuth}/captcha/challenge`,
    data,
    showErrorMessage: false
  })
}

export function verifyCaptcha(data: Api.Auth.CaptchaVerifyRequest) {
  return request.post<Api.Auth.CaptchaVerifyVO>({
    url: `${publicAuth}/captcha/verify`,
    data,
    showErrorMessage: false
  })
}
