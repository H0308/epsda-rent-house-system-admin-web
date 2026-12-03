import { fetchDictOptionsBatch } from '@/api/dict'
import { dictLimits } from '@/enums/dictEnum'
import { defineStore } from 'pinia'
import { ref, shallowReactive, watch } from 'vue'
import { useUserStore } from './user'

type Options = readonly Api.Dict.DictOptionVO[]
const emptyOptions: Options = []

export const useDictStore = defineStore('dictStore', () => {
  const userStore = useUserStore()
  const cache = shallowReactive(new Map<string, Options>())
  const pending = new Map<string, Promise<Options>>()
  const revision = ref(0)

  function getOptions(code: string): Options {
    return cache.get(code) ?? emptyOptions
  }

  function getLabel(code: string, value: string) {
    return getOptions(code).find((option) => option.value === value)?.label ?? value
  }

  function getTagType(code: string, value: string) {
    return getOptions(code).find((option) => option.value === value)?.tagType ?? ''
  }

  function fetchBatch(codes: string[]) {
    const response = fetchDictOptionsBatch(codes)
    return codes.map((code) => {
      const request: Promise<Options> = response
        .then((result) => {
          const options = Object.hasOwn(result, code) ? result[code] : emptyOptions
          // 失效前发出的请求不能写入当前缓存。
          if (pending.get(code) === request) cache.set(code, options)
          return options
        })
        .finally(() => {
          if (pending.get(code) === request) pending.delete(code)
        })

      pending.set(code, request)
      return request
    })
  }

  function loadDict(code: string): Promise<Options> {
    const cached = cache.get(code)
    if (cached) return Promise.resolve(cached)

    return pending.get(code) ?? fetchBatch([code])[0]
  }

  async function loadDicts(codes: readonly string[]) {
    const uniqueCodes = [...new Set(codes)]
    const missing = uniqueCodes.filter((code) => !cache.has(code) && !pending.has(code))
    for (let offset = 0; offset < missing.length; offset += dictLimits.batchSize) {
      fetchBatch(missing.slice(offset, offset + dictLimits.batchSize))
    }
    const entries = await Promise.all(
      uniqueCodes.map(async (code) => [code, await loadDict(code)] as const)
    )
    return Object.fromEntries(entries)
  }

  function invalidate(code: string) {
    pending.delete(code)
    cache.delete(code)
    revision.value++
  }

  function clear() {
    pending.clear()
    cache.clear()
    revision.value++
  }

  watch(() => userStore.accessToken, clear, { flush: 'sync' })

  return { revision, loadDict, loadDicts, getOptions, getLabel, getTagType, invalidate, clear }
})
