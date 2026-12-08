<template>
  <a-config-provider :theme="themeConfig" :locale="locale" class="full">
    <SkulletProvider
      :mode="skulletMode"
      :theme="skulletTheme"
      :text="skulletText"
      reveal="sweep"
    >
      <RouterView />
    </SkulletProvider>
    <AppWatermark />
  </a-config-provider>
</template>
<script lang="ts" setup>
import { SkulletProvider } from 'skullet/vue'
import { THEME_MODE } from '@/constants'
import { useTheme } from '@/theme'
import { useLocale } from '@/locales'
import { AppWatermark } from '@/components/app-watermark'

const { themeConfig, themeMode } = useTheme()
const { locale } = useLocale()

const skulletMode = computed(() =>
  themeMode.value === THEME_MODE.Dark ? 'dark' : 'light'
)

const skulletTheme = {
  light: {
    base: 'rgb(15 23 42 / 6.5%)',
    highlight: 'rgb(255 255 255 / 78%)',
  },
  dark: {
    base: 'rgb(255 255 255 / 7.5%)',
    highlight: 'rgb(255 255 255 / 16%)',
  },
  animation: 'shimmer' as const,
  speed: 'fast' as const,
  radius: '6px',
}

const skulletText = {
  top: 'cap-height' as const,
  bottom: 'baseline' as const,
}
</script>
