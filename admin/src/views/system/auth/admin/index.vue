<template>
  <AccountManagement ref="table" account-type="ADMIN" @edit="openEditor">
    <AdminEditDialog v-model="editorVisible" :row="currentAdmin" @success="refreshTable" />
  </AccountManagement>
</template>

<script setup lang="ts">
  import AccountManagement from '@/components/business/auth/AccountManagement.vue'
  import AdminEditDialog from './modules/admin-edit-dialog.vue'

  defineOptions({ name: 'AuthAdmin' })

  const table = ref<InstanceType<typeof AccountManagement>>()
  const editorVisible = ref(false)
  const currentAdmin = ref<Api.SystemManage.AdminAccountVO>()

  function openEditor(row?: Api.SystemManage.AdminAccountVO) {
    currentAdmin.value = row
    editorVisible.value = true
  }

  function refreshTable() {
    if (currentAdmin.value) {
      table.value?.refreshUpdate()
    } else {
      table.value?.refreshCreate()
    }
  }
</script>
