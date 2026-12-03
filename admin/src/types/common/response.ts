/**
 * API 响应类型定义模块
 *
 * 对齐后端 org.epsda.common.domain.response.ResultWrapper<T>
 *
 * @module types/common/response
 */

/** 后端统一成功业务码 */
export const SUCCESS_CODE = '00000'

/** 基础 API 响应结构 */
export interface BaseResponse<T = unknown> {
  /** 业务状态码（成功固定为 '00000'，失败为 7 位错误码如 A0401001） */
  code: string
  /** 响应提示消息 */
  message: string
  /** 响应数据 */
  data: T
}
