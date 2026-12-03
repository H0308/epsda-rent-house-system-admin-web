<template>
  <ElTag :type="tagType || undefined">{{ label }}</ElTag>
</template>

<script setup lang="ts">
  import { useDict } from '@/hooks/business/useDict'

  defineOptions({ name: 'DictTag' })

  const props = defineProps<{ dictCode: string; value: string }>()
  const { getLabel, getTagType } = useDict(() => props.dictCode)
  const label = computed(() => getLabel(props.dictCode, props.value))
  const tagType = computed(() => getTagType(props.dictCode, props.value))
</script>
