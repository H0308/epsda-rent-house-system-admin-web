<template>
  <div class="art-full-height">
    <OperLogSearch
      v-if="canList"
      v-show="showSearchBar"
      v-model="searchForm"
      :type-options="typeOptions"
      :status-options="statusOptions"
      @search="search"
      @reset="search"
    />
    <ElCard class="art-table-card" :class="{ 'mt-3': canList && showSearchBar }">
      <ArtTableHeader
        v-model:columns="columnChecks"
        v-model:show-search-bar="showSearchBar"
        :layout="canList ? undefined : ''"
        :loading="loading"
        @refresh="refreshTable"
      >
        <template #left>
          <ElSpace wrap>
            <ElButton
              v-auth="permissions.delete"
              type="danger"
              plain
              :loading="deletingBatch"
              :disabled="!canBatchDelete"
              @click="deleteSelected"
            >
              批量删除
            </ElButton>
            <ElButton
              v-auth="permissions.clean"
              :disabled="deletingBatch || deletingIds.size > 0"
              @click="openCleanDialog"
            >
              清理历史日志
            </ElButton>
          </ElSpace>
        </template>
      </ArtTableHeader>
      <ArtTable
        v-if="canList"
        ref="tableRef"
        :loading="loading"
        :data="data"
        :columns="columns"
        :pagination="pagination"
        row-key="id"
        @selection-change="onSelectionChange"
        @pagination:size-change="handleSizeChange"
        @pagination:current-change="handleCurrentChange"
      />
      <ElEmpty v-else description="暂无查询操作日志的权限" />
    </ElCard>

    <OperLogDetailDrawer
      v-if="canList"
      v-model="detailVisible"
      :log-id="logId"
      :type-options="typeOptions"
      :status-options="statusOptions"
    />
    <OperLogCleanDialog
      v-if="hasAuth(permissions.clean)"
      v-model="cleanVisible"
      @success="onCleaned"
    />
  </div>
</template>

