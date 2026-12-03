<template>
  <div class="art-full-height">
    <RoleSearch v-show="showSearchBar" v-model="searchForm" @search="search" @reset="search" />
    <ElCard class="art-table-card" :class="{ 'mt-3': showSearchBar }">
      <ArtTableHeader
        v-model:columns="columnChecks"
        v-model:show-search-bar="showSearchBar"
        :loading="loading"
        @refresh="refreshData"
      >
        <template #left>
          <ElButton v-auth="permissions.create" type="primary" @click="openEditor()">
            新增角色
          </ElButton>
        </template>
      </ArtTableHeader>
      <ArtTable :loading="loading" :data="filteredRows" :columns="columns" row-key="id" />
    </ElCard>

    <RoleEditDialog v-model="editorVisible" :row="currentRole" @success="refreshData" />
    <RolePermissionDialog v-model="assignVisible" :row="currentRole" @success="refreshData" />
  </div>
</template>

<script setup lang="ts">
  import { deleteRole, fetchGetRoleList } from '@/api/system-manage'
  import ArtButtonMore, {
    type ButtonMoreItem
  } from '@/components/core/forms/art-button-more/index.vue'
  import { authPermissions } from '@/constants/authPermissions'
  import {
    accountTypeLabels,
    type AccountType,
    builtInRoleCodes,
    EnableStatusCode,
    statusLabels,
    toAccountType,
    toEnableStatus
  } from '@/enums/authEnum'
  import { useAuth } from '@/hooks/core/useAuth'
  import { useTable } from '@/hooks/core/useTable'
  import { formatLocalDateTime } from '@/utils/date'
  import { ElMessageBox, ElTag } from 'element-plus'
  import RoleEditDialog from './modules/role-edit-dialog.vue'
  import RolePermissionDialog from './modules/role-permission-dialog.vue'
  import RoleSearch from './modules/role-search.vue'

  defineOptions({ name: 'AuthRole' })

  type Role = Api.SystemManage.RoleVO
  const permissions = authPermissions.role
  const { hasAuth } = useAuth()
  const searchForm = ref<{ accountType?: AccountType; keyword?: string }>({})
  const keyword = ref('')
  const showSearchBar = ref(true)
  const editorVisible = ref(false)
  const assignVisible = ref(false)
  const deletingIds = reactive(new Set<string>())
  const currentRole = ref<Role>()

  const { columns, columnChecks, data, loading, replaceSearchParams, getData, refreshData } =
    useTable({
      core: {
        apiFn: ({ accountType }: { accountType?: AccountType }) => fetchGetRoleList(accountType),
        immediate: hasAuth(permissions.list),
        columnsFactory: () => [
          { prop: 'roleName', label: '角色名称', minWidth: 140, showOverflowTooltip: true },
          { prop: 'roleCode', label: '角色编码', minWidth: 140, showOverflowTooltip: true },
          {
            prop: 'accountType',
            label: '账号体系',
            width: 115,
            formatter: (row) => accountTypeLabels[toAccountType(row.accountType)]
          },
          {
            prop: 'status',
            label: '状态',
            width: 90,
            formatter: (row) =>
              h(ElTag, { type: row.status === EnableStatusCode.ENABLED ? 'success' : 'info' }, () =>
                statusLabels[toEnableStatus(row.status)]
              )
          },
          { prop: 'sort', label: '排序', width: 75 },
          { prop: 'remark', label: '备注', minWidth: 160, showOverflowTooltip: true },
          {
            prop: 'createTime',
            label: '创建时间',
            minWidth: 180,
            formatter: (row) => formatLocalDateTime(row.createTime)
          },
          {
            prop: 'operation',
            label: '操作',
            width: 80,
            fixed: 'right',
            formatter: (row) =>
              h(ArtButtonMore, {
                list: getActions(row),
                onClick: (item: ButtonMoreItem) => handleAction(item, row)
              })
          }
        ]
      }
    })

  const filteredRows = computed(() =>
    data.value.filter((row) =>
      [row.roleName, row.roleCode, row.remark].some((value) =>
        value?.toLowerCase().includes(keyword.value)
      )
    )
  )

  function search() {
    if (!hasAuth(permissions.list)) return
    keyword.value = searchForm.value.keyword?.trim().toLowerCase() ?? ''
    replaceSearchParams({ accountType: searchForm.value.accountType || undefined })
    void getData()
  }

  function isBuiltIn(row: Role) {
    return builtInRoleCodes.some((code) => row.roleCode === code)
  }

  function getActions(row: Role): ButtonMoreItem[] {
    const deleting = deletingIds.has(row.id)
    return [
      {
        key: 'edit',
        label: '编辑角色',
        auth: permissions.update,
        disabled: deleting,
        icon: 'ri:edit-line'
      },
      {
        key: 'assign',
        label: '分配权限',
        auth: permissions.perm,
        disabled: deleting || !hasAuth(authPermissions.permission.list),
        icon: 'ri:key-2-line'
      },
      {
        key: 'delete',
        label: '删除',
        auth: permissions.delete,
        disabled: deleting || isBuiltIn(row),
        icon: 'ri:delete-bin-line'
      }
    ]
  }

  function openEditor(row?: Role) {
    currentRole.value = row
    editorVisible.value = true
  }

  async function handleAction(item: ButtonMoreItem, row: Role) {
    if (item.disabled || deletingIds.has(row.id)) return
    if (item.key === 'edit') {
      openEditor(row)
    } else if (item.key === 'assign') {
      currentRole.value = row
      assignVisible.value = true
    } else if (item.key === 'delete' && !isBuiltIn(row)) {
      deletingIds.add(row.id)
      try {
        const confirmed = await ElMessageBox.confirm(
          `确定删除角色「${row.roleName}」吗？`,
          '删除角色',
          { type: 'warning' }
        ).then(() => true, () => false)
        if (confirmed) {
          await deleteRole(row.id)
          await refreshData()
        }
      } catch {
        // 请求层已提示错误。
      } finally {
        deletingIds.delete(row.id)
      }
    }
  }
</script>
