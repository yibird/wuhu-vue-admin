import { computed, watch } from 'vue'
import { createSharedComposable } from '@vueuse/core'
import { ConfigProvider } from 'antdv-next'
import zhCN from 'antdv-next/locale/zh_CN'
import enGB from 'antdv-next/locale/en_GB'
import { appStore } from '@/store'
import { LOCALE, type Locale } from '@/constants'
import { i18n } from './setup'

import type { Locale as AntdvLocale } from 'antdv-next/dist/locale'

const locales: Record<Locale, AntdvLocale> = {
  [LOCALE.ZH_CN]: zhCN,
  [LOCALE.EN]: enGB,
}

const langs: Record<Locale, string> = {
  [LOCALE.ZH_CN]: 'zh-CN',
  [LOCALE.EN]: 'en',
}

const UPDATE_NOTICE_LOCALES: Record<Locale, string> = {
  [LOCALE.ZH_CN]: 'zh_CN',
  [LOCALE.EN]: 'en_US',
}

function setUpdateNoticeLocale(locale: Locale) {
  window.pluginWebUpdateNotice_?.setLocale(
    UPDATE_NOTICE_LOCALES[locale] ?? UPDATE_NOTICE_LOCALES[LOCALE.ZH_CN]
  )
}

/**
 * 同步 `<html lang>`
 *
 * @param locale 当前语言
 */
function setDocumentLang(locale: Locale) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = langs[locale] ?? langs[LOCALE.ZH_CN]
  }
}

export const useLocale = createSharedComposable(() => {
  const store = appStore()
  const appLocale = computed<Locale>(() => {
    const current = store.app.locale as Locale
    return current in locales ? current : LOCALE.ZH_CN
  })

  const locale = computed(() => locales[appLocale.value])

  const changeLocale = (newLocale: Locale) => {
    if (store.app.locale === newLocale) return
    store.app.locale = newLocale
  }

  watch(
    appLocale,
    (nextLocale) => {
      i18n.global.locale.value = nextLocale
      setDocumentLang(nextLocale)
      setUpdateNoticeLocale(nextLocale)
      ConfigProvider.config({ locale: locales[nextLocale] })
    },
    { flush: 'sync', immediate: true }
  )

  return {
    locale,
    appLocale,
    changeLocale,
  }
})
