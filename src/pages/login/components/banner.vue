<template>
  <div
    v-if="show"
    class="page-enter page-enter--1 relative min-w-0 flex-1 overflow-hidden max-xl:hidden"
  >
    <div
      class="absolute inset-0 full flex flex-col items-center justify-center overflow-hidden px-48 py-64 text-center [background:radial-gradient(circle_at_18%_10%,rgb(var(--w-color-primary)_/_10%),transparent_34%),radial-gradient(circle_at_82%_86%,rgb(var(--w-color-primary)_/_7%),transparent_40%)]"
    >
      <img
        aria-hidden="true"
        alt=""
        class="h-auto w-full max-w-520 select-none object-contain [background:radial-gradient(ellipse_at_center,rgb(var(--w-color-primary)_/_22%),rgb(var(--w-color-primary)_/_12%)_36%,transparent_70%)] transition-[filter,transform] duration-500 ease-[var(--w-motion-ease-enter)] hover:(-translate-y-2 scale-102)"
        :src="LoginBannerImage"
      />
      <TypingAnimation
        as="div"
        :text="t(titleKey)"
        :type-speed="50"
        :delay="100"
        :pause-delay="2000"
        loop
        :start-on-view="false"
        hide-cursor-on-complete
        :styles="{ cursor: { backgroundColor: bannerCursorColor } }"
        class="mt-8 min-h-32 text-xl font-600 leading-8"
      >
        <template #default="{ displayText }">
          <GradientText
            :angle="110"
            :colors="bannerColors"
            animate
            :duration="6000"
          >
            {{ displayText }}
          </GradientText>
        </template>
      </TypingAnimation>
      <TypingAnimation
        as="p"
        :text="t(descriptionKey)"
        :type-speed="28"
        :delay="650"
        :pause-delay="2000"
        loop
        :start-on-view="false"
        :show-cursor="false"
        class="m-0 mt-8 min-h-24 max-w-560 text-sm leading-6 text-regular"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { GradientText } from '@wuhu-vue-ui/gradient-text'
import { TypingAnimation } from '@wuhu-vue-ui/typing-animation'
import LoginBannerImage from '@/assets/svg/login-banner.svg'
import { THEME_MODE } from '@/constants'
import { useTheme } from '@/theme'
import type { Placement } from './types'

const { placement } = defineProps<{
  placement: Placement
  titleKey: string
  descriptionKey: string
}>()

const { t } = useI18n()
const { themeMode } = useTheme()

const show = computed(() => ['left', 'right'].includes(placement))
const bannerColors = computed(() =>
  themeMode.value === THEME_MODE.Dark
    ? ['#60a5fa 0%', '#818cf8 36%', '#c084fc 70%', '#38bdf8 100%']
    : ['#2563eb 0%', '#4f46e5 36%', '#7c3aed 70%', '#0284c7 100%']
)
const bannerCursorColor = computed(() =>
  themeMode.value === THEME_MODE.Dark ? '#818cf8' : '#4f46e5'
)
</script>
