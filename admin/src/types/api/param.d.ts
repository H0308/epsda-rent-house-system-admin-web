import type { ParamValueType } from '@/enums/paramEnum'

declare global {
  namespace Api {
    namespace Param {
      interface SearchParams {
        keyword?: string
        valueType?: ParamValueType
      }

      interface ParamPageQuery extends Partial<Common.CommonSearchParams>, SearchParams {}

      interface ParamUpdateRequest {
        paramName: string
        paramValue: string
        remark?: string
      }

      interface ParamCreateRequest extends ParamUpdateRequest {
        paramKey: string
        valueType: ParamValueType
      }

      /** 公开系统参数映射（参数键 -> 参数值，未配置的参数不出现） */
      type PublicParams = Partial<Record<string, string>>

      interface ParamVO {
        id: string
        paramKey: string
        paramName: string
        paramValue: string
        valueType: ParamValueType
        builtin: boolean
        remark: string
        createTime: string
        updateTime: string
      }
    }
  }
}
