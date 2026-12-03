<template>
  <div class="mt-2 flex flex-col gap-1">
    <ElButton class="!m-0" :disabled="sessionActionPending" @click="openPasswordDialog">
      修改密码
    </ElButton>
    <ElButton
      class="!m-0"
      :disabled="sessionActionPending"
      :loading="uploading"
      @click="openAvatarPicker"
    >
      更换头像
    </ElButton>
    <input
      ref="fileInput"
      type="file"
      hidden
      :disabled="sessionActionPending"
      :accept="avatarExtensions.join(',')"
      @change="onFile"
    />
    <ElButton
      class="!m-0"
      :disabled="sessionActionPending"
      :loading="loggingOut"
      @click="handleLogout"
    >
      退出登录
    </ElButton>
  </div>

  <ElDialog
    v-model="passwordVisible"
    title="修改密码"
    width="min(420px, 92vw)"
    append-to-body
    :close-on-click-modal="false"
    :close-on-press-escape="!saving"
    :show-close="!saving"
    @closed="resetPasswordForm"
  >
    <ElForm ref="formRef" :model="form" :rules="rules" label-width="90px" :disabled="saving">
      <ElFormItem label="原密码" prop="oldPassword">
        <ElInput
          v-model="form.oldPassword"
          type="password"
          autocomplete="current-password"
          :maxlength="authLimits.passwordMax"
          show-password
        />
      </ElFormItem>
      <ElFormItem label="新密码" prop="newPassword">
        <ElInput
          v-model="form.newPassword"
          type="password"
          autocomplete="new-password"
          :maxlength="authLimits.passwordMax"
          show-password
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="saving" @click="passwordVisible = false">取消</ElButton>
      <ElButton type="primary" :loading="saving" @click="savePassword">保存</ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { changeAdminPassword, logoutAdmin, uploadAdminAvatar } from '@/api/auth'
  import { authLimits } from '@/enums/authEnum'
  import { useUserStore } from '@/store/modules/user'
  import { passwordLengthRule } from '@/utils/auth/formRules'
  import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'

  defineOptions({ name: 'AdminSessionActions' })

  const emit = defineEmits<{ 'close-menu': [] }>()
  const userStore = useUserStore()
  const fileInput = ref<HTMLInputElement>()
  const formRef = ref<FormInstance>()
  const form = reactive<Api.Auth.ChangePasswordRequest>({ oldPassword: '', newPassword: '' })
  const passwordVisible = ref(false)
  const saving = ref(false)
  const uploading = ref(false)
  const loggingOut = ref(false)
  const sessionActionPending = computed(() => saving.value || uploading.value || loggingOut.value)

  const avatarExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp']
  const avatarMimeTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/bmp', 'image/webp']

  const rules: FormRules<Api.Auth.ChangePasswordRequest> = {
    oldPassword: [{ required: true, message: '请输入原密码' }, passwordLengthRule],
    newPassword: [{ required: true, message: '请输入新密码' }, passwordLengthRule]
  }

  function openPasswordDialog() {
    if (sessionActionPending.value || passwordVisible.value) return
    emit('close-menu')
    passwordVisible.value = true
  }

  function resetPasswordForm() {
    form.oldPassword = ''
    form.newPassword = ''
    formRef.value?.clearValidate()
  }

  async function savePassword() {
    const formInstance = formRef.value
    if (!formInstance || sessionActionPending.value) return

    saving.value = true
    try {
      if (!(await formInstance.validate().catch(() => false))) return
      await changeAdminPassword({ ...form })
      passwordVisible.value = false
    } catch {
      // 请求层已提示错误，保留弹窗以便重试。
    } finally {
      saving.value = false
    }
  }

  function openAvatarPicker() {
    if (sessionActionPending.value || passwordVisible.value) return
    fileInput.value?.click()
  }

  async function onFile(event: Event) {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file || sessionActionPending.value || passwordVisible.value) return

    if (
      !avatarExtensions.some((ext) => file.name.toLowerCase().endsWith(ext)) ||
      !avatarMimeTypes.includes(file.type)
    ) {
      ElMessage.warning('请选择 JPG、PNG、GIF、BMP 或 WebP 图片')
      return
    }
    if (!file.size || file.size > authLimits.avatarBytes) {
      ElMessage.warning('头像文件需大于 0 字节且不超过 5 MB')
      return
    }

    const token = userStore.accessToken
    uploading.value = true
    try {
      const avatar = await uploadAdminAvatar(file)
      if (userStore.accessToken === token) userStore.info.avatar = avatar
      emit('close-menu')
    } catch {
      // 请求层已提示上传错误。
    } finally {
      uploading.value = false
    }
  }

  async function handleLogout() {
    if (sessionActionPending.value || passwordVisible.value) return
    loggingOut.value = true
    emit('close-menu')

    try {
      const confirmed = await ElMessageBox.confirm('确定退出当前账号吗？', '退出登录', {
        type: 'warning'
      }).then(() => true, () => false)
      if (!confirmed) return

      const token = userStore.accessToken
      try {
        await logoutAdmin()
      } finally {
        if (userStore.accessToken === token) userStore.logOut()
      }
    } catch {
      // 退出接口失败时，本地会话已清理。
    } finally {
      loggingOut.value = false
    }
  }
</script>
