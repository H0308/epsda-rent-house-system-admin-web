import { useDictStore } from '@/store/modules/dict'
import { useUserStore } from '@/store/modules/user'
import { computed, ref, toValue, watch, type MaybeRefOrGetter } from 'vue'

export function useDict(input: MaybeRefOrGetter<string | readonly string[]>) {
  const store = useDictStore()
  const userStore = useUserStore()
  const loading = ref(false)
  const codes = computed(() => {
    const value = toValue(input)
    return typeof value === 'string' ? (value ? [value] : []) : value.filter(Boolean)
  })

  const options = computed(() =>
    Object.fromEntries(codes.value.map((code) => [code, store.getOptions(code)]))
  )

  watch(
    [codes, () => store.revision],
    async ([currentCodes], _, onCleanup) => {
      loading.value = Boolean(userStore.accessToken && currentCodes.length)
      if (!loading.value) return

      let active = true
      onCleanup(() => {
        active = false
      })

      try {
        await store.loadDicts(currentCodes)
      } catch {
        // 请求层已提示错误。
      } finally {
        if (active) loading.value = false
      }
    },
    { immediate: true }
  )

  return { options, loading, getLabel: store.getLabel, getTagType: store.getTagType }
}
