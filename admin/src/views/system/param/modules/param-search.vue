<template>
  <ArtSearchBar v-model="form" :items="items" @search="emit('search')" @reset="emit('reset')" />
</template>

<script setup lang="ts">
  import { paramValueTypeLabels } from '@/enums/paramEnum'

  defineOptions({ name: 'ParamSearch' })

  const form = defineModel<Api.Param.SearchParams>({ required: true })
  const emit = defineEmits<{ search: []; reset: [] }>()

  const items = computed(() => [
    {
      label: '关键词',
      key: 'keyword',
      type: 'input',
      props: { clearable: true, placeholder: '参数键或名称前缀' }
    },
    {
      label: '值类型',
      key: 'valueType',
      type: 'select',
      props: {
        clearable: true,
        placeholder: '全部',
        options: Object.entries(paramValueTypeLabels).map(([value, label]) => ({ value, label }))
      }
    }
  ])
</script>
