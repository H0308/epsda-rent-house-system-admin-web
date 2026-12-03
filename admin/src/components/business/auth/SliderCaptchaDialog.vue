<template>
  <ElDialog
    :model-value="modelValue"
    :title="title"
    width="388px"
    align-center
    append-to-body
    :close-on-click-modal="false"
    :close-on-press-escape="!verifying"
    :show-close="!verifying"
    class="slider-captcha-dialog"
    @update:model-value="handleDialogVisibleChange"
    @closed="resetAllState"
  >
    <div class="captcha-panel">
      <div
        ref="stageRef"
        class="captcha-stage bg-g-100 dark:bg-g-800 border border-full-d rounded-lg overflow-hidden"
        :style="{ aspectRatio: stageAspectRatio }"
      >
        <template v-if="challenge">
          <img
            :src="challenge.backgroundImage"
            alt="安全验证背景图"
            class="captcha-bg-img"
            draggable="false"
          />
          <img
            :src="challenge.templateImage"
            alt="安全验证滑块"
            class="captcha-slider-img"
            :style="{ transform: `translate3d(${offsetX}px, 0, 0)` }"
            draggable="false"
          />
        </template>

        <div v-if="loadingChallenge" class="captcha-overlay">
          <span class="text-xs text-g-600">正在加载安全验证...</span>
        </div>

        <div v-else-if="loadError" class="captcha-overlay">
          <span class="text-xs text-danger mb-2 text-center px-4">{{ loadError }}</span>
          <ElButton size="small" type="primary" plain @click="loadChallenge">重新加载</ElButton>
        </div>

        <button
          type="button"
          class="captcha-refresh-btn"
          title="换一张"
          :disabled="loadingChallenge || verifying"
          @click="loadChallenge"
        >
          <ArtSvgIcon icon="ri:refresh-line" class="text-base" />
        </button>
      </div>

      <div
        ref="trackRef"
        class="captcha-track mt-3 border rounded-lg select-none"
        :class="trackStatusClass"
      >
        <div class="captcha-track-fill" :style="{ width: `${handleDisplayOffset + 22}px` }" />
        <div class="captcha-track-text text-xs">
          {{ statusMessage }}
        </div>
        <div
          class="captcha-handle"
          :class="{ 'is-dragging': dragging }"
          :style="{ transform: `translate3d(${handleDisplayOffset}px, 0, 0)` }"
          @pointerdown="handlePointerDown"
          @pointermove="handlePointerMove"
          @pointerup="handlePointerUp"
          @pointercancel="handlePointerCancel"
        >
          <ArtSvgIcon :icon="handleIcon" class="text-base" />
        </div>
      </div>
    </div>
  </ElDialog>
</template>

