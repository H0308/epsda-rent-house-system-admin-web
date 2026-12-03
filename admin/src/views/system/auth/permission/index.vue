<template>
  <div class="art-full-height">
    <PermissionSearch
      v-show="showSearchBar"
      v-model="searchForm"
      @search="search"
      @reset="search"
    />
    <ElCard class="art-table-card" :class="{ 'mt-3': showSearchBar }">
      <ArtTableHeader
        v-model:columns="columnChecks"
        v-model:show-search-bar="showSearchBar"
        :loading="loading"
        @refresh="refreshData"
      >
        <template #left>
          <ElSpace wrap>
            <ElButton
              v-auth="permissions.create"
              :disabled="loading"
              type="primary"
              @click="openEditor('create')"
            >
              新增顶级节点
            </ElButton>
            <ElButton :disabled="loading || !hasBranches" @click="setExpanded(true)">
              展开全部
            </ElButton>
            <ElButton :disabled="loading || !hasBranches" @click="setExpanded(false)">
              折叠全部
            </ElButton>
          </ElSpace>
        </template>
      </ArtTableHeader>
      <ArtTable
        ref="table"
        :loading="loading"
        :columns="columns"
        :data="data"
        row-key="id"
        :tree-props="{ children: 'children' }"
      />
    </ElCard>

    <PermissionEditDialog
      v-model="editorVisible"
      :row="activeNode"
      :parent="activeParent"
      :nodes="data"
      :account-type="activeAccountType"
      @success="refreshData"
    />
  </div>
</template>

<script setup lang="ts">
  import { deletePermission, fetchPermissionTree } from '@/api/system-manage'
  import ArtButtonMore, {
    type ButtonMoreItem
  } from '@/components/core/forms/art-button-more/index.vue'
  import ArtTable from '@/components/core/tables/art-table/index.vue'
  import { authPermissions } from '@/constants/authPermissions'
  import {
    type AccountType,
    EnableStatusCode,
    PermissionTypeCode,
    permissionTypeLabels,
    statusLabels,
    toEnableStatus,
    toPermissionType
  } from '@/enums/authEnum'
  import { useAuth } from '@/hooks/core/useAuth'
  import { useTable } from '@/hooks/core/useTable'
  import { ElMessage, ElMessageBox, ElTag } from 'element-plus'
  import PermissionEditDialog from './modules/permission-edit-dialog.vue'
  import PermissionSearch from './modules/permission-search.vue'

  defineOptions({ name: 'AuthPermission' })

  type Permission = Api.SystemManage.PermissionTreeVO
  const permissions = authPermissions.permission
  const { hasAuth } = useAuth()
  const searchForm = ref<{ accountType: AccountType }>({ accountType: 'ADMIN' })
  const activeAccountType = ref<AccountType>('ADMIN')
  const showSearchBar = ref(true)
  const table = ref<InstanceType<typeof ArtTable>>()
  const editorVisible = ref(false)
  const activeNode = ref<Permission>()
  const activeParent = ref<Permission>()
  const deletingIds = reactive(new Set<string>())

  const { columns, columnChecks, data, loading, replaceSearchParams, getData, refreshData } =
    useTable({
      core: {
        apiFn: ({ accountType }: { accountType: AccountType }) => fetchPermissionTree(accountType),
        apiParams: { accountType: activeAccountType.value },
        immediate: hasAuth(permissions.list),
        columnsFactory: () => [
          { prop: 'permName', label: '权限名称', minWidth: 190 },
          {
            prop: 'permType',
            label: '类型',
            width: 130,
            formatter: (row) => permissionTypeLabels[toPermissionType(row.permType)]
          },
          { prop: 'permCode', label: '权限标识', minWidth: 175, showOverflowTooltip: true },
          { prop: 'routePath', label: '路由路径', minWidth: 170, showOverflowTooltip: true },
          { prop: 'component', label: '组件路径', minWidth: 190, showOverflowTooltip: true },
          { prop: 'icon', label: '图标', minWidth: 110, showOverflowTooltip: true },
          { prop: 'sort', label: '排序', width: 75 },
          {
            prop: 'status',
            label: '状态',
            width: 90,
            formatter: (row) =>
              h(ElTag, { type: row.status === EnableStatusCode.ENABLED ? 'success' : 'info' }, () =>
                statusLabels[toEnableStatus(row.status)]
              )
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

  const hasBranches = computed(() => data.value.some((node) => node.children.length > 0))

  function search() {
    if (!hasAuth(permissions.list)) return
    activeAccountType.value = searchForm.value.accountType
    replaceSearchParams({ accountType: activeAccountType.value })
    void getData()
  }

  function setExpanded(expanded: boolean) {
    const elTable = table.value?.elTableRef
    if (!elTable) return

    function visit(nodes: Permission[]) {
      for (const node of nodes) {
        if (!node.children.length) continue
        elTable?.toggleRowExpansion(node, expanded)
        visit(node.children)
      }
    }

    visit(data.value)
  }

  function getActions(row: Permission): ButtonMoreItem[] {
    const deleting = deletingIds.has(row.id)
    return [
      {
        key: 'child',
        label: '新增子节点',
        auth: permissions.create,
        disabled: deleting || row.permType === PermissionTypeCode.BUTTON,
        icon: 'ri:node-tree'
      },
      {
        key: 'edit',
        label: '编辑节点',
        auth: permissions.update,
        disabled: deleting,
        icon: 'ri:edit-line'
      },
      {
        key: 'delete',
        label: '删除节点',
        auth: permissions.delete,
        disabled: deleting,
        icon: 'ri:delete-bin-line'
      }
    ]
  }

  function openEditor(mode: 'create' | 'edit' | 'child', row?: Permission) {
    activeNode.value = mode === 'edit' ? row : undefined
    activeParent.value = mode === 'child' ? row : undefined
    editorVisible.value = true
  }

  async function handleAction(item: ButtonMoreItem, row: Permission) {
    if (item.disabled || deletingIds.has(row.id)) return

    if (item.key === 'edit' || item.key === 'child') {
      openEditor(item.key, row)
      return
    }
    if (item.key !== 'delete') return
    if (row.children.length) {
      ElMessage.warning('请先删除或移走该节点的子节点')
      return
    }

    deletingIds.add(row.id)
    try {
      const confirmed = await ElMessageBox.confirm(
        `确定删除权限节点「${row.permName}」吗？`,
        '删除权限节点',
        { type: 'warning' }
      ).then(() => true, () => false)
      if (confirmed) {
        await deletePermission(row.id)
        await refreshData()
      }
    } catch {
      // 请求层已提示错误。
    } finally {
      deletingIds.delete(row.id)
    }
  }
</script>
