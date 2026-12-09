<template>
  <div class="mb-10 rounded-8 b-1-muted bg-secondary/80 px-12 py-10">
    <div class="flex items-center justify-between gap-12">
      <div class="flex items-center gap-10">
        <div class="size-8 rounded-full bg-error animate-pulse" />
        <div class="flex items-end gap-2 h-16" aria-hidden="true">
          <span
            v-for="bar in 5"
            :key="bar"
            class="recording-bar-wave w-2 rounded-full bg-error/75"
            :style="{ animationDelay: `${bar * 120}ms` }"
          />
        </div>
        <span class="text-sm text-main font-500 tabular-nums">
          正在录音 {{ formattedDuration }}
        </span>
        <span class="text-xs text-placeholder">/ 01:00</span>
      </div>
      <div class="flex items-center gap-8">
        <button
          type="button"
          class="button h-30 rounded-6 px-12 text-xs text-secondary transition-colors hover:(bg-hover text-main)"
          @click="emits('cancel')"
        >
          取消
        </button>
        <button
          type="button"
          class="button h-30 gap-5 rounded-6 bg-primary px-12 text-xs text-white transition-colors hover:bg-primary/85"
          @click="emits('stop')"
        >
          <Icon name="i-lucide:send" :size="13" />
          <span>发送语音</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'
import type { RecordingBarProps } from '../types'

const props = defineProps<RecordingBarProps>()

const emits = defineEmits<{
  cancel: []
  stop: []
}>()

const formattedDuration = computed(() => {
  const mins = Math.floor(props.duration / 60)
  const secs = props.duration % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
})
</script>

<style scoped>
.recording-bar-wave {
  height: 14px;
  transform-origin: bottom;
  animation: recording-pulse 800ms var(--w-motion-ease) infinite alternate;
}

@keyframes recording-pulse {
  from {
    opacity: 0.45;
    transform: scaleY(0.35);
  }

  to {
    opacity: 1;
    transform: scaleY(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .recording-bar-wave {
    animation: none;
  }
}
</style>
