<template>
  <ArtSearchBar v-model="form" :items="items" @search="emit('search')" @reset="emit('reset')" />
</template>

<script setup lang="ts">
  import { dictStatusLabels } from '@/enums/dictEnum'

  defineOptions({ name: 'DictTypeSearch' })

  const props = withDefaults(defineProps<{ keywordPlaceholder?: string }>(), {
    keywordPlaceholder: '字典编码或名称前缀'
  })
  const form = defineModel<Api.Dict.SearchParams>({ required: true })
  const emit = defineEmits<{ search: []; reset: [] }>()

  const items = computed(() => [
    {
      label: '关键词',
      key: 'keyword',
      type: 'input',
      props: { clearable: true, placeholder: props.keywordPlaceholder }
    },
    {
      label: '状态',
      key: 'status',
      type: 'select',
      props: {
        clearable: true,
        placeholder: '全部',
        options: Object.entries(dictStatusLabels).map(([value, label]) => ({ value, label }))
      }
    }
  ])
</script>
