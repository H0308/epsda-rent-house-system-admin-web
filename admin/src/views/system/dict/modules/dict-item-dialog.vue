<template>
  <ElDialog
    v-model="visible"
    :title="row ? '编辑字典项' : '新增字典项'"
    width="min(520px, 92vw)"
    append-to-body
    :close-on-click-modal="false"
    :close-on-press-escape="!saving"
    :show-close="!saving"
    @open="prepare"
  >
    <ElForm ref="formRef" :model="form" :rules="rules" :disabled="saving" label-width="90px">
      <ElFormItem label="标签" prop="itemLabel">
        <ElInput v-model.trim="form.itemLabel" :maxlength="dictLimits.fieldLength" />
      </ElFormItem>
      <ElFormItem label="值" prop="itemValue">
        <ElInput v-model.trim="form.itemValue" :maxlength="dictLimits.fieldLength" />
      </ElFormItem>
      <ElFormItem label="标签样式" prop="tagType">
        <ElSelect v-model="form.tagType" placeholder="默认样式" clearable :value-on-clear="null">
          <ElOption
            v-for="option in tagOptions"
            :key="option.value"
            :label="option.label"
            :value="option.value"
          >
            <ElTag :type="option.type">{{ option.label }}</ElTag>
          </ElOption>
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="默认项" prop="defaultItem">
        <ElSwitch v-model="form.defaultItem" />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSwitch
          v-model="form.status"
          :active-value="enabled"
          :inactive-value="disabled"
          :active-text="dictStatusLabels.ENABLED"
          :inactive-text="dictStatusLabels.DISABLED"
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
  import { createDictItem, updateDictItem } from '@/api/dict'
  import {
    dictLimits,
    dictStatusLabels,
    dictTagLabels,
    DictStatusCode,
    toDictStatus,
    toDictTagElType,
    toDictTagType,
    type DictTagType
  } from '@/enums/dictEnum'
  import type { FormInstance, FormRules } from 'element-plus'

  defineOptions({ name: 'DictItemDialog' })

  const props = defineProps<{ dictTypeId: string; row?: Api.Dict.DictItemVO }>()
  const visible = defineModel<boolean>({ required: true })
  const emit = defineEmits<{ success: [created: boolean] }>()
  const formRef = ref<FormInstance>()
  const saving = ref(false)
  const enabled = toDictStatus(DictStatusCode.ENABLED)
  const disabled = toDictStatus(DictStatusCode.DISABLED)
  const tagOptions = (Object.keys(dictTagLabels) as DictTagType[]).map((value) => ({
    value,
    label: dictTagLabels[value],
    type: toDictTagElType(value) || undefined
  }))
  const form = reactive<Api.Dict.DictItemUpdateRequest>({
    itemLabel: '',
    itemValue: '',
    tagType: null,
    defaultItem: false,
    sort: 0,
    status: enabled,
    remark: ''
  })
  const rules: FormRules<Api.Dict.DictItemUpdateRequest> = {
    itemLabel: [
      { required: true, whitespace: true, message: '请输入字典项标签' },
      { max: dictLimits.fieldLength, message: '字典项标签不能超过 64 位' }
    ],
    itemValue: [
      { required: true, whitespace: true, message: '请输入字典项值' },
      { max: dictLimits.fieldLength, message: '字典项值不能超过 64 位' }
    ],
    tagType: [
      { type: 'enum', enum: [...Object.keys(dictTagLabels), null], message: '请选择有效的标签样式' }
    ],
    status: [{ required: true, enum: Object.keys(dictStatusLabels), type: 'enum' }],
    sort: [{ type: 'integer', min: dictLimits.minSort, max: dictLimits.maxSort }],
    remark: [{ max: dictLimits.remarkLength, message: '备注不能超过 255 位' }]
  }

  function prepare() {
    const row = props.row
    form.itemLabel = row?.itemLabel ?? ''
    form.itemValue = row?.itemValue ?? ''
    form.tagType = row ? toDictTagType(row.tagType) : null
    form.defaultItem = row?.defaultItem ?? false
    form.sort = row?.sort ?? 0
    form.status = row ? toDictStatus(row.status) : enabled
    form.remark = row?.remark ?? ''
    formRef.value?.clearValidate()
  }

  async function save() {
    if (!formRef.value || saving.value) return

    saving.value = true
    try {
      if (!(await formRef.value.validate().catch(() => false))) return

      const data = { ...form, tagType: form.tagType ?? null }
      const row = props.row
      if (row) {
        await updateDictItem(row.id, data)
      } else {
        await createDictItem({ dictTypeId: props.dictTypeId, ...data })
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
