<template>
  <ElDrawer
    v-model="visible"
    title="操作日志详情"
    direction="rtl"
    size="min(840px, 100vw)"
    destroy-on-close
  >
    <div v-loading="loading" class="min-h-40 space-y-5">
      <ElAlert v-if="loadError" :title="loadError" type="error" show-icon :closable="false" />
      <template v-if="detail">
        <ElDescriptions title="基础信息" :column="descriptionColumns" border>
          <ElDescriptionsItem label="操作日志 ID">{{ detail.id }}</ElDescriptionsItem>
          <ElDescriptionsItem label="事件 ID">{{ detail.eventId || '—' }}</ElDescriptionsItem>
          <ElDescriptionsItem label="操作时间">
            {{ formatLocalDateTime(detail.operateTime) || '—' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="入库时间">
            {{ formatLocalDateTime(detail.createTime) || '—' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="业务模块">{{ detail.module || '—' }}</ElDescriptionsItem>
          <ElDescriptionsItem label="操作类型">
            <ElTag :type="operType?.tagType || undefined">
              {{ operType?.label || detail.operType || '—' }}
            </ElTag>
          </ElDescriptionsItem>
          <ElDescriptionsItem label="操作描述" :span="descriptionColumns">
            {{ detail.title || '—' }}
          </ElDescriptionsItem>
        </ElDescriptions>

        <ElDescriptions title="操作人快照" :column="descriptionColumns" border>
          <ElDescriptionsItem label="账号体系">
            <ElTag type="info">{{ getOperLogOperatorLabel(detail.operatorType) }}</ElTag>
          </ElDescriptionsItem>
          <ElDescriptionsItem label="账号 ID">{{ detail.operatorId ?? '—' }}</ElDescriptionsItem>
          <ElDescriptionsItem label="昵称">{{ detail.operatorName || '—' }}</ElDescriptionsItem>
          <ElDescriptionsItem label="账号">{{ detail.operatorAccount || '—' }}</ElDescriptionsItem>
        </ElDescriptions>

        <ElDescriptions title="请求信息" :column="descriptionColumns" class="break-all" border>
          <ElDescriptionsItem label="链路 ID" :span="descriptionColumns">
            <div class="flex flex-wrap items-center gap-x-2">
              <span>{{ detail.traceId || '—' }}</span>
              <ElButton
                v-if="detail.traceId"
                size="small"
                link
                type="primary"
                @click="copyText(detail.traceId, '链路 ID')"
              >
                复制链路 ID
              </ElButton>
            </div>
          </ElDescriptionsItem>
          <ElDescriptionsItem label="来源服务">
            {{ detail.serviceName || '—' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="客户端 IP">{{ detail.clientIp || '—' }}</ElDescriptionsItem>
          <ElDescriptionsItem label="请求方法">
            {{ detail.requestMethod || '—' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="请求路径">{{ detail.requestUri || '—' }}</ElDescriptionsItem>
          <ElDescriptionsItem label="控制器方法" :span="descriptionColumns">
            {{ detail.methodName || '—' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="User-Agent" :span="descriptionColumns">
            {{ detail.userAgent || '—' }}
          </ElDescriptionsItem>
        </ElDescriptions>

        <ElDescriptions title="执行状态" :column="descriptionColumns" class="break-all" border>
          <ElDescriptionsItem label="操作结果">
            <ElTag v-if="status" :type="status.tagType || undefined">{{ status.label }}</ElTag>
          </ElDescriptionsItem>
          <ElDescriptionsItem label="耗时">
            {{ detail.costMs == null ? '—' : `${detail.costMs} ms` }}
          </ElDescriptionsItem>
          <template v-if="detail.status === OperLogStatusCode.FAILURE">
            <ElDescriptionsItem label="错误码" :span="descriptionColumns">
              <ElTag type="danger">{{ detail.errorCode || '—' }}</ElTag>
            </ElDescriptionsItem>
            <ElDescriptionsItem label="错误信息" :span="descriptionColumns">
              <span class="whitespace-pre-wrap text-[var(--el-color-danger)]">
                {{ detail.errorMessage || '—' }}
              </span>
            </ElDescriptionsItem>
          </template>
        </ElDescriptions>

        <section v-for="payload in payloads" :key="payload.label">
          <div class="mb-2 flex items-center justify-between gap-2">
            <h3 class="font-semibold text-g-800">{{ payload.label }}</h3>
            <ElButton
              v-if="payload.raw"
              size="small"
              link
              type="primary"
              @click="copyText(payload.raw, payload.label)"
            >
              复制{{ payload.label }}
            </ElButton>
          </div>
          <pre
            tabindex="0"
            :aria-label="payload.label"
            class="max-h-80 overflow-auto rounded-md bg-[var(--el-fill-color-light)] p-3
              text-sm whitespace-pre-wrap break-all text-[var(--el-text-color-primary)]"
          >{{ payload.formatted || '—' }}</pre>
        </section>
      </template>
    </div>
  </ElDrawer>
</template>

<script setup lang="ts">
  import { fetchOperLogDetail } from '@/api/oper-log'
  import {
    getOperLogOperatorLabel,
    OperLogStatusCode,
    operLogStatusFallback
  } from '@/enums/operLogEnum'
  import { formatLocalDateTime } from '@/utils/date'
  import { ElAlert, ElDescriptions, ElDescriptionsItem, ElMessage } from 'element-plus'

  defineOptions({ name: 'OperLogDetailDrawer' })

  const props = defineProps<{
    logId?: string
    typeOptions: readonly Api.Dict.DictOptionVO[]
    statusOptions: readonly Api.Dict.DictOptionVO[]
  }>()
  const visible = defineModel<boolean>({ required: true })
  const loading = ref(false)
  const loadError = ref('')
  const detail = shallowRef<Api.OperLog.OperLogDetailVO>()
  const { width } = useWindowSize()
  const descriptionColumns = computed(() => (width.value < 768 ? 1 : 2))

  const operType = computed(() =>
    props.typeOptions.find(({ value }) => value === detail.value?.operType)
  )
  const status = computed(() => {
    const code = detail.value?.status
    if (code === undefined) return undefined
    return (
      props.statusOptions.find(({ value }) => value === String(code)) ?? operLogStatusFallback[code]
    )
  })
  const payloads = computed(() =>
    [
      { label: '请求报文', raw: detail.value?.requestParams },
      { label: '响应报文', raw: detail.value?.responseResult }
    ].map((payload) => ({ ...payload, formatted: formatPayload(payload.raw) }))
  )

  watch(
    [visible, () => props.logId],
    async ([open, id], _, onCleanup) => {
      detail.value = undefined
      loadError.value = ''
      loading.value = false
      if (!open || !id) return

      const controller = new AbortController()
      onCleanup(() => controller.abort())
      loading.value = true
      try {
        const result = await fetchOperLogDetail(id, controller.signal)
        if (!controller.signal.aborted) detail.value = result
      } catch (error) {
        if (!controller.signal.aborted) {
          loadError.value = error instanceof Error ? error.message : '操作日志详情加载失败'
        }
      } finally {
        if (!controller.signal.aborted) loading.value = false
      }
    },
    { immediate: true }
  )

  function formatPayload(value?: string) {
    if (!value) return ''
    try {
      return JSON.stringify(JSON.parse(value), null, 2)
    } catch {
      return value
    }
  }

  async function copyText(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value)
      ElMessage.success(`已复制${label}`)
    } catch {
      ElMessage.warning('复制失败，请手动选中文本后复制')
    }
  }
</script>
