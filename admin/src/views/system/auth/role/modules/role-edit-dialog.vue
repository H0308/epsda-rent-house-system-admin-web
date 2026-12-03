<template>
  <ElDialog
    v-model="visible"
    :title="row ? '编辑角色' : '新增角色'"
    width="min(520px, 92vw)"
    :close-on-click-modal="false"
    :close-on-press-escape="!saving"
    :show-close="!saving"
    @open="prepare"
  >
    <ElForm ref="formRef" :model="form" :rules="rules" :disabled="saving" label-width="90px">
      <ElFormItem label="账号体系" prop="accountType">
        <ElSelect v-model="form.accountType" :disabled="!!row">
          <ElOption
            v-for="(label, value) in accountTypeLabels"
            :key="value"
            :label="label"
            :value="value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="角色编码" prop="roleCode">
        <ElInput
          v-model.trim="form.roleCode"
          :maxlength="authLimits.name"
          :disabled="builtIn"
        />
      </ElFormItem>
      <ElFormItem label="角色名称" prop="roleName">
        <ElInput v-model.trim="form.roleName" :maxlength="authLimits.name" />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="form.status" :disabled="builtIn">
          <ElOption
            v-for="(label, value) in statusLabels"
            :key="value"
            :label="label"
            :value="value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="排序" prop="sort">
        <ElInputNumber v-model="form.sort" :precision="0" />
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput v-model.trim="form.remark" type="textarea" :maxlength="authLimits.remark" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="saving" @click="visible = false">取消</ElButton>
      <ElButton type="primary" :loading="saving" @click="save">保存</ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { createRole, updateRole } from '@/api/system-manage'
  import {
    accountTypeLabels,
    authLimits,
    builtInRoleCodes,
    statusLabels,
    toAccountType,
    toEnableStatus
  } from '@/enums/authEnum'
  import type { FormInstance, FormRules } from 'element-plus'

  defineOptions({ name: 'RoleEditDialog' })

  const props = defineProps<{ row?: Api.SystemManage.RoleVO }>()
  const visible = defineModel<boolean>({ required: true })
  const emit = defineEmits<{ success: [] }>()
  const formRef = ref<FormInstance>()
  const saving = ref(false)
  const builtIn = computed(() => builtInRoleCodes.some((code) => props.row?.roleCode === code))
  const form = reactive<Api.SystemManage.RoleSaveRequest>({
    accountType: 'ADMIN',
    roleCode: '',
    roleName: '',
    status: 'ENABLED',
    sort: 0,
    remark: ''
  })
  const rules: FormRules<Api.SystemManage.RoleSaveRequest> = {
    accountType: [{ required: true, message: '请选择账号体系' }],
    roleCode: [{ required: true, whitespace: true, message: '请输入角色编码' }],
    roleName: [{ required: true, whitespace: true, message: '请输入角色名称' }]
  }

  function prepare() {
    const row = props.row
    form.accountType = row ? toAccountType(row.accountType) : 'ADMIN'
    form.roleCode = row?.roleCode ?? ''
    form.roleName = row?.roleName ?? ''
    form.status = row ? toEnableStatus(row.status) : 'ENABLED'
    form.sort = row?.sort ?? 0
    form.remark = row?.remark ?? ''
    formRef.value?.clearValidate()
  }

  async function save() {
    const formInstance = formRef.value
    if (!formInstance || saving.value) return

    saving.value = true
    try {
      if (!(await formInstance.validate().catch(() => false))) return
      if (props.row) {
        await updateRole(props.row.id, { ...form })
      } else {
        await createRole({ ...form })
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
