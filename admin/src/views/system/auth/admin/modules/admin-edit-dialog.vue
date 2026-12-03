<template>
  <ElDialog
    v-model="visible"
    :title="row ? '编辑管理员' : '新增管理员'"
    width="min(520px, 92vw)"
    :close-on-click-modal="false"
    :close-on-press-escape="!saving"
    :show-close="!saving"
    @open="prepare"
  >
    <ElForm ref="formRef" :model="form" :rules="rules" :disabled="saving" label-width="102px">
      <ElFormItem label="邮箱" prop="email">
        <ElInput v-model.trim="form.email" :maxlength="authLimits.email" :disabled="!!row" />
      </ElFormItem>
      <ElFormItem label="用户名" prop="username">
        <ElInput v-model.trim="form.username" :maxlength="authLimits.name" :disabled="!!row" />
      </ElFormItem>
      <ElFormItem label="昵称" prop="nickname">
        <ElInput v-model.trim="form.nickname" :maxlength="authLimits.name" />
      </ElFormItem>
      <ElFormItem v-if="!row" label="初始密码" prop="password">
        <ElInput
          v-model="form.password"
          type="password"
          autocomplete="new-password"
          :maxlength="authLimits.passwordMax"
          show-password
        />
      </ElFormItem>
      <ElFormItem v-if="!row && canListRoles" label="初始角色" prop="roleIds">
        <ElSelect
          v-model="form.roleIds"
          multiple
          clearable
          filterable
          :loading="loadingRoles"
          placeholder="可选"
        >
          <ElOption
            v-for="role in roles"
            :key="role.id"
            :label="role.roleName"
            :value="role.id"
          />
        </ElSelect>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="saving" @click="visible = false">取消</ElButton>
      <ElButton type="primary" :loading="saving" @click="save">保存</ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { createAdmin, fetchGetRoleList, updateAdmin } from '@/api/system-manage'
  import { authPermissions } from '@/constants/authPermissions'
  import { authLimits } from '@/enums/authEnum'
  import { useAuth } from '@/hooks/core/useAuth'
  import { emailRules, passwordLengthRule } from '@/utils/auth/formRules'
  import type { FormInstance, FormRules } from 'element-plus'

  defineOptions({ name: 'AdminEditDialog' })

  const visible = defineModel<boolean>({ required: true })
  const props = defineProps<{ row?: Api.SystemManage.AdminAccountVO }>()
  const emit = defineEmits<{ success: [] }>()
  const { hasAuth } = useAuth()
  const canListRoles = computed(() => hasAuth(authPermissions.role.list))
  const formRef = ref<FormInstance>()
  const form = reactive<Api.SystemManage.AdminCreateRequest>({
    email: '',
    username: '',
    nickname: '',
    password: '',
    roleIds: []
  })
  const saving = ref(false)
  const loadingRoles = ref(false)
  const roles = ref<Api.SystemManage.RoleVO[]>([])

  const rules = computed<FormRules<Api.SystemManage.AdminCreateRequest>>(() =>
    props.row
      ? {}
      : {
          email: emailRules,
          username: [{ required: true, whitespace: true, message: '请输入用户名' }],
          password: [{ required: true, message: '请输入初始密码' }, passwordLengthRule]
        }
  )

  async function prepare() {
    form.email = props.row?.email ?? ''
    form.username = props.row?.username ?? ''
    form.nickname = props.row?.nickname ?? ''
    form.password = ''
    form.roleIds = []
    formRef.value?.clearValidate()

    if (props.row || !canListRoles.value) return
    roles.value = []
    loadingRoles.value = true
    try {
      roles.value = await fetchGetRoleList('ADMIN')
    } catch {
      // 初始角色可选，仍可创建账号。
    } finally {
      loadingRoles.value = false
    }
  }

  async function save() {
    const formInstance = formRef.value
    if (!formInstance || saving.value) return

    saving.value = true
    try {
      if (!(await formInstance.validate().catch(() => false))) return
      const { email, username, nickname, password, roleIds } = form
      if (props.row) {
        await updateAdmin(props.row.id, { nickname })
      } else {
        await createAdmin({ email, username, nickname, password, roleIds })
      }
      visible.value = false
      emit('success')
    } catch {
      // 请求层已提示错误，保留表单。
    } finally {
      saving.value = false
    }
  }
</script>
