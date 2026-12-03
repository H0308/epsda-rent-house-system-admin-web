<template>
  <ArtSearchBar v-model="form" :items="items" @search="emit('search')" @reset="emit('reset')" />
</template>

<script setup lang="ts">
  import { accountTypeLabels, type AccountType } from '@/enums/authEnum'

  defineOptions({ name: 'RoleSearch' })

  const form = defineModel<{ accountType?: AccountType; keyword?: string }>({ required: true })
  const emit = defineEmits<{ search: []; reset: [] }>()

  const items = [
    {
      label: '账号体系',
      key: 'accountType',
      type: 'select',
      props: {
        clearable: true,
        placeholder: '全部',
        options: Object.entries(accountTypeLabels).map(([value, label]) => ({ value, label }))
      }
    },
    {
      label: '关键词',
      key: 'keyword',
      type: 'input',
      props: { clearable: true, placeholder: '角色名称、编码或备注' }
    }
  ]
</script>