<script setup lang="ts">
  import { fetchCaptchaChallenge, verifyCaptcha } from '@/api/auth'
  import { AuthBizCode, CaptchaScene, CaptchaTrackType } from '@/enums/authEnum'
  import { isHttpError } from '@/utils/http/error'

  defineOptions({ name: 'SliderCaptchaDialog' })

  interface Props {
    modelValue: boolean
    scene: CaptchaScene
    title?: string
  }

  const props = withDefaults(defineProps<Props>(), {
    title: '安全验证'
  })

  const emit = defineEmits<{
    (e: 'update:modelValue', value: boolean): void
    (e: 'success', captchaToken: string): void
    (e: 'cancel'): void
  }>()

  const HANDLE_WIDTH = 44
  const MAX_TRACK_POINTS = 1800
  const SUCCESS_CLOSE_DELAY_MS = 260
  const RETRY_RESET_DELAY_MS = 450

  const stageRef = ref<HTMLElement>()
  const trackRef = ref<HTMLElement>()
  const challenge = ref<Api.Auth.CaptchaChallengeVO | null>(null)
  const loadingChallenge = ref(false)
  const loadError = ref('')
  const verifying = ref(false)
  const dragging = ref(false)
  const verifyState = ref<'idle' | 'success' | 'error'>('idle')
  const statusText = ref('向右拖动滑块填充拼图')
  const offsetX = ref(0)

  let startTime = 0
  let startClientX = 0
  let startClientY = 0
  let activePointerId: number | null = null
  let stageWidth = 340
  let stageHeight = 204
  let imageMaxOffset = 278
  let trackMaxOffset = 296
  let trackList: Api.Auth.CaptchaTrackPoint[] = []
  let retryTimer: ReturnType<typeof setTimeout> | undefined
  let successTimer: ReturnType<typeof setTimeout> | undefined
  let requestSeq = 0
  let completed = false

  const stageAspectRatio = computed(() => {
    const info = challenge.value
    if (!info || !info.backgroundImageWidth || !info.backgroundImageHeight) {
      return '5 / 3'
    }
    return `${info.backgroundImageWidth} / ${info.backgroundImageHeight}`
  })

  const handleDisplayOffset = computed(() => {
    if (imageMaxOffset <= 0 || trackMaxOffset <= 0) return 0
    const ratio = offsetX.value / imageMaxOffset
    return Math.min(trackMaxOffset, Math.max(0, ratio * trackMaxOffset))
  })

  const trackStatusClass = computed(() => {
    if (verifyState.value === 'success') return 'is-success'
    if (verifyState.value === 'error') return 'is-error'
    if (dragging.value) return 'is-dragging'
    return 'is-idle'
  })

  const statusMessage = computed(() => {
    if (verifying.value) return '正在核验...'
    return statusText.value
  })

  const handleIcon = computed(() => {
    if (verifyState.value === 'success') return 'ri:check-line'
    if (verifyState.value === 'error') return 'ri:close-line'
    return 'ri:arrow-right-line'
  })

  watch(
    () => props.modelValue,
    (visible) => {
      if (visible) {
        completed = false
        loadChallenge()
      }
    }
  )

  function clearTimers() {
    clearTimeout(retryTimer)
    clearTimeout(successTimer)
  }

  function resetDragState() {
    dragging.value = false
    activePointerId = null
    offsetX.value = 0
    trackList = []
  }

  function resetAllState() {
    clearTimers()
    resetDragState()
    challenge.value = null
    loadingChallenge.value = false
    loadError.value = ''
    verifying.value = false
    verifyState.value = 'idle'
    statusText.value = '向右拖动滑块填充拼图'
  }

  function handleDialogVisibleChange(value: boolean) {
    emit('update:modelValue', value)
    if (!value && !completed) {
      emit('cancel')
    }
  }

  function measureGeometry() {
    const stageEl = stageRef.value
    const trackEl = trackRef.value
    const info = challenge.value
    if (!stageEl || !trackEl || !info) return

    const stageRect = stageEl.getBoundingClientRect()
    const trackRect = trackEl.getBoundingClientRect()
    stageWidth = Math.max(1, Math.round(stageRect.width))
    stageHeight = Math.max(1, Math.round(stageRect.height))

    const sliderRatio =
      info.backgroundImageWidth > 0 ? info.templateImageWidth / info.backgroundImageWidth : 0.18
    const sliderDisplayWidth = stageWidth * sliderRatio
    imageMaxOffset = Math.max(1, stageWidth - sliderDisplayWidth)
    trackMaxOffset = Math.max(1, trackRect.width - HANDLE_WIDTH)
  }

  async function loadChallenge() {
    clearTimers()
    resetDragState()
    verifyState.value = 'idle'
    statusText.value = '向右拖动滑块填充拼图'
    loadError.value = ''
    loadingChallenge.value = true
    const currentSeq = ++requestSeq

    try {
      const data = await fetchCaptchaChallenge({ scene: props.scene })
      if (currentSeq !== requestSeq || !props.modelValue) return
      challenge.value = data
      await nextTick()
      measureGeometry()
    } catch (error) {
      if (currentSeq !== requestSeq || !props.modelValue) return
      loadError.value = isHttpError(error) ? error.message : '加载安全验证失败，请重试'
    } finally {
      if (currentSeq === requestSeq) {
        loadingChallenge.value = false
      }
    }
  }

  function appendTrackPoint(clientX: number, clientY: number, type: CaptchaTrackType) {
    if (trackList.length >= MAX_TRACK_POINTS) return
    const deltaX = clientX - startClientX
    const scaledOffset = trackMaxOffset > 0 ? (deltaX / trackMaxOffset) * imageMaxOffset : deltaX
    const clampedX = Math.min(imageMaxOffset, Math.max(0, scaledOffset))
    const point: Api.Auth.CaptchaTrackPoint = {
      x: Number(clampedX.toFixed(2)),
      y: Number((clientY - startClientY).toFixed(2)),
      t: Math.max(0, Date.now() - startTime),
      type
    }
    offsetX.value = clampedX
    trackList.push(point)
  }

  function handlePointerDown(event: PointerEvent) {
    if (loadingChallenge.value || verifying.value || !challenge.value || loadError.value) return
    if (verifyState.value === 'success') return

    const target = event.currentTarget as HTMLElement | null
    target?.setPointerCapture(event.pointerId)
    measureGeometry()

    dragging.value = true
    verifyState.value = 'idle'
    statusText.value = ''
    activePointerId = event.pointerId
    startTime = Date.now()
    startClientX = event.clientX
    startClientY = event.clientY
    offsetX.value = 0
    trackList = [{ x: 0, y: 0, t: 0, type: CaptchaTrackType.DOWN }]
  }

  function handlePointerMove(event: PointerEvent) {
    if (!dragging.value || event.pointerId !== activePointerId) return
    appendTrackPoint(event.clientX, event.clientY, CaptchaTrackType.MOVE)
  }

  async function handlePointerUp(event: PointerEvent) {
    if (!dragging.value || event.pointerId !== activePointerId) return
    dragging.value = false
    activePointerId = null

    appendTrackPoint(event.clientX, event.clientY, CaptchaTrackType.UP)
    const stopTime = Date.now()
    const currentChallenge = challenge.value
    if (!currentChallenge) return

    const sliderRatio =
      currentChallenge.backgroundImageWidth > 0
        ? currentChallenge.templateImageWidth / currentChallenge.backgroundImageWidth
        : 0.18
    const templateDisplayWidth = Math.max(10, Math.round(stageWidth * sliderRatio))

    verifying.value = true
    try {
      const res = await verifyCaptcha({
        captchaId: currentChallenge.captchaId,
        scene: props.scene,
        bgImageWidth: stageWidth,
        bgImageHeight: stageHeight,
        templateImageWidth: templateDisplayWidth,
        templateImageHeight: stageHeight,
        startTime,
        stopTime,
        trackList
      })

      verifyState.value = 'success'
      statusText.value = '验证通过'
      completed = true

      successTimer = setTimeout(() => {
        emit('update:modelValue', false)
        emit('success', res.captchaToken)
      }, SUCCESS_CLOSE_DELAY_MS)
    } catch (error) {
      verifyState.value = 'error'
      const message = isHttpError(error) ? error.message : '验证未通过，请重新拖动拼图'
      statusText.value = message

      if (isHttpError(error) && error.bizCode === AuthBizCode.CAPTCHA_TOO_FREQUENT) {
        loadError.value = message
        resetDragState()
        return
      }

      retryTimer = setTimeout(() => {
        if (props.modelValue && !completed) {
          loadChallenge()
        }
      }, RETRY_RESET_DELAY_MS)
    } finally {
      verifying.value = false
    }
  }

  function handlePointerCancel(event: PointerEvent) {
    if (!dragging.value || event.pointerId !== activePointerId) return
    resetDragState()
    verifyState.value = 'idle'
    statusText.value = '向右拖动滑块填充拼图'
  }

  onUnmounted(() => {
    clearTimers()
  })
