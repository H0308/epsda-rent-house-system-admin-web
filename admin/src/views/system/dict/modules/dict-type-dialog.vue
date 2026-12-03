<template>
  <ElDialog
    v-model="visible"
    :title="row ? '编辑字典类型' : '新增字典类型'"
    width="min(520px, 92vw)"
    :close-on-click-modal="false"
    :close-on-press-escape="!saving"
    :show-close="!saving"
    @open="prepare"
  >
    <ElForm ref="formRef" :model="form" :rules="rules" :disabled="saving" label-width="90px">
      <ElFormItem label="字典编码" prop="dictCode">
        <ElInput
          v-model.trim="form.dictCode"
          :maxlength="dictLimits.fieldLength"
          :disabled="!!row"
        />
      </ElFormItem>
      <ElFormItem label="字典名称" prop="dictName">
        <ElInput v-model.trim="form.dictName" :maxlength="dictLimits.fieldLength" />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSwitch
          v-model="form.status"
          :active-value="enabled"
          :inactive-value="disabled"
          :active-text="dictStatusLabels.ENABLED"
          :inactive-text="dictStatusLabels.DISABLED"
          :disabled="row?.builtin"
        />
      </ElFormItem>
      <ElFormItem label="排序" prop="sort">
        <ElInputNumber
          v-model="form.sort"
          :min="dictLimits.minSort"
          :max="dictLimits.maxSort"
          :precision="0"
        />
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput v-model.trim="form.remark" type="textarea" :maxlength="dictLimits.remarkLength" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="saving" @click="visible = false">取消</ElButton>
      <ElButton type="primary" :loading="saving" @click="save">保存</ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { createDictType, updateDictType } from '@/api/dict'
  import { dictLimits, dictStatusLabels, DictStatusCode, toDictStatus } from '@/enums/dictEnum'
  import type { FormInstance, FormRules } from 'element-plus'

  defineOptions({ name: 'DictTypeDialog' })

  const props = defineProps<{ row?: Api.Dict.DictTypeVO }>()
  const visible = defineModel<boolean>({ required: true })
  const emit = defineEmits<{ success: [dictCode: string, created: boolean] }>()
  const formRef = ref<FormInstance>()
  const saving = ref(false)
  const enabled = toDictStatus(DictStatusCode.ENABLED)
  const disabled = toDictStatus(DictStatusCode.DISABLED)
  const form = reactive<Api.Dict.DictTypeCreateRequest>({
    dictCode: '',
    dictName: '',
    status: enabled,
    sort: 0,
    remark: ''
  })

  const rules = computed<FormRules<Api.Dict.DictTypeCreateRequest>>(() => ({
    dictCode: props.row
      ? []
      : [
          { required: true, message: '请输入字典编码' },
          {
            pattern: dictLimits.codePattern,
            message: '请输入 2–64 位小写字母、数字或下划线，以字母开头'
          }
        ],
    dictName: [
      { required: true, whitespace: true, message: '请输入字典名称' },
      { max: dictLimits.fieldLength, message: '字典名称不能超过 64 位' }
    ],
    status: [{ required: true, enum: Object.keys(dictStatusLabels), type: 'enum' }],
    sort: [{ type: 'integer', min: dictLimits.minSort, max: dictLimits.maxSort }],
    remark: [{ max: dictLimits.remarkLength, message: '备注不能超过 255 位' }]
  }))

  function prepare() {
    const row = props.row
    form.dictCode = row?.dictCode ?? ''
    form.dictName = row?.dictName ?? ''
    form.status = row ? toDictStatus(row.status) : enabled
    form.sort = row?.sort ?? 0
    form.remark = row?.remark ?? ''
    formRef.value?.clearValidate()
  }

  async function save() {
    if (!formRef.value || saving.value) return

    saving.value = true
    try {
      if (!(await formRef.value.validate().catch(() => false))) return

      const { dictCode, ...data } = form
      const row = props.row
      if (row) {
        if (row.builtin) data.status = undefined
        await updateDictType(row.id, data)
      } else {
        await createDictType({ dictCode, ...data })
      }

      visible.value = false
      emit('success', row?.dictCode ?? dictCode, !row)
    } catch {
      // 请求层已提示错误，保留表单。
    } finally {
      saving.value = false
    }
  }
</script>
