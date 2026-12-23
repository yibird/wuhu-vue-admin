<template>
  <Transition name="fade">
    <button
      v-if="props.show"
      type="button"
      class="button absolute bottom-16 right-1/2 z-10 flex items-center gap-6 rounded-full b-1-muted bg-container text-secondary shadow-md transition-colors hover:(bg-hover text-primary)"
      :class="
        props.newCount > 0
          ? 'h-34 px-12 text-xs text-primary font-500'
          : 'size-36'
      "
      :title="props.newCount > 0 ? `${props.newCount} 条新消息` : '回到底部'"
      :aria-label="
        props.newCount > 0 ? `查看 ${props.newCount} 条新消息` : '滚动到底部'
      "
      @click="emits('click')"
    >
      <Icon name="i-lucide:chevron-down" :size="16" />
      <span v-if="props.newCount > 0">{{ props.newCount }} 条新消息</span>
    </button>
  </Transition>
</template>

<script lang="ts" setup>
const props = withDefaults(
  defineProps<{
    /**
     * @desc 是否显示回到底部按钮
     */
    show: boolean
    /**
     * @desc 离开底部期间收到的新消息数量
     * @default 0
     */
    newCount?: number
  }>(),
  {
    newCount: 0,
  }
)

const emits = defineEmits<{
  /**
   * @desc 点击滚动到底部
   */
  click: []
}>()
</script>
