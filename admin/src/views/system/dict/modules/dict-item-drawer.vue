<template>
  <ElDrawer
    v-model="visible"
    :title="`字典项 · ${dictType.dictName}（${dictType.dictCode}）`"
    direction="rtl"
    size="min(960px, 100vw)"
    destroy-on-close
    :close-on-click-modal="false"
    :close-on-press-escape="!pendingAction && !editorVisible"
    :show-close="!pendingAction && !editorVisible"
  >
    <div class="flex h-full min-h-0 flex-col">
      <DictTypeSearch
        v-show="showSearchBar"
        v-model="searchForm"
        keyword-placeholder="标签或值前缀"
        @search="search"
        @reset="search"
      />
      <ElCard class="art-table-card min-h-0">
        <ArtTableHeader
          v-model:columns="columnChecks"
          v-model:show-search-bar="showSearchBar"
          :loading="loading"
          layout="search,refresh,size,columns"
          @refresh="refreshData"
        >
          <template #left>
            <ElButton
              v-auth="permissions.create"
              type="primary"
              :disabled="pendingAction"
              @click="openEditor()"
            >
              新增字典项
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
    </div>

    <DictItemDialog
      v-model="editorVisible"
      :dict-type-id="dictType.id"
      :row="editorRow"
      @success="onItemSaved"
    />
  </ElDrawer>
</template>

<script setup lang="ts">
  import { deleteDictItem, fetchDictItemPage, updateDictItemStatus } from '@/api/dict'
  import ArtButtonMore, {
    type ButtonMoreItem
  } from '@/components/core/forms/art-button-more/index.vue'
  import { dictPermissions } from '@/constants/dictPermissions'
  import { dictStatusLabels, DictStatusCode, toDictStatus } from '@/enums/dictEnum'
  import { useAuth } from '@/hooks/core/useAuth'
  import { useTable } from '@/hooks/core/useTable'
  import { useDictStore } from '@/store/modules/dict'
  import { ElMessageBox, ElTag } from 'element-plus'
  import DictItemDialog from './dict-item-dialog.vue'
  import DictTypeSearch from './dict-type-search.vue'

  defineOptions({ name: 'DictItemDrawer' })

  type DictItem = Api.Dict.DictItemVO
  const props = defineProps<{ dictType: Api.Dict.DictTypeVO }>()
  const visible = defineModel<boolean>({ required: true })
  const permissions = dictPermissions.item
  const { hasAuth } = useAuth()
  const dictStore = useDictStore()
  const showSearchBar = ref(true)
  const searchForm = ref<Api.Dict.SearchParams>({})
  const editorVisible = ref(false)
  const editorRow = ref<DictItem>()
  const pendingItemIds = reactive(new Set<string>())
  const pendingAction = computed(() => pendingItemIds.size > 0)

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
    clearData,
    cancelRequest,
    refreshData,
    refreshCreate,
    refreshUpdate,
    refreshRemove
  } = useTable({
    core: {
      apiFn: fetchDictItemPage,
      apiParams: { dictTypeId: props.dictType.id, pageNum: 1, pageSize: 20 },
      immediate: false,
      columnsFactory: () => [
        {
          prop: 'itemLabel',
          label: '标签',
          minWidth: 145,
          showOverflowTooltip: true,
          formatter: (row) => h(ElTag, { type: row.tagType || undefined }, () => row.itemLabel)
        },
        { prop: 'itemValue', label: '值', minWidth: 125, showOverflowTooltip: true },
        {
          prop: 'defaultItem',
          label: '默认项',
          width: 85,
          formatter: (row) => (row.defaultItem ? '是' : '否')
        },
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
        { prop: 'sort', label: '排序', width: 75 },
        { prop: 'remark', label: '备注', minWidth: 140, showOverflowTooltip: true },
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

  watch(
    visible,
    (open) => {
      if (!open) {
        cancelRequest()
        return
      }

      clearData()
      searchForm.value = {}
      replaceSearchParams({ dictTypeId: props.dictType.id })
      if (hasAuth(permissions.list)) void refreshData()
    },
    { immediate: true }
  )

  function search() {
    if (!hasAuth(permissions.list)) return
    replaceSearchParams({
      dictTypeId: props.dictType.id,
      keyword: searchForm.value.keyword?.trim() || undefined,
      status: searchForm.value.status || undefined
    })
    getDataDebounced()
  }

  function openEditor(row?: DictItem) {
    editorRow.value = row
    editorVisible.value = true
  }

  function onItemSaved(created: boolean) {
    dictStore.invalidate(props.dictType.dictCode)
    void (created ? refreshCreate() : refreshUpdate())
  }

  function getActions(row: DictItem): ButtonMoreItem[] {
    const disabled = pendingItemIds.has(row.id)
    return [
      { key: 'edit', label: '编辑', auth: permissions.update, disabled, icon: 'ri:edit-line' },
      {
        key: 'status',
        label: row.status === DictStatusCode.ENABLED ? '禁用' : '启用',
        auth: permissions.status,
        disabled,
        icon: 'ri:toggle-line'
      },
      {
        key: 'delete',
        label: '删除',
        auth: permissions.delete,
        disabled,
        icon: 'ri:delete-bin-line'
      }
    ]
  }

  async function handleAction(item: ButtonMoreItem, row: DictItem) {
    if (item.disabled || pendingItemIds.has(row.id) || (item.auth && !hasAuth(item.auth))) return
    if (item.key === 'edit') {
      openEditor(row)
      return
    }

    pendingItemIds.add(row.id)
    try {
      if (item.key === 'status') {
        const code =
          row.status === DictStatusCode.ENABLED ? DictStatusCode.DISABLED : DictStatusCode.ENABLED
        await updateDictItemStatus(row.id, { status: toDictStatus(code) })
        dictStore.invalidate(props.dictType.dictCode)
        await refreshUpdate()
      } else if (item.key === 'delete') {
        const confirmed = await ElMessageBox.confirm(
          `确定删除字典项「${row.itemLabel}」吗？`,
          '删除字典项',
          { type: 'warning' }
        ).then(
          () => true,
          () => false
        )
        if (!confirmed) return

        await deleteDictItem(row.id)
        dictStore.invalidate(props.dictType.dictCode)
        await refreshRemove()
      }
    } catch {
      // 请求层已提示错误。
    } finally {
      pendingItemIds.delete(row.id)
    }
  }
</script>
