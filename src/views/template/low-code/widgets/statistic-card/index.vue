<template>
  <div
    class="w-full rounded-10 b-1-secondary bg-container p-16 transition-shadow hover:shadow-sm"
    @click="emits('click')"
  >
    <div class="flex items-start justify-between gap-10">
      <div class="min-w-0">
        <div class="text-12px text-secondary">{{ title }}</div>
        <div
          class="mt-6 text-24px text-main font-700 leading-tight font-tabular-nums"
        >
          {{ value }}
        </div>
      </div>
      <span
        v-if="icon"
        class="size-38 flex-center shrink-0 rounded-10"
        :style="{
          background: `${accentColor}16`,
          color: accentColor,
        }"
      >
        <Icon :name="icon" :size="18" />
      </span>
    </div>

    <div
      v-if="trend || subtitle"
      class="mt-12 flex items-center gap-8 text-12px"
    >
      <span
        v-if="trend"
        class="inline-flex items-center gap-3 rounded-4 px-6 py-1 font-600"
        :class="trendColorClass"
      >
        <Icon :name="trendIcon" :size="12" />
        {{ trend }}
      </span>
      <span v-if="subtitle" class="text-muted">{{ subtitle }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@/components/icon'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    title?: string
    value?: string | number
    subtitle?: string
    trend?: string
    trendType?: 'up' | 'down' | 'flat'
    icon?: string
    accentColor?: string
  }>(),
  {
    title: '本月营收',
    value: '¥ 128,460',
    subtitle: '较上月同期',
    trend: '+14.8%',
    trendType: 'up',
    icon: 'i-lucide:trending-up',
    accentColor: '#1677ff',
  }
)

const emits = defineEmits<{
  click: []
}>()

const trendColorClass = computed(() => {
  if (props.trendType === 'up') return 'text-success bg-success/10'
  if (props.trendType === 'down') return 'text-error bg-error/10'
  return 'text-muted bg-secondary'
})

const trendIcon = computed(() => {
  if (props.trendType === 'up') return 'i-lucide:arrow-up-right'
  if (props.trendType === 'down') return 'i-lucide:arrow-down-right'
  return 'i-lucide:minus'
})
</script>
