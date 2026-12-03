<template>
  <AccountManagement account-type="USER" />
</template>

<script setup lang="ts">
  import AccountManagement from '@/components/business/auth/AccountManagement.vue'

  defineOptions({ name: 'AuthUser' })
</script>