<script setup lang="ts">
  import { batchDeleteOperLogs, deleteOperLog, fetchOperLogPage } from '@/api/oper-log'
  import ArtButtonMore, {
    type ButtonMoreItem
  } from '@/components/core/forms/art-button-more/index.vue'
  import ArtTable from '@/components/core/tables/art-table/index.vue'
  import { operLogPermissions as permissions } from '@/constants/operLogPermissions'
  import {
    getOperLogOperatorLabel,
    operLogDictCodes,
    operLogLimits,
    operLogStatusFallback
  } from '@/enums/operLogEnum'
  import { useDict } from '@/hooks/business/useDict'
  import { useAuth } from '@/hooks/core/useAuth'
  import { useTable } from '@/hooks/core/useTable'
  import { formatLocalDateTime } from '@/utils/date'
  import { ElMessage, ElMessageBox, ElTag } from 'element-plus'
  import OperLogCleanDialog from './modules/oper-log-clean-dialog.vue'
  import OperLogDetailDrawer from './modules/oper-log-detail-drawer.vue'
  import OperLogSearch, { type OperLogSearchForm } from './modules/oper-log-search.vue'

  defineOptions({ name: 'SystemOperLog' })

  type OperLog = Api.OperLog.OperLogPageVO
  type DeleteAction = 'single' | 'batch'

  const { hasAuth } = useAuth()
  const canList = computed(() => hasAuth(permissions.list))
  const canDelete = computed(() => hasAuth(permissions.delete))
  const { options } = useDict(() => (canList.value ? Object.values(operLogDictCodes) : []))
  const typeOptions = computed(() => options.value[operLogDictCodes.type] ?? [])
  const statusOptions = computed(() => options.value[operLogDictCodes.status] ?? [])
  const tableRef = useTemplateRef<InstanceType<typeof ArtTable>>('tableRef')
  const showSearchBar = ref(true)
  const searchForm = ref<OperLogSearchForm>({})
  const selectedIds = ref<string[]>([])
  const deletingBatch = ref(false)
  const deletingIds = reactive(new Set<string>())
  const logId = ref<string>()
  const detailVisible = ref(false)
  const cleanVisible = ref(false)

  const {
    columns,
    columnChecks,
    data,
    loading,
    pagination,
    replaceSearchParams,
    getData,
    getDataDebounced,
    handleSizeChange,
    handleCurrentChange,
    refreshData,
    refreshRemove
  } = useTable({
    core: {
      apiFn: fetchOperLogPage,
      apiParams: { pageNum: 1, pageSize: 20 },
      immediate: hasAuth(permissions.list),
      columnsFactory: () => [
        ...(canDelete.value ? [{ type: 'selection' as const, width: 48 }] : []),
        {
          prop: 'operateTime',
          label: '操作时间',
          minWidth: 175,
          formatter: (row) => formatLocalDateTime(row.operateTime)
        },
        { prop: 'module', label: '业务模块', minWidth: 130, showOverflowTooltip: true },
        { prop: 'title', label: '操作描述', minWidth: 160, showOverflowTooltip: true },
        {
          prop: 'operType',
          label: '操作类型',
          width: 100,
          formatter: (row) => {
            const option = typeOptions.value.find(({ value }) => value === row.operType)
            return h(ElTag, { type: option?.tagType || undefined }, () =>
              option?.label || row.operType || '—'
            )
          }
        },
        {
          prop: 'operatorName',
          label: '操作人',
          minWidth: 245,
          showOverflowTooltip: true,
          formatter: (row) => {
            const identity = [
              ...new Set([row.operatorName, row.operatorAccount].filter(Boolean))
            ].join(' / ')
            return h('div', { class: 'flex items-center gap-2' }, [
              h(ElTag, { type: 'info', size: 'small' }, () =>
                getOperLogOperatorLabel(row.operatorType)
              ),
              h('span', { class: 'truncate', title: identity }, identity || '—')
            ])
          }
        },
        {
          prop: 'requestUri',
          label: '请求方法与路径',
          minWidth: 230,
          showOverflowTooltip: true,
          formatter: (row) => [row.requestMethod, row.requestUri].filter(Boolean).join(' ') || '—'
        },
        { prop: 'clientIp', label: '客户端 IP', minWidth: 140, showOverflowTooltip: true },
        { prop: 'costMs', label: '耗时（ms）', width: 110, align: 'right' },
        {
          prop: 'status',
          label: '操作结果',
          width: 100,
          formatter: (row) => {
            const option =
              statusOptions.value.find(({ value }) => value === String(row.status)) ??
              operLogStatusFallback[row.status]
            return h(ElTag, { type: option.tagType || undefined }, () => option.label)
          }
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

  const canBatchDelete = computed(
    () =>
      canDelete.value &&
      !loading.value &&
      !deletingBatch.value &&
      deletingIds.size === 0 &&
      !cleanVisible.value &&
      selectedIds.value.length > 0 &&
      selectedIds.value.length <= operLogLimits.batchDeleteMax
  )

  function search() {
    if (!canList.value) return
    const {
      module,
      operType,
      status,
      operatorType,
      operatorKeyword,
      serviceName,
      traceId,
      operateTimeRange
    } = searchForm.value
    const [startTime, endTime] = operateTimeRange ?? []
    clearSelection()
    replaceSearchParams({
      module: module?.trim() || undefined,
      operType: operType || undefined,
      status: status ?? undefined,
      operatorType: operatorType || undefined,
      operatorKeyword: operatorKeyword?.trim() || undefined,
      serviceName: serviceName?.trim() || undefined,
      traceId: traceId?.trim() || undefined,
      startTime,
      endTime
    })
    getDataDebounced()
  }

  function refreshTable() {
    if (!canList.value) return
    clearSelection()
    void refreshData()
  }

  function onSelectionChange(rows: OperLog[]) {
    selectedIds.value = canDelete.value ? rows.map(({ id }) => id) : []
  }

  function clearSelection() {
    tableRef.value?.elTableRef?.clearSelection()
    selectedIds.value = []
  }

  function getActions(row: OperLog): ButtonMoreItem[] {
    return [
      { key: 'detail', label: '详情', auth: permissions.list, icon: 'ri:file-list-3-line' },
      {
        key: 'delete',
        label: '删除',
        auth: permissions.delete,
        icon: 'ri:delete-bin-line',
        disabled:
          loading.value || deletingBatch.value || deletingIds.has(row.id) || cleanVisible.value
      }
    ]
  }

  function handleAction(item: ButtonMoreItem, row: OperLog) {
    if (item.key === 'detail' && canList.value) {
      logId.value = row.id
      detailVisible.value = true
    } else if (item.key === 'delete' && !item.disabled) {
      void confirmDelete('single', [row.id])
    }
  }

  function deleteSelected() {
    if (canBatchDelete.value) void confirmDelete('batch', [...selectedIds.value])
  }

  function openCleanDialog() {
    if (deletingBatch.value || deletingIds.size > 0) return
    cleanVisible.value = true
  }

  async function confirmDelete(action: DeleteAction, ids: string[]) {
    if (!canDelete.value || deletingBatch.value || cleanVisible.value || loading.value) return
    const isBatch = action === 'batch'
    const id = ids[0]
    if (isBatch ? deletingIds.size > 0 : deletingIds.has(id)) return

    const title = isBatch ? '批量删除操作日志' : '删除操作日志'
    const target = isBatch ? `选中的 ${ids.length} 条操作日志` : '这条操作日志'
    if (isBatch) deletingBatch.value = true
    else deletingIds.add(id)

    try {
      await ElMessageBox.confirm(`确定删除${target}吗？删除后将从列表中隐藏。`, title, {
        type: 'warning',
        confirmButtonText: '确认删除',
        cancelButtonText: '取消'
      })
      if (!canDelete.value) return
      if (isBatch) {
        const count = await batchDeleteOperLogs({ ids })
        ElMessage.success(`已删除 ${count} 条操作日志`)
      } else {
        await deleteOperLog(id)
      }
      clearSelection()
      if (canList.value) await refreshRemove()
    } catch {
      // 用户取消或请求层已提示错误。
    } finally {
      if (isBatch) deletingBatch.value = false
      else deletingIds.delete(id)
    }
  }

  function onCleaned() {
    if (!canList.value) return
    clearSelection()
    getDataDebounced.cancel()
    void getData()
  }
</script>
