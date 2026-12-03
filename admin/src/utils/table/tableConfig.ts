/**
 * 表格全局配置模块
 *
 * 对齐后端 org.epsda.common.domain.response.PageResult<T>：
 * 请求参数固定为 pageNum / pageSize，响应结构包含 pageNum / pageSize / total / records。
 *
 * @module utils/table/tableConfig
 */
export const tableConfig = {
  // 响应数据字段映射配置（按优先级顺序查找）
  recordFields: ['records', 'list', 'data', 'items', 'result', 'rows'],
  totalFields: ['total', 'count'],
  currentFields: ['pageNum', 'current', 'page'],
  sizeFields: ['pageSize', 'size', 'limit'],

  // 请求参数映射配置（发送给后端的分页参数名）
  paginationKey: {
    current: 'pageNum',
    size: 'pageSize'
  }
}
