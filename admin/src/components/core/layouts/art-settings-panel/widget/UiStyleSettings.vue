<!-- 界面风格设置（默认扁平风 / 现代简约风） -->
<template>
  <SectionTitle title="界面风格" />
  <div class="ui-style-wrap">
    <button
      v-for="item in options"
      :key="item.label"
      type="button"
      class="ui-style-item"
      :aria-pressed="appleUi === item.value"
      @click="switchUiStyle(item.value)"
    >
      <span class="preview" :class="[item.previewClass, { 'is-active': appleUi === item.value }]">
        <i class="preview-bar" />
        <i class="preview-card" />
        <i class="preview-btn" />
      </span>
      <span class="name">{{ item.label }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
  import SectionTitle from './SectionTitle.vue'
  import { useSettingStore } from '@/store/modules/setting'
  import { switchUiStyle } from '@/utils/ui/animation'

  defineOptions({ name: 'UiStyleSettings' })

  interface UiStyleOption {
    label: string
    value: boolean
    previewClass: string
  }

  const { appleUi } = storeToRefs(useSettingStore())

  const options: UiStyleOption[] = [
    { label: '默认扁平风', value: false, previewClass: 'is-classic' },
    { label: '现代简约风', value: true, previewClass: 'is-apple' }
  ]
</script>

<style lang="scss" scoped>
  .ui-style-wrap {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 15px;
    margin-bottom: 10px;
  }

  .ui-style-item {
    padding: 0;
    text-align: center;
    cursor: pointer;
    background: none;
    border: 0;

    &:active .preview {
      transform: scale(0.97);
    }
  }

  .preview {
    position: relative;
    box-sizing: border-box;
    display: block;
    height: 64px;
    overflow: hidden;
    border: 2px solid var(--default-border);
    transition:
      transform 0.1s ease-out,
      border-color 0.2s ease;

    &.is-active {
      border-color: var(--theme-color);
    }

    i {
      position: absolute;
      display: block;
    }

    .preview-bar {
      top: 0;
      right: 0;
      left: 0;
      height: 12px;
    }

    .preview-card {
      top: 20px;
      left: 10px;
      width: 58%;
      height: 32px;
    }

    .preview-btn {
      right: 10px;
      bottom: 12px;
      width: 22%;
      height: 12px;
    }
  }

  // 默认扁平风：小圆角、描边、常规配色
  .is-classic {
    background: #fafbfc;
    border-radius: 6px;

    .preview-bar {
      background: #fff;
      border-bottom: 1px solid #e2e8ee;
    }

    .preview-card {
      background: #fff;
      border: 1px solid #e2e8ee;
      border-radius: 3px;
    }

    .preview-btn {
      background: #5d87ff;
      border-radius: 3px;
    }
  }

  // 现代简约风：大圆角、柔和阴影、胶囊按钮（颜色跟随系统主题色）
  .is-apple {
    background: #f5f5f7;
    border-radius: 14px;

    .preview-bar {
      background: rgb(255 255 255 / 72%);
    }

    .preview-card {
      background: #fff;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgb(0 0 0 / 8%);
    }

    .preview-btn {
      background: var(--theme-color);
      border-radius: 999px;
    }
  }

  .name {
    display: block;
    margin-top: 6px;
    font-size: 14px;
    color: var(--art-gray-800);
  }

  @media (prefers-reduced-motion: reduce) {
    .ui-style-item:active .preview {
      transform: none;
    }
  }
</style>
