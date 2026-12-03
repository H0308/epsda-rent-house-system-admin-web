<template>
  <div class="art-full-height">
    <ParamSearch v-show="showSearchBar" v-model="searchForm" @search="search" @reset="search" />
    <ElCard class="art-table-card" :class="{ 'mt-3': showSearchBar }">
      <ArtTableHeader
        v-model:columns="columnChecks"
        v-model:show-search-bar="showSearchBar"
        :loading="loading"
        @refresh="refreshTable"
      >
        <template #left>
          <ElButton v-auth="permissions.create" type="primary" @click="openEditor()">
            新增参数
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

    <ParamDialog v-model="editorVisible" :row="editorRow" @success="onSaved" />
  </div>
</template>

<script setup lang="ts">
  import { deleteParam, fetchParamPage } from '@/api/param'
  import ArtButtonMore, {
    type ButtonMoreItem
  } from '@/components/core/forms/art-button-more/index.vue'
  import { paramPermissions as permissions } from '@/constants/paramPermissions'
  import { getParamValueTypeLabel, paramValueTypeTagTypes } from '@/enums/paramEnum'
  import { useAuth } from '@/hooks/core/useAuth'
  import { useTable } from '@/hooks/core/useTable'
  import { formatLocalDateTime } from '@/utils/date'
  import { ElMessageBox, ElTag } from 'element-plus'
  import ParamDialog from './modules/param-dialog.vue'
  import ParamSearch from './modules/param-search.vue'

  defineOptions({ name: 'SystemParam' })

  type Param = Api.Param.ParamVO
  const { hasAuth } = useAuth()
  const showSearchBar = ref(true)
  const searchForm = ref<Api.Param.SearchParams>({})
  const editorVisible = ref(false)
  const editorRow = ref<Param>()
  const deletingIds = reactive(new Set<string>())

  const {
    columns,
    columnChecks,
    data,
    loading,
    pagination,
    replaceSearchParams,
    getDataDebounced,
    handleSizeChange,
    handleCurrentChange,
    refreshData,
    refreshCreate,
    refreshUpdate,
    refreshRemove
  } = useTable({
    core: {
      apiFn: fetchParamPage,
      apiParams: { pageNum: 1, pageSize: 20 },
      immediate: hasAuth(permissions.list),
      columnsFactory: () => [
        { prop: 'paramKey', label: '参数键', minWidth: 170, showOverflowTooltip: true },
        { prop: 'paramName', label: '参数名称', minWidth: 140, showOverflowTooltip: true },
        { prop: 'paramValue', label: '参数值', minWidth: 200, showOverflowTooltip: true },
        {
          prop: 'valueType',
          label: '值类型',
          width: 95,
          formatter: (row) =>
            h(
              ElTag,
              { type: paramValueTypeTagTypes[row.valueType] ?? 'info' },
              () => getParamValueTypeLabel(row.valueType)
            )
        },
        {
          prop: 'builtin',
          label: '来源',
          width: 90,
          formatter: (row) => (row.builtin ? '内置' : '自定义')
        },
        { prop: 'remark', label: '备注', minWidth: 150, showOverflowTooltip: true },
        {
          prop: 'updateTime',
          label: '更新时间',
          minWidth: 175,
          formatter: (row) => formatLocalDateTime(row.updateTime)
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

  function search() {
    if (!hasAuth(permissions.list)) return
    replaceSearchParams({
      keyword: searchForm.value.keyword?.trim() || undefined,
      valueType: searchForm.value.valueType || undefined
    })
    getDataDebounced()
  }

  function refreshTable() {
    if (hasAuth(permissions.list)) void refreshData()
  }

  function openEditor(row?: Param) {
    editorRow.value = row
    editorVisible.value = true
  }

  function onSaved(created: boolean) {
    if (!hasAuth(permissions.list)) return
    void (created ? refreshCreate() : refreshUpdate())
  }

  function getActions(row: Param): ButtonMoreItem[] {
    const busy = deletingIds.has(row.id)
    return [
      {
        key: 'edit',
        label: '编辑',
        auth: permissions.update,
        disabled: busy,
        icon: 'ri:edit-line'
      },
      {
        key: 'delete',
        label: '删除',
        auth: permissions.delete,
        disabled: busy || row.builtin,
        icon: 'ri:delete-bin-line'
      }
    ]
  }

  async function handleAction(item: ButtonMoreItem, row: Param) {
    if (item.disabled || (item.auth && !hasAuth(item.auth))) return
    if (deletingIds.has(row.id)) return

    if (item.key === 'edit') {
      openEditor(row)
      return
    }
    if (item.key !== 'delete' || row.builtin) return

    const confirmed = await ElMessageBox.confirm(
      `确定删除系统参数「${row.paramName}」吗？删除后读取该参数的业务将拿不到值。`,
      '删除系统参数',
      { type: 'warning' }
    ).then(
      () => true,
      () => false
    )
    if (!confirmed) return

    deletingIds.add(row.id)
    try {
      await deleteParam(row.id)
      await refreshRemove()
    } catch {
      // 请求层已提示错误。
    } finally {
      deletingIds.delete(row.id)
    }
  }
</script>
