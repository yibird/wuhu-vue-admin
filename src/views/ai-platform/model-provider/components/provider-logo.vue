<template>
  <span
    class="shrink-0 inline-flex items-center justify-center overflow-hidden rounded-6"
    :style="containerStyle"
  >
    <img
      v-if="showCustomLogo"
      :src="safeLogoUrl"
      :alt="`${name || preset.label} Logo`"
      class="size-full object-contain p-2"
      @error="hasLoadError = true"
    />
    <img
      v-else-if="preset.logo"
      :src="preset.logo"
      :alt="`${name || preset.label} Logo`"
      class="size-full object-contain p-3"
      :class="{ 'is-mono-logo': preset.logoMono }"
    />
    <Icon v-else :name="preset.icon" :size="iconSize" />
  </span>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'
import { getProviderPreset, isValidLogoUrl } from '../data'
import type { ProviderPresetKey } from '../types'

const props = withDefaults(
  defineProps<{
    /**
     * @desc 供应商预设标识
     * @default 'custom'
     */
    providerKey?: ProviderPresetKey
    /**
     * @desc 自定义 Logo 地址
     */
    logoUrl?: string
    /**
     * @desc 供应商名称，用于图片替代文本
     * @default ''
     */
    name?: string
    /**
     * @desc 容器宽高（px）
     * @default 28
     */
    size?: number
  }>(),
  {
    providerKey: 'custom',
    logoUrl: '',
    name: '',
    size: 28,
  }
)

const hasLoadError = shallowRef(false)

const preset = computed(() => getProviderPreset(props.providerKey))
const safeLogoUrl = computed(() => {
  const trimmed = props.logoUrl.trim()
  return trimmed && isValidLogoUrl(trimmed) ? trimmed : ''
})
const showCustomLogo = computed(
  () => Boolean(safeLogoUrl.value) && !hasLoadError.value
)
const useBrandImage = computed(
  () => showCustomLogo.value || Boolean(preset.value.logo)
)
const iconSize = computed(() => Math.round(props.size * 0.56))
const containerStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
  backgroundColor: useBrandImage.value
    ? 'rgb(var(--w-bg-container))'
    : preset.value.softBackground,
  color: preset.value.accent,
  border: useBrandImage.value
    ? '1px solid rgb(var(--w-border-muted))'
    : undefined,
}))

watch(
  () => props.logoUrl,
  () => {
    hasLoadError.value = false
  }
)
</script>

<style scoped>
:global([data-theme='dark']) .is-mono-logo {
  filter: invert(1);
}
</style>
