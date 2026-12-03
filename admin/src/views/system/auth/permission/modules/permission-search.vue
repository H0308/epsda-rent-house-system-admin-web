<template>
  <ArtSearchBar v-model="form" :items="items" @search="emit('search')" @reset="emit('reset')" />
</template>

<script setup lang="ts">
  import { accountTypeLabels, type AccountType } from '@/enums/authEnum'

  defineOptions({ name: 'PermissionSearch' })

  const form = defineModel<{ accountType: AccountType }>({ required: true })
  const emit = defineEmits<{ search: []; reset: [] }>()

  const items = [
    {
      label: '账号体系',
      key: 'accountType',
      type: 'select',
      props: {
        clearable: false,
        options: Object.entries(accountTypeLabels).map(([value, label]) => ({ value, label }))
      }
    }
  ]
</script>
