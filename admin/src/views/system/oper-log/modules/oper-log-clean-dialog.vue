<template>
  <ElDialog
    v-model="visible"
    title="清理历史日志"
    width="min(480px, 92vw)"
    :close-on-click-modal="false"
    :close-on-press-escape="!submitting"
    :show-close="!submitting"
    @open="reset"
  >
    <ElAlert
      class="mb-4"
      title="超过保留天数的操作日志将从查询结果中移除。清理范围为所有日志，与当前筛选条件无关。"
      type="warning"
      show-icon
      :closable="false"
    />
    <ElForm ref="formRef" :model="form" :rules="rules" :disabled="submitting" label-width="90px">
      <ElFormItem label="保留天数" prop="retentionDays">
        <ElInputNumber
          v-model="form.retentionDays"
          :min="operLogLimits.retentionDaysMin"
          :max="operLogLimits.retentionDaysMax"
          :step="1"
          :precision="0"
        />
        <span class="ml-2">天</span>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="submitting" @click="visible = false">取消</ElButton>
      <ElButton type="danger" :loading="submitting" @click="submit">清理历史日志</ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { cleanOperLogs } from '@/api/oper-log'
  import { operLogPermissions } from '@/constants/operLogPermissions'
  import { operLogLimits } from '@/enums/operLogEnum'
  import { useAuth } from '@/hooks/core/useAuth'
  import { ElAlert, ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'

  defineOptions({ name: 'OperLogCleanDialog' })

  interface CleanForm {
    retentionDays: number | undefined
  }

  const visible = defineModel<boolean>({ required: true })
  const emit = defineEmits<{ success: [] }>()
  const { hasAuth } = useAuth()
  const formRef = useTemplateRef<FormInstance>('formRef')
  const form = reactive<CleanForm>({ retentionDays: operLogLimits.retentionDaysDefault })
  const submitting = ref(false)
  const { retentionDaysMin, retentionDaysMax } = operLogLimits
  const rules: FormRules<CleanForm> = {
    retentionDays: [
      { required: true, message: '请输入保留天数' },
      {
        type: 'integer',
        min: retentionDaysMin,
        max: retentionDaysMax,
        message: `保留天数必须是 ${retentionDaysMin} 至 ${retentionDaysMax} 的整数`
      }
    ]
  }

  function reset() {
    form.retentionDays = operLogLimits.retentionDaysDefault
    formRef.value?.clearValidate()
  }

  async function submit() {
    if (!formRef.value || submitting.value || !hasAuth(operLogPermissions.clean)) return
    submitting.value = true

    try {
      if (!(await formRef.value.validate().catch(() => false))) return
      const { retentionDays } = form
      if (retentionDays === undefined) return

      await ElMessageBox.confirm(
        `确定清理操作时间早于 ${retentionDays} 天前的所有日志吗？`,
        '确认清理历史日志',
        { type: 'warning', confirmButtonText: '确认清理', cancelButtonText: '取消' }
      )
      if (!hasAuth(operLogPermissions.clean)) return
      const count = await cleanOperLogs({ retentionDays })
      ElMessage.success(`已清理 ${count} 条历史操作日志`)
      visible.value = false
      emit('success')
    } catch {
      // 用户取消或请求层已提示错误。
    } finally {
      submitting.value = false
    }
  }
</script>
