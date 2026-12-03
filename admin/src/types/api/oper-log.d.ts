import type { OperLogStatus, OperatorType } from '@/enums/operLogEnum'

declare global {
  namespace Api {
    namespace OperLog {
      interface OperLogPageQuery {
        pageNum?: number
        pageSize?: number
        serviceName?: string
        module?: string
        operType?: string
        operatorType?: OperatorType
        operatorId?: string
        operatorKeyword?: string
        status?: OperLogStatus
        traceId?: string
        startTime?: string
        endTime?: string
      }

      interface OperLogPageVO {
        id: string
        traceId: string
        serviceName: string
        module: string
        title: string
        operType: string
        operatorType: string
        operatorId: string | null
        operatorAccount: string
        operatorName: string
        requestMethod: string
        requestUri: string
        clientIp: string
        status: OperLogStatus
        errorCode: string
        costMs: number
        operateTime: string
      }

      interface OperLogDetailVO extends OperLogPageVO {
        eventId: string
        methodName: string
        userAgent: string
        requestParams: string
        responseResult: string
        errorMessage: string
        createTime: string
      }

      interface OperLogBatchDeleteRequest {
        ids: string[]
      }

      interface OperLogCleanRequest {
        retentionDays: number
      }
    }
  }
}
