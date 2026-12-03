<template>
  <ElDialog
    v-model="visible"
    title="分配角色"
    width="min(480px, 92vw)"
    :close-on-click-modal="false"
    :close-on-press-escape="!saving"
    :show-close="!saving"
    @open="loadRoles"
  >
    <p v-if="account" class="mb-3 text-sm text-g-600">{{ account.email }}</p>
    <ElForm ref="formRef" :model="form" :disabled="saving || !loaded" label-width="72px">
      <ElFormItem label="角色" prop="roleIds">
        <ElSelect v-model="form.roleIds" multiple filterable clearable :loading="loading">
          <ElOption
            v-for="role in roles"
            :key="role.id"
            :label="role.roleName"
            :value="role.id"
          />
        </ElSelect>
      </ElFormItem>
    </ElForm>
    <ElButton v-if="!loading && !loaded" text @click="loadRoles">重新加载角色</ElButton>
    <template #footer>
      <ElButton :disabled="saving" @click="visible = false">取消</ElButton>
      <ElButton type="primary" :disabled="!loaded" :loading="saving" @click="save">
        保存
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { accountActions, fetchGetRoleList } from '@/api/system-manage'
  import type { AccountType } from '@/enums/authEnum'
  import { useUserStore } from '@/store/modules/user'
  import type { FormInstance } from 'element-plus'

  defineOptions({ name: 'AccountRolesDialog' })

  const visible = defineModel<boolean>({ required: true })
  const props = defineProps<{
    accountType: AccountType
    account?: Api.SystemManage.UserAccountVO
  }>()
  const emit = defineEmits<{ success: [] }>()

  const userStore = useUserStore()
  const formRef = ref<FormInstance>()
  const form = reactive<Api.SystemManage.AssignRolesRequest>({ roleIds: [] })
  const roles = ref<Api.SystemManage.RoleVO[]>([])
  const loading = ref(false)
  const loaded = ref(false)
  const saving = ref(false)
  let loadVersion = 0

  async function loadRoles() {
    const version = ++loadVersion
    form.roleIds = [...(props.account?.roleIds ?? [])]
    roles.value = []
    loaded.value = false
    loading.value = true

    try {
      const result = await fetchGetRoleList(props.accountType)
      if (loadVersion !== version) return
      roles.value = result
      loaded.value = true
    } catch {
      // 保存按钮保持禁用，避免用未加载的角色列表覆盖现有分配。
    } finally {
      if (loadVersion === version) loading.value = false
    }
  }

  async function save() {
    const formInstance = formRef.value
    const account = props.account
    if (!formInstance || !account || saving.value || !loaded.value) return
    if (props.accountType === 'ADMIN' && account.id === userStore.info.id) return

    saving.value = true
    try {
      if (!(await formInstance.validate().catch(() => false))) return
      await accountActions(props.accountType).assignRoles(account.id, { roleIds: form.roleIds })
      visible.value = false
      emit('success')
    } catch {
      // 请求层已提示错误，保留当前选择。
    } finally {
      saving.value = false
    }
  }
</script>
