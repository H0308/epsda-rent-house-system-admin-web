<template>
  <div class="art-full-height">
    <ArtSearchBar
      v-show="showSearchBar"
      v-model="searchForm"
      :items="searchItems"
      @search="search"
      @reset="resetSearchParams"
    />
    <ElCard class="art-table-card" :class="{ 'mt-3': showSearchBar }">
      <ArtTableHeader
        v-model:columns="columnChecks"
        v-model:show-search-bar="showSearchBar"
        :loading="loading"
        @refresh="refreshData"
      >
        <template #left>
          <ElButton
            v-if="isAdmin"
            v-auth="authPermissions.admin.create"
            type="primary"
            @click="emit('edit')"
          >
            新增管理员
          </ElButton>
        </template>
      </ArtTableHeader>
      <ArtTable
        :loading="loading"
        :data="data"
        :columns="columns"
        :pagination="pagination"
        row-key="id"
        @pagination:size-change="handleSizeChange"
        @pagination:current-change="handleCurrentChange"
      />
    </ElCard>

    <AccountRolesDialog
      v-model="rolesVisible"
      :account-type="accountType"
      :account="selectedAccount"
      @success="refreshUpdate"
    />
    <slot />
  </div>
</template>

<script setup lang="ts">
  import { accountActions, fetchAdminPage, fetchUserPage } from '@/api/system-manage'
  import ArtButtonMore, {
    type ButtonMoreItem
  } from '@/components/core/forms/art-button-more/index.vue'
  import { authPermissions } from '@/constants/authPermissions'
  import {
    type AccountType,
    EnableStatusCode,
    statusLabels,
    toEnableStatus
  } from '@/enums/authEnum'
  import { useAuth } from '@/hooks/core/useAuth'
  import { useTable } from '@/hooks/core/useTable'
  import { useUserStore } from '@/store/modules/user'
  import { formatLocalDateTime } from '@/utils/date'
  import { ElAvatar, ElMessage, ElMessageBox, ElTag } from 'element-plus'
  import defaultAvatar from '@imgs/user/avatar.webp'
  import AccountRolesDialog from './AccountRolesDialog.vue'

  defineOptions({ name: 'AccountManagement' })

  type Account = Api.SystemManage.UserAccountVO | Api.SystemManage.AdminAccountVO
  type SearchForm = Pick<Api.SystemManage.AccountPageQuery, 'keyword' | 'status'>

  const props = defineProps<{ accountType: AccountType }>()
  const emit = defineEmits<{ edit: [row?: Api.SystemManage.AdminAccountVO] }>()
  const userStore = useUserStore()
  const { hasAuth } = useAuth()
  const isAdmin = props.accountType === 'ADMIN'
  const permissions = isAdmin ? authPermissions.admin : authPermissions.user
  const actions = accountActions(props.accountType)
  const searchForm = ref<SearchForm>({})
  const showSearchBar = ref(true)
  const rolesVisible = ref(false)
  const selectedAccount = ref<Account>()
  const pendingAccountIds = reactive(new Set<string>())

  const searchItems = [
    {
      label: '关键词',
      key: 'keyword',
      type: 'input',
      props: { clearable: true, placeholder: isAdmin ? '邮箱、用户名或昵称' : '邮箱或昵称' }
    },
    {
      label: '状态',
      key: 'status',
      type: 'select',
      props: {
        clearable: true,
        options: Object.entries(statusLabels).map(([value, label]) => ({ value, label }))
      }
    }
  ]

  const {
    columns,
    columnChecks,
    data,
    loading,
    pagination,
    replaceSearchParams,
    resetSearchParams,
    getDataDebounced,
    handleSizeChange,
    handleCurrentChange,
    refreshData,
    refreshCreate,
    refreshRemove,
    refreshUpdate
  } = useTable({
    core: {
      apiFn: isAdmin ? fetchAdminPage : fetchUserPage,
      apiParams: { pageNum: 1, pageSize: 20 },
      immediate: hasAuth(permissions.list),
      columnsFactory: () => [
        {
          prop: 'avatar',
          label: '头像',
          width: 90,
          formatter: (row) =>
            h(
              ElAvatar,
              { src: row.avatar || defaultAvatar, size: 36, alt: row.nickname },
              () => row.nickname?.slice(0, 1) || '账'
            )
        },
        { prop: 'email', label: '邮箱', minWidth: 200, showOverflowTooltip: true },
        ...(isAdmin ? [{ prop: 'username', label: '用户名', minWidth: 120 }] : []),
        { prop: 'nickname', label: '昵称', minWidth: 120, showOverflowTooltip: true },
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
          prop: 'lastLoginTime',
          label: '最近登录',
          minWidth: 180,
          formatter: (row) => formatLocalDateTime(row.lastLoginTime)
        },
        {
          prop: 'createTime',
          label: '创建时间',
          minWidth: 180,
          formatter: (row) => formatLocalDateTime(row.createTime)
        },
        {
          prop: 'operation',
          label: '操作',
          fixed: 'right',
          width: 80,
          formatter: (row) =>
            h(ArtButtonMore, {
              list: getActionItems(row),
              onClick: (item: ButtonMoreItem) => handleAction(item, row)
            })
        }
      ]
    }
  })

  defineExpose({ refreshCreate, refreshUpdate })

  function search(values: SearchForm) {
    if (!hasAuth(permissions.list)) return
    replaceSearchParams(values)
    getDataDebounced()
  }

  function isCurrentAdmin(row: Account) {
    return isAdmin && row.id === userStore.info.id
  }

  function getActionItems(row: Account): ButtonMoreItem[] {
    const busy = pendingAccountIds.has(row.id)
    const locked = busy || isCurrentAdmin(row)
    const statusLabel = row.status === EnableStatusCode.ENABLED ? '禁用' : '启用'
    const items: ButtonMoreItem[] = [
      {
        key: 'avatar',
        label: '重置头像',
        auth: permissions.update,
        disabled: busy,
        icon: 'ri:image-line'
      },
      {
        key: 'resetPassword',
        label: '重置密码',
        auth: permissions.resetPassword,
        disabled: locked,
        icon: 'ri:key-2-line'
      },
      {
        key: 'status',
        label: statusLabel,
        auth: permissions.status,
        disabled: locked,
        icon: 'ri:toggle-line'
      },
      {
        key: 'roles',
        label: '分配角色',
        auth: permissions.role,
        disabled: locked || !hasAuth(authPermissions.role.list),
        icon: 'ri:team-line'
      },
      {
        key: 'delete',
        label: '删除',
        auth: permissions.delete,
        disabled: locked,
        icon: 'ri:delete-bin-line'
      }
    ]
    if (isAdmin) {
      items.unshift({
        key: 'edit',
        label: '编辑管理员',
        auth: permissions.update,
        disabled: busy,
        icon: 'ri:edit-line'
      })
    }
    return items
  }

  async function handleAction(item: ButtonMoreItem, row: Account) {
    if (item.disabled || pendingAccountIds.has(row.id)) return

    if (item.key === 'edit' && 'username' in row) {
      emit('edit', row)
      return
    }
    if (item.key === 'roles') {
      if (isCurrentAdmin(row)) return
      selectedAccount.value = row
      rolesVisible.value = true
      return
    }
    if (item.key !== 'avatar' && isCurrentAdmin(row)) return

    pendingAccountIds.add(row.id)
    try {
      const message =
        item.key === 'resetPassword'
          ? `确定重置账号「${row.email}」的密码吗？` +
            '系统将生成随机密码并发送至该邮箱，同时使该账号当前登录态失效。'
          : `确定${item.label}账号「${row.email}」吗？`
      const confirmed = await ElMessageBox.confirm(message, '确认操作', { type: 'warning' }).then(
        () => true,
        () => false
      )
      if (!confirmed) return

      if (item.key === 'resetPassword') {
        await actions.resetPassword(row.id)
        ElMessage.success('密码已重置，新密码已发送至对方邮箱')
        return
      }
      if (item.key === 'delete') {
        await actions.remove(row.id)
        await refreshRemove()
        return
      }
      if (item.key === 'status') {
        const status = row.status === EnableStatusCode.ENABLED ? 'DISABLED' : 'ENABLED'
        await actions.updateStatus(row.id, status)
      }
      if (item.key === 'avatar') {
        const avatar = await actions.resetAvatar(row.id)
        if (isCurrentAdmin(row)) userStore.info.avatar = avatar
      }
      await refreshUpdate()
    } catch {
      // 请求层已提示错误。
    } finally {
      pendingAccountIds.delete(row.id)
    }
  }
</script>
