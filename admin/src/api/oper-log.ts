import request from '@/utils/http'

const base = '/api/admin/system/oper-logs'

export function fetchOperLogPage(params: Api.OperLog.OperLogPageQuery) {
  return request.get<Api.Common.PaginatedResponse<Api.OperLog.OperLogPageVO>>({
    url: `${base}/page`,
    params
  })
}

export function fetchOperLogDetail(id: string, signal?: AbortSignal) {
  return request.get<Api.OperLog.OperLogDetailVO>({
    url: `${base}/${id}`,
    signal,
    showErrorMessage: false
  })
}

export function deleteOperLog(id: string) {
  return request.del<void>({ url: `${base}/${id}`, showSuccessMessage: true })
}

export function batchDeleteOperLogs(data: Api.OperLog.OperLogBatchDeleteRequest) {
  return request.post<number>({ url: `${base}/batch-delete`, data })
}

export function cleanOperLogs(data: Api.OperLog.OperLogCleanRequest) {
  return request.post<number>({ url: `${base}/clean`, data })
}
