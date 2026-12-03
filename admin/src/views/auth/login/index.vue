<template>
  <div class="flex w-full h-screen">
    <LoginLeftView />

    <div class="relative flex-1">
      <AuthTopBar />

      <div class="auth-right-wrap">
        <div class="form">
          <h3 class="title">{{ $t('login.title') }}</h3>
          <p class="sub-title">使用管理员邮箱登录</p>
          <ElRadioGroup
            v-model="method"
            class="mt-6"
            :disabled="loading || sending"
            @change="clearSecrets"
          >
            <ElRadioButton :value="LoginMethod.PASSWORD">邮箱密码</ElRadioButton>
            <ElRadioButton :value="LoginMethod.EMAIL_CODE">邮箱验证码</ElRadioButton>
          </ElRadioGroup>

          <ElForm
            ref="formRef"
            class="mt-4"
            label-position="top"
            :model="form"
            :rules="rules"
            :disabled="loading || sending"
            @submit.prevent="handleSubmit"
          >
            <ElFormItem label="邮箱" prop="email">
              <ElInput
                v-model.trim="form.email"
                class="custom-height"
                autocomplete="username"
                inputmode="email"
                :maxlength="authLimits.email"
              />
            </ElFormItem>
            <ElFormItem v-if="method === LoginMethod.PASSWORD" label="密码" prop="password">
              <ElInput
                v-model="form.password"
                class="custom-height"
                type="password"
                autocomplete="current-password"
                :maxlength="authLimits.passwordMax"
                show-password
              />
            </ElFormItem>
            <ElFormItem v-else label="验证码" prop="verifyCode">
              <ElInput
                v-model.trim="form.verifyCode"
                class="custom-height"
                inputmode="numeric"
                autocomplete="one-time-code"
                :maxlength="authLimits.verifyCode"
              >
                <template #append>
                  <ElButton
                    :loading="sending"
                    :disabled="remainingSeconds > 0"
                    @click="handleSendCode"
                  >
                    {{ remainingSeconds > 0 ? `${remainingSeconds} 秒后重发` : '发送验证码' }}
                  </ElButton>
                </template>
              </ElInput>
            </ElFormItem>

            <ElButton
              class="mt-3 w-full custom-height"
              type="primary"
              native-type="submit"
              :loading="loading"
              v-ripple
            >
              {{ $t('login.btnText') }}
            </ElButton>
          </ElForm>
        </div>
      </div>
    </div>

    <SliderCaptchaDialog
      v-model="captchaVisible"
      :scene="captchaScene"
      @success="handleCaptchaSuccess"
      @cancel="handleCaptchaCancel"
    />
  </div>
</template>

