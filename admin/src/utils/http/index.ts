/**
 * HTTP 请求封装模块
 *
 * 对齐 epsda-java-base-backend 统一接口契约：
 * - 鉴权头：Authorization: Bearer <JWT>
 * - 统一响应：{ code: '00000', message: string, data: T }
 * - 错误处理：解析 7 位错误码与 HTTP 状态码，401 防抖登出
 *
 * @module utils/http
 */

import axios, { AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { useUserStore } from '@/store/modules/user'
import { ApiStatus, BIZ_SUCCESS_CODE } from './status'
import {
  HttpError,
  getErrorMessage,
  handleError,
  resolveHttpStatusFromBizCode,
  showError,
  showSuccess
} from './error'
import { $t } from '@/locales'
import { BaseResponse } from '@/types'
import { router } from '@/router'
import { RoutesAlias } from '@/router/routesAlias'

const REQUEST_TIMEOUT = 15000
const MAX_RETRIES = 0
const RETRY_DELAY = 1000
const UNAUTHORIZED_DEBOUNCE_TIME = 3000
const TOO_MANY_REQUESTS_DEBOUNCE_TIME = 3000
const BEARER_PREFIX = 'Bearer '

let isUnauthorizedErrorShown = false
let isTooManyRequestsErrorShown = false

interface ExtendedAxiosRequestConfig extends AxiosRequestConfig {
  showErrorMessage?: boolean
  showSuccessMessage?: boolean
  skipSessionLogout?: boolean
}

const { VITE_API_URL, VITE_WITH_CREDENTIALS } = import.meta.env

const axiosInstance = axios.create({
  timeout: REQUEST_TIMEOUT,
  baseURL: VITE_API_URL,
  withCredentials: VITE_WITH_CREDENTIALS === 'true',
  validateStatus: (status) => status >= 200 && status < 300,
  transformResponse: [
    (data, headers) => {
      const contentType = headers['content-type']
      if (contentType?.includes('application/json')) {
        try {
          return JSON.parse(data)
        } catch {
          return data
        }
      }
      return data
    }
  ]
})

/** 请求拦截器 */
axiosInstance.interceptors.request.use(
  (request: InternalAxiosRequestConfig) => {
    const { accessToken } = useUserStore()
    if (accessToken) {
      const authHeader = accessToken.startsWith(BEARER_PREFIX)
        ? accessToken
        : `${BEARER_PREFIX}${accessToken}`
      request.headers.set('Authorization', authHeader)
    }

    if (request.data && !(request.data instanceof FormData) && !request.headers['Content-Type']) {
      request.headers.set('Content-Type', 'application/json')
      request.data = JSON.stringify(request.data)
    }

    return request
  },
  (error) => {
    showError(createHttpError($t('httpMsg.requestConfigError'), ApiStatus.error))
    return Promise.reject(error)
  }
)

/** 响应拦截器 */
axiosInstance.interceptors.response.use(
  (response: AxiosResponse<BaseResponse>) => {
    const { code, message } = response.data
    if (code === BIZ_SUCCESS_CODE) return response

    const httpStatus = resolveHttpStatusFromBizCode(code, response.status || ApiStatus.error)
    const errorMessage =
      message ||
      (httpStatus === ApiStatus.tooManyRequests
        ? getErrorMessage(httpStatus)
        : $t('httpMsg.requestFailed'))
    throw createHttpError(errorMessage, httpStatus, code, response.data)
  },
  handleError
)

function createHttpError(message: string, code: number, bizCode?: string, data?: unknown) {
  return new HttpError(message, code, { bizCode, data })
}

function shouldEndSession(config: ExtendedAxiosRequestConfig) {
  return (
    !config.skipSessionLogout &&
    !config.url?.startsWith('/api/auth/') &&
    router.currentRoute.value.path !== RoutesAlias.Login
  )
}

function showUnauthorizedError(error: HttpError) {
  if (isUnauthorizedErrorShown) return
  isUnauthorizedErrorShown = true
  showError(error)
  setTimeout(() => {
    isUnauthorizedErrorShown = false
  }, UNAUTHORIZED_DEBOUNCE_TIME)
}

function showTooManyRequestsError(error: HttpError, showMessage: boolean) {
  const shouldShow = showMessage && !isTooManyRequestsErrorShown
  if (shouldShow) {
    isTooManyRequestsErrorShown = true
    setTimeout(() => {
      isTooManyRequestsErrorShown = false
    }, TOO_MANY_REQUESTS_DEBOUNCE_TIME)
  }
  showError(error, shouldShow)
}

function shouldRetry(statusCode: number) {
  return [
    ApiStatus.requestTimeout,
    ApiStatus.internalServerError,
    ApiStatus.badGateway,
    ApiStatus.serviceUnavailable,
    ApiStatus.gatewayTimeout
  ].includes(statusCode)
}

async function retryRequest<T>(
  config: ExtendedAxiosRequestConfig,
  retries: number = MAX_RETRIES
): Promise<T> {
  try {
    return await request<T>(config)
  } catch (error) {
    if (retries > 0 && error instanceof HttpError && shouldRetry(error.code)) {
      await delay(RETRY_DELAY)
      return retryRequest<T>(config, retries - 1)
    }
    throw error
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function request<T = any>(config: ExtendedAxiosRequestConfig): Promise<T> {
  if (
    ['POST', 'PUT'].includes(config.method?.toUpperCase() || '') &&
    config.params &&
    !config.data
  ) {
    config.data = config.params
    config.params = undefined
  }

  const userStore = useUserStore()
  const token = userStore.accessToken

  try {
    const res = await axiosInstance.request<BaseResponse<T>>(config)

    if (config.showSuccessMessage && res.data.message) {
      showSuccess(res.data.message)
    }

    return res.data.data as T
  } catch (error) {
    if (error instanceof HttpError) {
      if (error.code === ApiStatus.unauthorized && shouldEndSession(config)) {
        if (token && userStore.accessToken === token) {
          userStore.logOut()
          showUnauthorizedError(error)
        }
      } else if (error.code === ApiStatus.tooManyRequests) {
        showTooManyRequestsError(error, config.showErrorMessage !== false)
      } else {
        showError(error, config.showErrorMessage !== false)
      }
    }
    return Promise.reject(error)
  }
}

const api = {
  get<T>(config: ExtendedAxiosRequestConfig) {
    return retryRequest<T>({ ...config, method: 'GET' })
  },
  post<T>(config: ExtendedAxiosRequestConfig) {
    return retryRequest<T>({ ...config, method: 'POST' })
  },
  put<T>(config: ExtendedAxiosRequestConfig) {
    return retryRequest<T>({ ...config, method: 'PUT' })
  },
  del<T>(config: ExtendedAxiosRequestConfig) {
    return retryRequest<T>({ ...config, method: 'DELETE' })
  },
  request<T>(config: ExtendedAxiosRequestConfig) {
    return retryRequest<T>(config)
  }
}

export default api
