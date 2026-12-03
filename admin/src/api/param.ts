import request from '@/utils/http'

const base = '/api/admin/system/params'
const publicBase = '/api/public/system'

/** 免登录读取公开系统参数，失败时由调用方保留当前值，不弹出错误提示 */
export function fetchPublicParams() {
  return request.get<Api.Param.PublicParams>({
    url: `${publicBase}/params`,
    showErrorMessage: false
  })
}

export function fetchParamPage(params: Api.Param.ParamPageQuery) {
  return request.get<Api.Common.PaginatedResponse<Api.Param.ParamVO>>({
    url: `${base}/page`,
    params
  })
}

export function createParam(data: Api.Param.ParamCreateRequest) {
  return request.post<string>({ url: `${base}/create`, data, showSuccessMessage: true })
}

export function updateParam(id: string, data: Api.Param.ParamUpdateRequest) {
  return request.put<void>({ url: `${base}/${id}`, data, showSuccessMessage: true })
}

export function deleteParam(id: string) {
  return request.del<void>({ url: `${base}/${id}`, showSuccessMessage: true })
}