<script setup lang="ts">
  import { fetchCaptchaPolicy, fetchLogin, sendEmailCode } from '@/api/auth'
  import SliderCaptchaDialog from '@/components/business/auth/SliderCaptchaDialog.vue'
  import {
    AuthBizCode,
    authLimits,
    CaptchaScene,
    LoginMethod,
    VerifyCodeScene
  } from '@/enums/authEnum'
  import { RoutesAlias } from '@/router/routesAlias'
  import { useUserStore } from '@/store/modules/user'
  import { emailRules, passwordLengthRule } from '@/utils/auth/formRules'
  import { isHttpError } from '@/utils/http/error'
  import { ElMessage, type FormInstance, type FormRules } from 'element-plus'

  defineOptions({ name: 'Login' })

  const userStore = useUserStore()
  const router = useRouter()
  const route = useRoute()
  const formRef = ref<FormInstance>()
  const method = ref<LoginMethod>(LoginMethod.PASSWORD)
  const form = reactive({ email: '', password: '', verifyCode: '' })
  const loading = ref(false)
  const sending = ref(false)
  const remainingSeconds = ref(0)
  const captchaVisible = ref(false)
  const captchaScene = ref<CaptchaScene>(CaptchaScene.ADMIN_LOGIN)
  let pendingAction: 'login' | 'sendCode' | null = null
  let timer: ReturnType<typeof setInterval> | undefined
  let disposed = false

  const rules: FormRules<typeof form> = {
    email: emailRules,
    password: [{ required: true, message: '请输入密码', trigger: 'blur' }, passwordLengthRule],
    verifyCode: [
      {
        required: true,
        pattern: new RegExp(`^\\d{${authLimits.verifyCode}}$`),
        message: `请输入 ${authLimits.verifyCode} 位数字验证码`,
        trigger: 'blur'
      }
    ]
  }

  function clearSecrets() {
    form.password = ''
    form.verifyCode = ''
    formRef.value?.clearValidate(['password', 'verifyCode'])
  }

  function startCooldown() {
    const deadline = Date.now() + authLimits.codeCooldownSeconds * 1000
    remainingSeconds.value = authLimits.codeCooldownSeconds
    timer = setInterval(() => {
      remainingSeconds.value = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      if (!remainingSeconds.value) clearInterval(timer)
    }, 1000)
  }

  function openCaptchaDialog(action: 'login' | 'sendCode', scene: CaptchaScene) {
    pendingAction = action
    captchaScene.value = scene
    captchaVisible.value = true
  }

  function handleCaptchaCancel() {
    pendingAction = null
  }

  async function handleCaptchaSuccess(captchaToken: string) {
    const action = pendingAction
    pendingAction = null
    if (disposed || !action) return

    if (action === 'sendCode') {
      await executeSendCode(captchaToken)
      return
    }
    await executeLogin(captchaToken)
  }

  async function executeSendCode(captchaToken?: string) {
    sending.value = true
    try {
      await sendEmailCode({
        email: form.email,
        accountType: 'ADMIN',
        scene: VerifyCodeScene.LOGIN,
        captchaToken
      })
      if (!disposed) startCooldown()
    } catch (error) {
      if (!disposed && isHttpError(error) && error.bizCode === AuthBizCode.CAPTCHA_REQUIRED) {
        openCaptchaDialog('sendCode', CaptchaScene.SEND_EMAIL_CODE)
      }
    } finally {
      sending.value = false
    }
  }

  async function executeLogin(captchaToken?: string) {
    loading.value = true
    try {
      const { email, password, verifyCode } = form
      const { tokenValue } = await fetchLogin(
        method.value === LoginMethod.PASSWORD
          ? { email, loginMethod: LoginMethod.PASSWORD, password, captchaToken }
          : { email, loginMethod: LoginMethod.EMAIL_CODE, verifyCode, captchaToken }
      )
      if (!tokenValue) {
        ElMessage.error('登录响应缺少访问令牌')
        return
      }
      if (disposed) return

      userStore.startSession(tokenValue)
      const redirect = route.query.redirect
      const target =
        typeof redirect === 'string' &&
        /^\/[^/\\]/.test(redirect) &&
        router.resolve(redirect).path !== RoutesAlias.Login
          ? redirect
          : '/'
      await router.replace(target)
    } catch (error) {
      if (!disposed && isHttpError(error) && error.bizCode === AuthBizCode.CAPTCHA_REQUIRED) {
        openCaptchaDialog('login', CaptchaScene.ADMIN_LOGIN)
      }
    } finally {
      loading.value = false
    }
  }

  async function handleSendCode() {
    const formInstance = formRef.value
    if (!formInstance || loading.value || sending.value || remainingSeconds.value) return

    const valid = await formInstance.validateField('email').catch(() => false)
    if (!valid) return

    sending.value = true
    let needCaptcha = false
    try {
      const policy = await fetchCaptchaPolicy({
        scene: CaptchaScene.SEND_EMAIL_CODE,
        email: form.email
      })
      needCaptcha = policy.required
    } catch {
      return
    } finally {
      sending.value = false
    }

    if (disposed) return
    if (needCaptcha) {
      openCaptchaDialog('sendCode', CaptchaScene.SEND_EMAIL_CODE)
      return
    }
    await executeSendCode()
  }

  async function handleSubmit() {
    const formInstance = formRef.value
    if (!formInstance || loading.value || sending.value) return

    const valid = await formInstance.validate().catch(() => false)
    if (!valid) return

    if (method.value === LoginMethod.EMAIL_CODE) {
      await executeLogin()
      return
    }

    loading.value = true
    let needCaptcha = false
    try {
      const policy = await fetchCaptchaPolicy({
        scene: CaptchaScene.ADMIN_LOGIN,
        email: form.email
      })
      needCaptcha = policy.required
    } catch {
      return
    } finally {
      loading.value = false
    }

    if (disposed) return
    if (needCaptcha) {
      openCaptchaDialog('login', CaptchaScene.ADMIN_LOGIN)
      return
    }
    await executeLogin()
  }

  onUnmounted(() => {
    disposed = true
    clearInterval(timer)
  })
</script>

<style scoped>
  @import './style.css';
</style>
