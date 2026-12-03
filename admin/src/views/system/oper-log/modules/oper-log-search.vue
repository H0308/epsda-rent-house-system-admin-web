<template>
  <ArtSearchBar
    v-model="form"
    :items="items"
    label-width="88px"
    @search="emit('search')"
    @reset="emit('reset')"
  />
</template>

<script setup lang="ts">
  import type { SearchFormItem } from '@/components/core/forms/art-search-bar/index.vue'
  import {
    operLogOperatorLabels,
    OperLogStatusCode,
    operLogStatusFallback
  } from '@/enums/operLogEnum'

  defineOptions({ name: 'OperLogSearch' })

  export type OperLogSearchForm = Pick<
    Api.OperLog.OperLogPageQuery,
    | 'module'
    | 'operType'
    | 'status'
    | 'operatorType'
    | 'operatorKeyword'
    | 'serviceName'
    | 'traceId'
  > & { operateTimeRange?: [string, string] }

  const props = defineProps<{
    typeOptions: readonly Api.Dict.DictOptionVO[]
    statusOptions: readonly Api.Dict.DictOptionVO[]
  }>()
  const form = defineModel<OperLogSearchForm>({ required: true })
  const emit = defineEmits<{ search: []; reset: [] }>()

  const operatorOptions = Object.entries(operLogOperatorLabels).map(([value, label]) => ({
    value,
    label
  }))
  const statusOptions = computed(() =>
    [OperLogStatusCode.SUCCESS, OperLogStatusCode.FAILURE].map((value) => ({
      value,
      label:
        props.statusOptions.find((option) => option.value === String(value))?.label ??
        operLogStatusFallback[value].label
    }))
  )

  const items = computed<SearchFormItem[]>(() => [
    {
      label: '业务模块',
      key: 'module',
      type: 'input',
      props: { clearable: true, placeholder: '模块名称前缀' }
    },
    {
      label: '操作类型',
      key: 'operType',
      type: 'select',
      props: { clearable: true, placeholder: '全部', options: props.typeOptions }
    },
    {
      label: '操作结果',
      key: 'status',
      type: 'select',
      props: { clearable: true, placeholder: '全部', options: statusOptions.value }
    },
    {
      label: '账号体系',
      key: 'operatorType',
      type: 'select',
      props: { clearable: true, placeholder: '全部', options: operatorOptions }
    },
    {
      label: '操作人',
      key: 'operatorKeyword',
      type: 'input',
      props: { clearable: true, placeholder: '邮箱或昵称前缀' }
    },
    {
      label: '来源服务',
      key: 'serviceName',
      type: 'input',
      props: { clearable: true, placeholder: '例如 epsda-auth-service' }
    },
    {
      label: '链路 ID',
      key: 'traceId',
      type: 'input',
      props: { clearable: true, placeholder: '输入完整链路 ID' }
    },
    {
      label: '操作时间',
      key: 'operateTimeRange',
      type: 'datetimerange',
      span: 12,
      props: {
        type: 'datetimerange',
        valueFormat: 'YYYY-MM-DD HH:mm:ss',
        startPlaceholder: '开始时间',
        endPlaceholder: '结束时间',
        rangeSeparator: '至',
        class: '!w-full'
      }
    }
  ])
</script>
