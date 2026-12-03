<template>
  <ElSelect v-model="model" :clearable="clearable" :loading="loading">
    <ElOption
      v-for="option in currentOptions"
      :key="option.value"
      :label="option.label"
      :value="option.value"
    />
  </ElSelect>
</template>

<script setup lang="ts">
  import { useDict } from '@/hooks/business/useDict'

  defineOptions({ name: 'DictSelect' })

  const props = defineProps<{
    dictCode: string
    clearable?: boolean
    selectDefault?: boolean
  }>()
  const model = defineModel<string | null>()
  const { options, loading } = useDict(() => props.dictCode)
  const currentOptions = computed(() => options.value[props.dictCode])
  let initializedCode: string | undefined

  watch(
    [() => props.dictCode, () => props.selectDefault, currentOptions],
    ([code, selectDefault, entries], previous) => {
      if (code !== previous?.[0]) initializedCode = undefined
      if (!selectDefault || !entries?.length || initializedCode === code) return

      initializedCode = code
      if (model.value == null || model.value === '') {
        const defaultOption = entries.find((option) => option.defaultItem)
        if (defaultOption) model.value = defaultOption.value
      }
    },
    { immediate: true }
  )
</script>
