/**
 * HTTP 错误处理模块
 *
 * 对齐后端 ResultWrapper<T>（code + message + data）与 ResultCode 7 位编码规则。
 *
 * @module utils/http/error
 */
import { AxiosError } from 'axios'
import { ApiStatus } from './status'
import { $t } from '@/locales'

export interface ErrorResponse {
  /** 7 位业务错误码（如 A0401001） */
  code: string
  /** 错误提示消息 */
  message: string
  /** 错误附加数据 */
  data?: unknown
}

export interface ErrorLogData {
  /** HTTP 状态码 */
  code: number
  /** 业务错误码 */
  bizCode?: string
  /** 错误消息 */
  message: string
  /** 错误附加数据 */
  data?: unknown
  /** 错误发生时间戳 */
  timestamp: string
  /** 请求 URL */
  url?: string
  /** 请求方法 */
  method?: string
  /** 错误堆栈信息 */
  stack?: string
}

export class HttpError extends Error {
  public readonly code: number
  public readonly bizCode?: string
  public readonly data?: unknown
  public readonly timestamp: string
  public readonly url?: string
  public readonly method?: string

  constructor(
    message: string,
    code: number,
    options?: {
      bizCode?: string
      data?: unknown
      url?: string
      method?: string
    }
  ) {
    super(message)
    this.name = 'HttpError'
    this.code = code
    this.bizCode = options?.bizCode
    this.data = options?.data
    this.timestamp = new Date().toISOString()
    this.url = options?.url
    this.method = options?.method
  }

  public toLogData(): ErrorLogData {
    return {
      code: this.code,
      bizCode: this.bizCode,
      message: this.message,
      data: this.data,
      timestamp: this.timestamp,
      url: this.url,
      method: this.method,
      stack: this.stack
    }
  }
}

/**
 * 从后端 7 位错误码（如 A0401001 / B0500000）解析 HTTP 状态码
 */
export const resolveHttpStatusFromBizCode = (
  bizCode?: string,
  fallback: number = ApiStatus.error
): number => {
  if (!bizCode) return fallback
  const match = /^[AB](\d{3})\d{3}$/.exec(bizCode)
  return match ? Number(match[1]) : fallback
}

export const getErrorMessage = (status: number): string => {
  const errorMap: Record<number, string> = {
    [ApiStatus.unauthorized]: 'httpMsg.unauthorized',
    [ApiStatus.forbidden]: 'httpMsg.forbidden',
    [ApiStatus.notFound]: 'httpMsg.notFound',
    [ApiStatus.methodNotAllowed]: 'httpMsg.methodNotAllowed',
    [ApiStatus.requestTimeout]: 'httpMsg.requestTimeout',
    [ApiStatus.tooManyRequests]: 'httpMsg.tooManyRequests',
    [ApiStatus.internalServerError]: 'httpMsg.internalServerError',
    [ApiStatus.badGateway]: 'httpMsg.badGateway',
    [ApiStatus.serviceUnavailable]: 'httpMsg.serviceUnavailable',
    [ApiStatus.gatewayTimeout]: 'httpMsg.gatewayTimeout'
  }

  return $t(errorMap[status] || 'httpMsg.internalServerError')
}

export function handleError(error: AxiosError<ErrorResponse>): never {
  if (error.code === 'ERR_CANCELED') {
    console.warn('Request cancelled:', error.message)
    throw new HttpError($t('httpMsg.requestCancelled'), ApiStatus.error)
  }

  const requestConfig = error.config

  if (!error.response) {
    throw new HttpError($t('httpMsg.networkError'), ApiStatus.error, {
      url: requestConfig?.url,
      method: requestConfig?.method?.toUpperCase()
    })
  }

  const responseData = error.response.data
  const statusCode =
    error.response.status || resolveHttpStatusFromBizCode(responseData?.code, ApiStatus.error)
  const message =
    responseData?.message ||
    (statusCode ? getErrorMessage(statusCode) : error.message || $t('httpMsg.requestFailed'))

  throw new HttpError(message, statusCode, {
    bizCode: responseData?.code,
    data: responseData,
    url: requestConfig?.url,
    method: requestConfig?.method?.toUpperCase()
  })
}

export function showError(error: HttpError, showMessage: boolean = true): void {
  if (showMessage) {
    ElMessage.error(error.message)
  }
  console.error('[HTTP Error]', error.toLogData())
}

export function showSuccess(message: string, showMessage: boolean = true): void {
  if (showMessage) {
    ElMessage.success(message)
  }
}

export const isHttpError = (error: unknown): error is HttpError => {
  return error instanceof HttpError
}
