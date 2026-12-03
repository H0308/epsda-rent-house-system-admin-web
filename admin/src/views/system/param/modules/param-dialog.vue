<template>
  <ElDialog
    v-model="visible"
    :title="row ? '编辑系统参数' : '新增系统参数'"
    width="min(560px, 92vw)"
    :close-on-click-modal="false"
    :close-on-press-escape="!saving"
    :show-close="!saving"
    @open="prepare"
  >
    <ElForm ref="formRef" :model="form" :rules="rules" :disabled="saving" label-width="90px">
      <ElFormItem label="参数键" prop="paramKey">
        <ElInput
          v-model.trim="form.paramKey"
          :maxlength="paramLimits.keyLength"
          :disabled="!!row"
          placeholder="如 sys.site_name"
        />
      </ElFormItem>
      <ElFormItem label="参数名称" prop="paramName">
        <ElInput v-model.trim="form.paramName" :maxlength="paramLimits.nameLength" />
      </ElFormItem>
      <ElFormItem label="值类型" prop="valueType">
        <ElSelect v-model="form.valueType" :disabled="!!row" @change="onValueTypeChange">
          <ElOption
            v-for="(label, value) in paramValueTypeLabels"
            :key="value"
            :label="label"
            :value="value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="参数值" prop="paramValue">
        <ElSwitch
          v-if="form.valueType === 'BOOLEAN'"
          v-model="form.paramValue"
          :active-value="paramBooleanValues.TRUE"
          :inactive-value="paramBooleanValues.FALSE"
          :active-text="paramBooleanValues.TRUE"
          :inactive-text="paramBooleanValues.FALSE"
        />
        <ElInput
          v-else
          v-model="form.paramValue"
          :type="form.valueType === 'NUMBER' ? 'text' : 'textarea'"
          :autosize="{ minRows: 3, maxRows: 10 }"
          :maxlength="paramLimits.valueLength"
          show-word-limit
          :placeholder="valuePlaceholders[form.valueType]"
          :class="{ 'font-mono': form.valueType === 'JSON' }"
        />
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput v-model.trim="form.remark" type="textarea" :maxlength="paramLimits.remarkLength" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="saving" @click="visible = false">取消</ElButton>
      <ElButton type="primary" :loading="saving" @click="save">保存</ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { createParam, updateParam } from '@/api/param'
  import {
    paramBooleanValues,
    paramLimits,
    paramValueTypeLabels,
    type ParamValueType
  } from '@/enums/paramEnum'
  import type { FormInstance, FormRules } from 'element-plus'

  defineOptions({ name: 'ParamDialog' })

  type ParamForm = Required<Api.Param.ParamCreateRequest>

  const props = defineProps<{ row?: Api.Param.ParamVO }>()
  const visible = defineModel<boolean>({ required: true })
  const emit = defineEmits<{ success: [created: boolean] }>()
  const formRef = ref<FormInstance>()
  const saving = ref(false)
  const form = reactive<ParamForm>({
    paramKey: '',
    paramName: '',
    paramValue: '',
    valueType: 'STRING',
    remark: ''
  })

  const valuePlaceholders: Record<ParamValueType, string> = {
    STRING: '请输入参数值',
    NUMBER: '如 30 或 0.5',
    BOOLEAN: '',
    JSON: '如 {"count":5} 或 [1,2,3]'
  }

  function validateValue(_rule: unknown, value: string, callback: (error?: Error) => void) {
    const text = value.trim()
    switch (form.valueType) {
      case 'NUMBER':
        callback(
          paramLimits.numberPattern.test(text) ? undefined : new Error('请输入合法的数字')
        )
        return
      case 'BOOLEAN':
        callback(
          text === paramBooleanValues.TRUE || text === paramBooleanValues.FALSE
            ? undefined
            : new Error('布尔值只能为 true 或 false')
        )
        return
      case 'JSON':
        try {
          const parsed: unknown = JSON.parse(text)
          callback(
            parsed !== null && typeof parsed === 'object'
              ? undefined
              : new Error('请输入 JSON 对象或数组')
          )
        } catch {
          callback(new Error('请输入合法的 JSON'))
        }
        return
      default:
        callback()
    }
  }

  const rules = computed<FormRules<ParamForm>>(() => ({
    paramKey: props.row
      ? []
      : [
          { required: true, message: '请输入参数键' },
          {
            pattern: paramLimits.keyPattern,
            message: '请输入 2–64 位小写字母、数字、下划线或点号，以字母开头'
          }
        ],
    paramName: [
      { required: true, whitespace: true, message: '请输入参数名称' },
      { max: paramLimits.nameLength, message: '参数名称不能超过 64 位' }
    ],
    valueType: [{ required: true, message: '请选择值类型' }],
    paramValue: [
      { max: paramLimits.valueLength, message: '参数值不能超过 1024 位' },
      { validator: validateValue }
    ],
    remark: [{ max: paramLimits.remarkLength, message: '备注不能超过 255 位' }]
  }))

  function prepare() {
    const row = props.row
    form.paramKey = row?.paramKey ?? ''
    form.paramName = row?.paramName ?? ''
    form.valueType = row?.valueType ?? 'STRING'
    form.paramValue = row?.paramValue ?? ''
    form.remark = row?.remark ?? ''
    formRef.value?.clearValidate()
  }

  function onValueTypeChange(type: ParamValueType) {
    form.paramValue = type === 'BOOLEAN' ? paramBooleanValues.FALSE : ''
    formRef.value?.clearValidate('paramValue')
  }

  async function save() {
    if (!formRef.value || saving.value) return

    saving.value = true
    try {
      if (!(await formRef.value.validate().catch(() => false))) return

      const { paramKey, valueType, ...data } = form
      const row = props.row
      if (row) {
        await updateParam(row.id, data)
      } else {
        await createParam({ paramKey, valueType, ...data })
      }

      visible.value = false
      emit('success', !row)
    } catch {
      // 请求层已提示错误，保留表单。
    } finally {
      saving.value = false
    }
  }
</script>
