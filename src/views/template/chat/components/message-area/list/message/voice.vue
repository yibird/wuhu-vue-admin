<template>
  <div class="voice-message min-w-170 max-w-280">
    <div
      class="flex items-center gap-10"
      :class="isMine ? 'flex-row-reverse' : 'flex-row'"
    >
      <button
        type="button"
        class="voice-message__play button size-30 shrink-0 flex-center rounded-full transition-[background-color,transform] duration-200 hover:scale-105 active:scale-95 focus-visible:(outline-2 outline-primary outline-offset-2)"
        :class="
          isMine
            ? 'bg-white/22 text-white hover:bg-white/32'
            : 'bg-primary/12 text-primary hover:bg-primary/20'
        "
        :aria-label="isPlaying ? '暂停语音' : '播放语音'"
        @click.stop="$emit('toggle-play')"
      >
        <Icon
          :name="isPlaying ? 'i-lucide:pause' : 'i-lucide:play'"
          :size="14"
          :class="!isPlaying && 'ml-1'"
        />
      </button>

      <div
        class="voice-message__wave h-24 min-w-0 flex-1 flex items-center gap-2"
        :class="{ 'is-playing': isPlaying }"
      >
        <span
          v-for="(height, index) in waveform"
          :key="index"
          class="voice-message__bar w-2 rounded-full transition-colors duration-150"
          :class="getBarClass(index)"
          :style="{ height, animationDelay: `${index * 45}ms` }"
        />
      </div>

      <div class="flex shrink-0 items-center gap-5">
        <span
          v-if="isUnplayed && !isMine"
          class="size-6 rounded-full bg-error"
          title="未播放"
        />
        <span
          class="text-xs font-500 tabular-nums"
          :class="isMine ? 'text-white/80' : 'text-secondary'"
        >
          {{ displayDuration }}
        </span>
      </div>
    </div>

    <div
      class="mt-6 flex items-center"
      :class="isMine ? 'justify-end' : 'justify-start'"
    >
      <button
        type="button"
        class="button h-20 gap-3 rounded-4 px-5 text-11px transition-colors"
        :class="
          isMine
            ? 'text-white/75 hover:(bg-white/15 text-white)'
            : 'text-secondary hover:(bg-hover text-primary)'
        "
        @click.stop="showTranscript = !showTranscript"
      >
        <Icon name="i-lucide:captions" :size="12" />
        <span>{{ showTranscript ? '收起文字' : '转文字' }}</span>
      </button>
    </div>

    <div
      v-if="showTranscript"
      class="mt-6 rounded-6 px-8 py-6 text-xs leading-relaxed"
      :class="
        isMine
          ? 'bg-black/18 text-white/92'
          : 'b-1-muted bg-container text-regular'
      "
    >
      {{ transcript || '（演示语音：语音内容已识别为文字）' }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'

interface Props {
  /**
   * @desc 语音时长，单位秒
   */
  content: string
  /**
   * @desc 是否正在播放
   * @default false
   */
  isPlaying?: boolean
  /**
   * @desc 当前播放进度（0 到 1）
   * @default 0
   */
  progress?: number
  /**
   * @desc 当前已播放秒数
   * @default 0
   */
  elapsed?: number
  /**
   * @desc 是否未播放（仅接收消息展示红点）
   * @default false
   */
  isUnplayed?: boolean
  /**
   * @desc 语音转文字内容
   * @default ''
   */
  transcript?: string
  /**
   * @desc 是否为当前用户发送的消息，用于适配气泡配色
   * @default false
   */
  isMine?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  isPlaying: false,
  progress: 0,
  elapsed: 0,
  isUnplayed: false,
  transcript: '',
  isMine: false,
})

defineEmits<{
  /**
   * @desc 切换播放/暂停
   */
  'toggle-play': []
}>()

const showTranscript = shallowRef(false)

const durationInSeconds = computed(() =>
  Math.max(1, Number.parseInt(props.content, 10) || 0)
)

const displayDuration = computed(() => {
  const seconds = props.isPlaying
    ? Math.max(0, Math.ceil(durationInSeconds.value - props.elapsed))
    : durationInSeconds.value
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
})

/**
 * 波形高度按时长生成稳定的伪随机分布，避免每次渲染都跳动
 */
const waveform = computed(() => {
  const seed = durationInSeconds.value || 12
  return Array.from({ length: 24 }, (_, index) => {
    const height = 7 + ((seed * (index + 3) * 17) % 15)
    return `${height}px`
  })
})

function getBarClass(index: number) {
  const activeCount = Math.round(props.progress * waveform.value.length)
  const isPlayedBar = props.isPlaying && index < activeCount
  if (props.isMine) {
    return isPlayedBar ? 'bg-white' : 'bg-white/45'
  }
  return isPlayedBar ? 'bg-primary' : 'bg-primary/35'
}
</script>

<style scoped>
.voice-message__wave.is-playing .voice-message__bar {
  transform-origin: center;
  animation: voice-wave 900ms var(--w-motion-ease) infinite;
}

@media (prefers-reduced-motion: reduce) {
  .voice-message__wave.is-playing .voice-message__bar {
    animation: none;
  }
}

@keyframes voice-wave {
  0%,
  100% {
    opacity: 0.6;
    transform: scaleY(0.5);
  }

  50% {
    opacity: 1;
    transform: scaleY(1);
  }
}
</style>
