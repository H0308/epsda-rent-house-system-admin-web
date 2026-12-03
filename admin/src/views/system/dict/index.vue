<template>
  <div class="art-full-height">
    <DictTypeSearch v-show="showSearchBar" v-model="searchForm" @search="search" @reset="search" />
    <ElCard class="art-table-card" :class="{ 'mt-3': showSearchBar }">
      <ArtTableHeader
        v-model:columns="columnChecks"
        v-model:show-search-bar="showSearchBar"
        :loading="loading"
        @refresh="refreshTable"
      >
        <template #left>
          <ElSpace wrap>
            <ElButton v-auth="permissions.create" type="primary" @click="openEditor()">
              新增字典类型
            </ElButton>
            <ElButton
              v-auth="dictPermissions.cache.refresh"
              :loading="refreshingAll"
              :disabled="refreshingCode"
              @click="refreshAllCaches"
            >
              刷新全部缓存
            </ElButton>
          </ElSpace>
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

    <DictTypeDialog v-model="editorVisible" :row="editorRow" @success="onTypeSaved" />
    <DictItemDrawer
      v-if="itemType"
      :key="itemType.id"
      v-model="drawerVisible"
      :dict-type="itemType"
    />
  </div>
</template>

<script setup lang="ts">
  import {
    deleteDictType,
    fetchDictTypePage,
    refreshDictCache,
    refreshDictCodeCache,
    updateDictTypeStatus
  } from '@/api/dict'
  import ArtButtonMore, {
    type ButtonMoreItem
  } from '@/components/core/forms/art-button-more/index.vue'
  import { dictPermissions } from '@/constants/dictPermissions'
  import { dictStatusLabels, DictStatusCode, toDictStatus } from '@/enums/dictEnum'
  import { useAuth } from '@/hooks/core/useAuth'
  import { useTable } from '@/hooks/core/useTable'
  import { useDictStore } from '@/store/modules/dict'
  import { formatLocalDateTime } from '@/utils/date'
  import { ElMessageBox, ElTag } from 'element-plus'
  import DictItemDrawer from './modules/dict-item-drawer.vue'
  import DictTypeDialog from './modules/dict-type-dialog.vue'
  import DictTypeSearch from './modules/dict-type-search.vue'

  defineOptions({ name: 'SystemDict' })

  type DictType = Api.Dict.DictTypeVO
  const permissions = dictPermissions.type
  const { hasAuth } = useAuth()
  const dictStore = useDictStore()
  const showSearchBar = ref(true)
  const searchForm = ref<Api.Dict.SearchParams>({})
  const editorVisible = ref(false)
  const editorRow = ref<DictType>()
  const drawerVisible = ref(false)
  const itemType = ref<DictType>()
  const refreshingAll = ref(false)
  const refreshingCode = ref(false)
  const refreshingCache = computed(() => refreshingAll.value || refreshingCode.value)
  const pendingTypeIds = reactive(new Set<string>())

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
      apiFn: fetchDictTypePage,
      apiParams: { pageNum: 1, pageSize: 20 },
      immediate: hasAuth(permissions.list),
      columnsFactory: () => [
        { prop: 'dictCode', label: '字典编码', minWidth: 155, showOverflowTooltip: true },
        { prop: 'dictName', label: '字典名称', minWidth: 145, showOverflowTooltip: true },
        {
          prop: 'status',
          label: '状态',
          width: 90,
          formatter: (row) =>
            h(
              ElTag,
              { type: row.status === DictStatusCode.ENABLED ? 'success' : 'info' },
              () => dictStatusLabels[toDictStatus(row.status)]
            )
        },
        {
          prop: 'builtin',
          label: '来源',
          width: 90,
          formatter: (row) => (row.builtin ? '内置' : '自定义')
        },
        { prop: 'sort', label: '排序', width: 75 },
        { prop: 'remark', label: '备注', minWidth: 150, showOverflowTooltip: true },
        {
          prop: 'createTime',
          label: '创建时间',
          minWidth: 175,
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

  function search() {
    if (!hasAuth(permissions.list)) return
    replaceSearchParams({
      keyword: searchForm.value.keyword?.trim() || undefined,
      status: searchForm.value.status || undefined
    })
    getDataDebounced()
  }

  function refreshTable() {
    if (hasAuth(permissions.list)) void refreshData()
  }

  function openEditor(row?: DictType) {
    editorRow.value = row
    editorVisible.value = true
  }

  function onTypeSaved(dictCode: string, created: boolean) {
    dictStore.invalidate(dictCode)
    if (!hasAuth(permissions.list)) return
    void (created ? refreshCreate() : refreshUpdate())
  }

  function getActions(row: DictType): ButtonMoreItem[] {
    const busy = pendingTypeIds.has(row.id)
    return [
      {
        key: 'items',
        label: '配置字典项',
        auth: dictPermissions.item.list,
        icon: 'ri:list-settings-line'
      },
      {
        key: 'edit',
        label: '编辑',
        auth: permissions.update,
        disabled: busy,
        icon: 'ri:edit-line'
      },
      {
        key: 'status',
        label: row.status === DictStatusCode.ENABLED ? '禁用' : '启用',
        auth: permissions.status,
        disabled: busy || row.builtin,
        icon: 'ri:toggle-line'
      },
      {
        key: 'cache',
        label: '刷新字典缓存',
        auth: dictPermissions.cache.refresh,
        disabled: busy || refreshingCache.value,
        icon: 'ri:refresh-line'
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

  async function handleAction(item: ButtonMoreItem, row: DictType) {
    if (item.disabled || (item.auth && !hasAuth(item.auth))) return

    if (item.key === 'items') {
      itemType.value = row
      drawerVisible.value = true
      return
    }
    if (pendingTypeIds.has(row.id)) return
    if (item.key === 'edit') {
      openEditor(row)
      return
    }

    const refreshingRowCache = item.key === 'cache'
    if (refreshingRowCache && refreshingCache.value) return

    pendingTypeIds.add(row.id)
    if (refreshingRowCache) refreshingCode.value = true
    try {
      switch (item.key) {
        case 'status': {
          if (row.builtin) return
          const code =
            row.status === DictStatusCode.ENABLED ? DictStatusCode.DISABLED : DictStatusCode.ENABLED
          await updateDictTypeStatus(row.id, { status: toDictStatus(code) })
          dictStore.invalidate(row.dictCode)
          await refreshUpdate()
          break
        }
        case 'cache':
          await refreshDictCodeCache(row.dictCode)
          dictStore.invalidate(row.dictCode)
          break
        case 'delete': {
          if (row.builtin) return
          const confirmed = await ElMessageBox.confirm(
            `确定删除字典类型「${row.dictName}」吗？`,
            '删除字典类型',
            { type: 'warning' }
          ).then(
            () => true,
            () => false
          )
          if (!confirmed) return

          await deleteDictType(row.id)
          dictStore.invalidate(row.dictCode)
          await refreshRemove()
          break
        }
      }
    } catch {
      // 请求层已提示错误。
    } finally {
      pendingTypeIds.delete(row.id)
      if (refreshingRowCache) refreshingCode.value = false
    }
  }

  async function refreshAllCaches() {
    if (refreshingCache.value || !hasAuth(dictPermissions.cache.refresh)) return

    refreshingAll.value = true
    try {
      await refreshDictCache()
      dictStore.clear()
    } catch {
      // 请求层已提示错误。
    } finally {
      refreshingAll.value = false
    }
  }
</script>
