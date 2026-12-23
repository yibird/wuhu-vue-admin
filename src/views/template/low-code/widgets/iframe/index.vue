<template>
  <div
    v-if="isDesignMode || !safeSrc"
    class="flex-center flex-col gap-6 rounded-8 border-1 border-dashed border-secondary bg-secondary/50 text-center"
    :style="{ height: `${height}px` }"
  >
    <Icon
      :name="!isDesignMode && src ? 'i-lucide:shield-alert' : 'i-lucide:globe'"
      :size="24"
      :class="!isDesignMode && src ? 'text-warning' : 'text-primary'"
    />
    <div class="text-13px text-main font-600">{{ title }}</div>
    <div class="max-w-90% truncate text-11px text-muted font-mono">
      {{
        isDesignMode
          ? src || '未配置嵌入地址'
          : src
            ? '嵌入地址未通过安全校验（仅支持 http / https 协议）'
            : '未配置嵌入地址'
      }}
    </div>
  </div>
  <iframe
    v-else
    :src="safeSrc"
    :title="title"
    class="w-full rounded-8 b-1-secondary bg-container"
    :style="{ height: `${height}px` }"
    referrerpolicy="no-referrer"
    sandbox="allow-scripts allow-forms allow-popups"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@/components/icon'
import { resolveSafeIframeSrc } from '@/utils'
import { useWidgetContext } from '../../config/sdk'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    src?: string
    height?: number
    title?: string
  }>(),
  {
    src: 'https://docs.marsview.com.cn/',
    height: 360,
    title: '内嵌网页',
  }
)

const { isDesignMode } = useWidgetContext()
const safeSrc = computed(() => resolveSafeIframeSrc(props.src))
</script>
