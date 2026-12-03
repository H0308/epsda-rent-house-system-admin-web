<template>
  <ElDialog
    v-model="visible"
    :title="title"
    width="min(560px, 92vw)"
    :close-on-click-modal="false"
    :close-on-press-escape="!saving"
    :show-close="!saving"
    @open="prepare"
  >
    <ElForm ref="formRef" :model="form" :rules="rules" :disabled="saving" label-width="95px">
      <ElFormItem label="账号体系" prop="accountType">
        <ElInput :model-value="accountTypeLabels[form.accountType]" disabled />
      </ElFormItem>
      <ElFormItem label="父节点" prop="parentId">
        <ElSelect v-model="form.parentId" :disabled="!row" filterable @change="syncPermissionType">
          <ElOption label="顶级节点" :value="rootPermissionId" />
          <ElOption
            v-for="node in parentOptions"
            :key="node.id"
            :label="node.label"
            :value="node.id"
            :disabled="!!row?.children.length && node.permType === PermissionTypeCode.MENU"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="权限类型" prop="permType">
        <ElSelect v-model="form.permType" @change="clearRouteValidation">
          <ElOption
            v-for="value in allowedTypes"
            :key="value"
            :label="permissionTypeLabels[value]"
            :value="value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="权限名称" prop="permName">
        <ElInput v-model.trim="form.permName" :maxlength="authLimits.name" />
      </ElFormItem>
      <ElFormItem label="权限标识" prop="permCode">
        <ElInput v-model.trim="form.permCode" :maxlength="authLimits.permissionCode" />
      </ElFormItem>
      <template v-if="form.permType !== 'BUTTON'">
        <ElFormItem label="路由路径" prop="routePath">
          <ElInput
            v-model.trim="form.routePath"
            :maxlength="authLimits.remark"
            :placeholder="`例如 ${routeExample}`"
          />
        </ElFormItem>
        <ElFormItem v-if="form.permType === 'MENU'" label="组件路径" prop="component">
          <ElInput
            v-model.trim="form.component"
            :maxlength="authLimits.remark"
            placeholder="例如 system/auth/admin/index"
          />
        </ElFormItem>
        <ElFormItem label="图标" prop="icon">
          <ElInput
            v-model.trim="form.icon"
            :maxlength="authLimits.name"
            placeholder="例如 ri:key-2-line"
          />
        </ElFormItem>
      </template>
      <ElFormItem label="排序" prop="sort">
        <ElInputNumber v-model="form.sort" :precision="0" />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="form.status">
          <ElOption
            v-for="(label, value) in statusLabels"
            :key="value"
            :label="label"
            :value="value"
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
  import { createPermission, updatePermission } from '@/api/system-manage'
  import {
    type AccountType,
    type PermissionType,
    accountTypeLabels,
    authLimits,
    PermissionTypeCode,
    permissionTypeLabels,
    rootPermissionId,
    statusLabels,
    toAccountType,
    toEnableStatus,
    toPermissionType
  } from '@/enums/authEnum'
  import type { FormInstance, FormRules } from 'element-plus'

  defineOptions({ name: 'PermissionEditDialog' })

  type Permission = Api.SystemManage.PermissionTreeVO
  type ParentOption = Pick<Permission, 'id' | 'permType' | 'routePath'> & { label: string }
  const props = defineProps<{
    row?: Permission
    parent?: Permission
    nodes: Permission[]
    accountType: AccountType
  }>()
  const visible = defineModel<boolean>({ required: true })
  const emit = defineEmits<{ success: [] }>()
  const formRef = ref<FormInstance>()
  const saving = ref(false)
  const form = reactive<Api.SystemManage.PermissionSaveRequest>({
    accountType: 'ADMIN',
    parentId: rootPermissionId,
    permType: 'DIRECTORY',
    permName: '',
    permCode: '',
    routePath: '',
    component: '',
    icon: '',
    sort: 0,
    status: 'ENABLED'
  })

  const title = computed(() => {
    if (props.row) return '编辑权限节点'
    return props.parent ? '新增子节点' : '新增顶级节点'
  })

  const parentOptions = computed(() => {
    const options: ParentOption[] = []
    function visit(nodes: Permission[], prefix = '') {
      for (const node of nodes) {
        if (
          node.id === props.row?.id ||
          node.permType === PermissionTypeCode.BUTTON ||
          toAccountType(node.accountType) !== form.accountType
        ) {
          continue
        }
        const label = prefix ? `${prefix} / ${node.permName}` : node.permName
        options.push({ id: node.id, permType: node.permType, routePath: node.routePath, label })
        visit(node.children, label)
      }
    }
    visit(props.nodes)
    return options
  })

  const parent = computed(
    () => props.parent ?? parentOptions.value.find((node) => node.id === form.parentId)
  )

  const allowedTypes = computed<PermissionType[]>(() => {
    if (props.row?.children.length) return [toPermissionType(props.row.permType)]
    if (parent.value?.permType === PermissionTypeCode.MENU) return ['BUTTON']
    if (parent.value?.permType === PermissionTypeCode.DIRECTORY) return ['DIRECTORY', 'MENU']
    return ['DIRECTORY', 'MENU', 'BUTTON']
  })

  const parentPath = computed(() => parent.value?.routePath?.trim().replace(/\/$/, '') ?? '')
  const routeExample = computed(() =>
    parentPath.value ? `${parentPath.value}/child` : '/system/auth'
  )

  const rules: FormRules<Api.SystemManage.PermissionSaveRequest> = {
    permName: [{ required: true, whitespace: true, message: '请输入权限名称' }],
    permCode: [{ required: true, whitespace: true, message: '请输入权限标识' }],
    routePath: [
      { required: true, message: '请输入路由路径' },
      {
        validator: (_rule, value: string, done) => {
          const validPath = /^\/(?!\/)[^\s?#]+$/.test(value)
          const prefix = `${parentPath.value}/`
          const matchesParent =
            !parentPath.value || (value.startsWith(prefix) && value.length > prefix.length)
          if (!validPath || !matchesParent) {
            done(new Error(`请输入完整路由路径，例如 ${routeExample.value}`))
            return
          }
          const childPrefix = `${value.replace(/\/$/, '')}/`
          const hasMismatchedChild = props.row?.children.some(
            (node) =>
              node.permType !== PermissionTypeCode.BUTTON &&
              node.routePath?.startsWith('/') &&
              !node.routePath.startsWith(childPrefix)
          )
          if (hasMismatchedChild && value !== props.row?.routePath) {
            done(new Error('更改路径前，请先移走使用当前路径的子节点'))
            return
          }
          done()
        }
      }
    ],
    component: [{ required: true, whitespace: true, message: '请输入组件路径' }]
  }

  function syncPermissionType() {
    if (!allowedTypes.value.includes(form.permType)) {
      form.permType = allowedTypes.value[0]
    }
    clearRouteValidation()
  }

  function clearRouteValidation() {
    formRef.value?.clearValidate(['routePath', 'component'])
  }

  function prepare() {
    const row = props.row
    const parentNode = props.parent
    const accountType = row?.accountType ?? parentNode?.accountType
    form.accountType = accountType ? toAccountType(accountType) : props.accountType
    form.parentId = row?.parentId ?? parentNode?.id ?? rootPermissionId
    form.permType = row ? toPermissionType(row.permType) : allowedTypes.value[0]
    form.permName = row?.permName ?? ''
    form.permCode = row?.permCode ?? ''
    form.routePath = row?.routePath ?? ''
    form.component = row?.component ?? ''
    form.icon = row?.icon ?? ''
    form.sort = row?.sort ?? 0
    form.status = row ? toEnableStatus(row.status) : 'ENABLED'
    formRef.value?.clearValidate()
  }

  async function save() {
    const formInstance = formRef.value
    if (!formInstance || saving.value) return

    saving.value = true
    try {
      if (!(await formInstance.validate().catch(() => false))) return

      const data = { ...form }
      if (data.permType === 'BUTTON') {
        data.routePath = ''
        data.component = ''
        data.icon = ''
      } else if (data.permType === 'DIRECTORY') {
        data.component = 'Layout'
      }

      if (props.row) {
        await updatePermission(props.row.id, data)
      } else {
        await createPermission(data)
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
