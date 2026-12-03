/**
 * 文案配置（已关闭多语言切换，固定简体中文）
 *
 * 保留 vue-i18n 运行时以兼容底座组件中的 $t / useI18n 调用。
 *
 * @module locales
 */

import { createI18n } from 'vue-i18n'
import type { I18n, I18nOptions } from 'vue-i18n'
import { LanguageEnum } from '@/enums/appEnum'
import enMessages from './langs/en.json'
import zhMessages from './langs/zh.json'

const messages = {
  [LanguageEnum.ZH]: zhMessages,
  [LanguageEnum.EN]: enMessages
}

const i18nOptions: I18nOptions = {
  locale: LanguageEnum.ZH,
  legacy: false,
  globalInjection: true,
  fallbackLocale: LanguageEnum.ZH,
  messages
}

const i18n: I18n = createI18n(i18nOptions)

interface Translation {
  (key: string): string
}

export const $t = i18n.global.t as Translation

export default i18n
