import type { DictStatus, DictStatusCode, DictTagElType, DictTagType } from '@/enums/dictEnum'

declare global {
  namespace Api {
    namespace Dict {
      interface SearchParams {
        keyword?: string
        status?: DictStatus
      }

      interface DictTypePageQuery extends Partial<Common.CommonSearchParams>, SearchParams {}

      interface DictItemListQuery {
        dictTypeId: string
      }

      interface DictItemPageQuery extends DictTypePageQuery, DictItemListQuery {}

      interface DictBatchOptionsQuery {
        codes: string
      }

      interface DictStatusUpdateRequest {
        status: DictStatus
      }

      interface DictTypeUpdateRequest {
        dictName: string
        status?: DictStatus
        sort?: number
        remark?: string
      }

      interface DictTypeCreateRequest extends DictTypeUpdateRequest {
        dictCode: string
      }

      interface DictItemUpdateRequest {
        itemLabel: string
        itemValue: string
        tagType?: DictTagType | null
        defaultItem?: boolean
        sort?: number
        status?: DictStatus
        remark?: string
      }

      interface DictItemCreateRequest extends DictItemUpdateRequest {
        dictTypeId: string
      }

      interface DictTypeVO {
        id: string
        dictCode: string
        dictName: string
        status: DictStatusCode
        builtin: boolean
        sort: number
        remark: string
        createTime: string
        updateTime: string
      }

      interface DictItemVO {
        id: string
        dictTypeId: string
        dictCode: string
        itemLabel: string
        itemValue: string
        tagType: DictTagElType
        defaultItem: boolean
        sort: number
        status: DictStatusCode
        remark: string
        createTime: string
        updateTime: string
      }

      interface DictOptionVO {
        label: string
        value: string
        tagType: DictTagElType
        defaultItem: boolean
        sort: number
      }
    }
  }
}
