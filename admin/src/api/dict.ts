import request from '@/utils/http'

const base = '/api/admin/system/dict'
const types = `${base}/types`
const items = `${base}/items`
const dataOptions = `${base}/data/options`
const cacheRefresh = `${base}/cache/refresh`

export function fetchDictTypePage(params: Api.Dict.DictTypePageQuery) {
  return request.get<Api.Common.PaginatedResponse<Api.Dict.DictTypeVO>>({
    url: `${types}/page`,
    params
  })
}

export function fetchDictType(id: string) {
  return request.get<Api.Dict.DictTypeVO>({ url: `${types}/${id}` })
}

export function createDictType(data: Api.Dict.DictTypeCreateRequest) {
  return request.post<string>({ url: `${types}/create`, data, showSuccessMessage: true })
}

export function updateDictType(id: string, data: Api.Dict.DictTypeUpdateRequest) {
  return request.put<void>({ url: `${types}/${id}`, data, showSuccessMessage: true })
}

export function updateDictTypeStatus(id: string, data: Api.Dict.DictStatusUpdateRequest) {
  return request.put<void>({ url: `${types}/${id}/status`, data, showSuccessMessage: true })
}

export function deleteDictType(id: string) {
  return request.del<void>({ url: `${types}/${id}`, showSuccessMessage: true })
}

export function fetchDictItemPage(params: Api.Dict.DictItemPageQuery) {
  return request.get<Api.Common.PaginatedResponse<Api.Dict.DictItemVO>>({
    url: `${items}/page`,
    params
  })
}

export function fetchDictItemList(params: Api.Dict.DictItemListQuery) {
  return request.get<Api.Dict.DictItemVO[]>({ url: `${items}/list`, params })
}

export function createDictItem(data: Api.Dict.DictItemCreateRequest) {
  return request.post<string>({ url: `${items}/create`, data, showSuccessMessage: true })
}

export function updateDictItem(id: string, data: Api.Dict.DictItemUpdateRequest) {
  return request.put<void>({ url: `${items}/${id}`, data, showSuccessMessage: true })
}

export function updateDictItemStatus(id: string, data: Api.Dict.DictStatusUpdateRequest) {
  return request.put<void>({ url: `${items}/${id}/status`, data, showSuccessMessage: true })
}

export function deleteDictItem(id: string) {
  return request.del<void>({ url: `${items}/${id}`, showSuccessMessage: true })
}

export function fetchDictOptions(dictCode: string) {
  return request.get<Api.Dict.DictOptionVO[]>({
    url: `${dataOptions}/${encodeURIComponent(dictCode)}`
  })
}

export function fetchDictOptionsBatch(codes: readonly string[]) {
  const params: Api.Dict.DictBatchOptionsQuery = { codes: codes.join(',') }
  return request.get<Record<string, Api.Dict.DictOptionVO[]>>({
    url: `${dataOptions}/batch`,
    params
  })
}

export function refreshDictCache() {
  return request.post<void>({ url: cacheRefresh, showSuccessMessage: true })
}

export function refreshDictCodeCache(dictCode: string) {
  return request.post<void>({
    url: `${cacheRefresh}/${encodeURIComponent(dictCode)}`,
    showSuccessMessage: true
  })
}
