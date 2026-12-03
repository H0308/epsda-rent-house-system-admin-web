<template>
  <ElDialog
    v-model="visible"
    title="分配权限"
    width="min(540px, 92vw)"
    :close-on-click-modal="false"
    :close-on-press-escape="!saving"
    :show-close="!saving"
    @open="loadTree"
  >
    <p class="mb-3 text-sm text-g-600">
      {{ row?.roleName }}。父节点和子节点独立勾选，请按需选择目录、菜单和操作权限。
    </p>
    <div v-loading="loading" class="min-h-24 max-h-[55vh] overflow-auto">
      <ElForm ref="formRef" :model="form" :disabled="saving || !loaded">
        <ElFormItem prop="permissionIds">
          <ElTree
            ref="tree"
            class="w-full"
            :data="nodes"
            :props="treeProps"
            :empty-text="loaded ? '当前账号体系暂无权限节点' : '权限树未加载'"
            node-key="id"
            show-checkbox
            check-strictly
            default-expand-all
            @check="onCheck"
          />
        </ElFormItem>
      </ElForm>
      <ElButton v-if="!loading && !loaded" text @click="loadTree">重新加载权限树</ElButton>
    </div>
    <template #footer>
      <ElButton :disabled="saving" @click="visible = false">取消</ElButton>
      <ElButton type="primary" :disabled="!loaded" :loading="saving" @click="save">
        保存
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { assignPermissions, fetchPermissionTree } from '@/api/system-manage'
  import { toAccountType } from '@/enums/authEnum'
  import type { ElTree, FormInstance } from 'element-plus'

  defineOptions({ name: 'RolePermissionDialog' })

  const props = defineProps<{ row?: Api.SystemManage.RoleVO }>()
  const visible = defineModel<boolean>({ required: true })
  const emit = defineEmits<{ success: [] }>()
  const tree = ref<InstanceType<typeof ElTree>>()
  const formRef = ref<FormInstance>()
  const nodes = ref<Api.SystemManage.PermissionTreeVO[]>([])
  const form = reactive<Api.SystemManage.AssignPermissionsRequest>({ permissionIds: [] })
  const loaded = ref(false)
  const loading = ref(false)
  const saving = ref(false)
  const treeProps = { label: 'permName', disabled: () => !loaded.value || saving.value }
  let loadVersion = 0

  async function loadTree() {
    const row = props.row
    if (!row) return

    const version = ++loadVersion
    loaded.value = false
    loading.value = true
    nodes.value = []
    form.permissionIds = [...row.permissionIds]
    try {
      const result = await fetchPermissionTree(toAccountType(row.accountType))
      if (loadVersion !== version) return
      nodes.value = result
      await nextTick()
      if (loadVersion !== version) return
      tree.value?.setCheckedKeys(form.permissionIds)
      loaded.value = true
    } catch {
      // 权限树加载失败时保持保存按钮禁用。
    } finally {
      if (loadVersion === version) loading.value = false
    }
  }

  function onCheck() {
    if (saving.value || !loaded.value) return
    form.permissionIds = tree.value?.getCheckedKeys().map(String) ?? []
  }

  async function save() {
    const row = props.row
    const formInstance = formRef.value
    if (!row || !formInstance || !loaded.value || saving.value) return

    saving.value = true
    try {
      if (!(await formInstance.validate().catch(() => false))) return
      await assignPermissions(row.id, { permissionIds: form.permissionIds })
      visible.value = false
      emit('success')
    } catch {
      // 请求层已提示错误，保留当前勾选。
    } finally {
      saving.value = false
    }
  }
</script>