</script>

<style lang="scss" scoped>
  .captcha-panel {
    width: 100%;
  }

  .captcha-stage {
    position: relative;
    width: 100%;
    user-select: none;
  }

  .captcha-bg-img {
    display: block;
    width: 100%;
    height: 100%;
    pointer-events: none;
    object-fit: cover;
  }

  .captcha-slider-img {
    position: absolute;
    top: 0;
    left: 0;
    width: auto;
    height: 100%;
    pointer-events: none;
    will-change: transform;
  }

  .captcha-overlay {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: rgb(255 255 255 / 78%);
    backdrop-filter: blur(2px);
  }

  .captcha-refresh-btn {
    position: absolute;
    top: 8px;
    right: 8px;
    z-index: 3;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    color: var(--art-gray-800);
    cursor: pointer;
    background: rgb(255 255 255 / 82%);
    border: 1px solid var(--art-border-color);
    border-radius: 6px;
    transition: background-color 0.2s ease, opacity 0.2s ease;

    &:hover:not(:disabled) {
      background: rgb(255 255 255 / 96%);
    }

    &:disabled {
      cursor: not-allowed;
      opacity: 0.5;
    }
  }

  .captcha-track {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 44px;
    overflow: hidden;
    background-color: var(--default-bg-color);
    border-color: var(--art-border-color);
    transition: border-color 0.2s ease, background-color 0.2s ease;

    &.is-dragging {
      border-color: var(--el-color-primary);
    }

    &.is-success {
      border-color: var(--el-color-success);

      .captcha-track-fill {
        background-color: var(--el-color-success-light-9);
      }

      .captcha-track-text {
        color: var(--el-color-success);
      }

      .captcha-handle {
        color: #fff;
        background-color: var(--el-color-success);
        border-color: var(--el-color-success);
      }
    }

    &.is-error {
      border-color: var(--el-color-danger);
      animation: captcha-shake 0.32s ease;

      .captcha-track-fill {
        background-color: var(--el-color-danger-light-9);
      }

      .captcha-track-text {
        color: var(--el-color-danger);
      }

      .captcha-handle {
        color: #fff;
        background-color: var(--el-color-danger);
        border-color: var(--el-color-danger);
      }
    }
  }

  .captcha-track-fill {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    background-color: var(--el-color-primary-light-9);
    transition: background-color 0.2s ease;
  }

  .captcha-track-text {
    position: relative;
    z-index: 1;
    color: var(--art-gray-600);
    pointer-events: none;
  }

  .captcha-handle {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    color: var(--art-gray-700);
    touch-action: none;
    cursor: grab;
    background-color: var(--default-box-color);
    border-right: 1px solid var(--art-border-color);
    border-radius: 6px;
    box-shadow: 0 1px 4px rgb(0 0 0 / 10%);
    transition: background-color 0.2s ease, color 0.2s ease;

    &.is-dragging {
      color: #fff;
      cursor: grabbing;
      background-color: var(--el-color-primary);
    }
  }

  @keyframes captcha-shake {
    0%,
    100% {
      transform: translateX(0);
    }

    25% {
      transform: translateX(-6px);
    }

    50% {
      transform: translateX(6px);
    }

    75% {
      transform: translateX(-4px);
    }
  }

  :global(html.dark) {
    .captcha-overlay {
      background: rgb(20 20 24 / 78%);
    }

    .captcha-refresh-btn {
      color: var(--art-gray-200);
      background: rgb(30 30 36 / 82%);
    }
  }
</style>
