import { createI18n } from 'vue-i18n'
import { zh_CN, en } from './lang'
import { LOCALE, type Locale } from '@/constants'

type MessageSchema = typeof zh_CN

function getInitialLocale(): Locale {
  if (typeof localStorage === 'undefined') return LOCALE.ZH_CN
  try {
    const raw = localStorage.getItem('wuhu-vue-admin:app')
    const parsed = raw ? JSON.parse(raw) : null
    const stored = parsed?.app?.locale
    if (stored === LOCALE.ZH_CN || stored === LOCALE.EN) {
      return stored
    }
  } catch {
    // 忽略损坏的本地存储，回落默认语言
  }
  return LOCALE.ZH_CN
}

export const i18n = createI18n<[MessageSchema], Locale, false>({
  locale: getInitialLocale(),
  fallbackLocale: LOCALE.ZH_CN,
  globalInjection: true,
  legacy: false,
  messages: {
    zh_CN,
    en,
  },
})
