<template>
  <div
    v-if="isDesignMode"
    class="w-full overflow-hidden rounded-10 border-1 border-dashed border-primary/45 bg-container shadow-sm"
  >
    <div
      class="flex items-center justify-between gap-8 border-0 b-b-1-secondary bg-primary/6 px-14 py-9"
    >
      <span class="flex items-center gap-6 text-13px text-main font-600">
        <Icon name="i-lucide:app-window" :size="14" class="text-primary" />
        {{ title || '弹窗容器' }}
      </span>
      <span
        class="rounded-4 bg-primary/12 px-6 py-1 text-10px text-primary font-500"
      >
        弹窗 · 事件流可调用 open / close
      </span>
    </div>
    <div class="min-h-64px p-14">
      <slot />
    </div>
    <div
      v-if="showFooter"
      class="flex justify-end gap-8 border-0 b-t-1-secondary bg-secondary/40 px-14 py-8"
    >
      <a-button size="small">{{ cancelText }}</a-button>
      <a-button type="primary" size="small">{{ okText }}</a-button>
    </div>
  </div>

  <a-modal
    v-else
    :open="internalOpen"
    :title="title"
    :width="width"
    :ok-text="okText"
    :cancel-text="cancelText"
    :footer="showFooter ? undefined : null"
    :mask-closable="maskClosable"
    :force-render="true"
    @ok="emits('ok')"
    @cancel="handleCancel"
  >
    <slot />
  </a-modal>
</template>

<script setup lang="ts">
import { nextTick, shallowRef, watch } from 'vue'
import { Icon } from '@/components/icon'
import { useExposeWidgetMethods, useWidgetContext } from '../../config/sdk'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    title?: string
    open?: boolean
    width?: number
    okText?: string
    cancelText?: string
    showFooter?: boolean
    maskClosable?: boolean
  }>(),
  {
    title: '弹窗标题',
    open: false,
    width: 560,
    okText: '确定',
    cancelText: '取消',
    showFooter: true,
    maskClosable: true,
  }
)

const emits = defineEmits<{
  ok: []
  cancel: []
}>()

const { isDesignMode } = useWidgetContext()
const internalOpen = shallowRef(props.open)

watch(
  () => props.open,
  (val) => {
    internalOpen.value = val
  }
)

function handleCancel() {
  internalOpen.value = false
  emits('cancel')
}

useExposeWidgetMethods({
  open: async () => {
    internalOpen.value = true
    await nextTick()
    return true
  },
  close: () => {
    internalOpen.value = false
    return false
  },
  toggle: async () => {
    internalOpen.value = !internalOpen.value
    await nextTick()
    return internalOpen.value
  },
})
</script>
