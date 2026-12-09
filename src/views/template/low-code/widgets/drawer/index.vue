<template>
  <div
    v-if="isDesignMode"
    class="w-full overflow-hidden rounded-10 border-1 border-dashed border-info/45 bg-container shadow-sm"
  >
    <div
      class="flex items-center justify-between gap-8 border-0 b-b-1-secondary bg-info/6 px-14 py-9"
    >
      <span class="flex items-center gap-6 text-13px text-main font-600">
        <Icon name="i-lucide:panel-right-open" :size="14" class="text-info" />
        {{ title || '抽屉容器' }}
      </span>
      <span class="rounded-4 bg-info/12 px-6 py-1 text-10px text-info font-500">
        抽屉 ({{ placement }}) · open / close
      </span>
    </div>
    <div class="min-h-64px p-14">
      <slot />
    </div>
  </div>

  <a-drawer
    v-else
    :open="internalOpen"
    :title="title"
    :placement="placement"
    :width="width"
    :mask-closable="maskClosable"
    :force-render="true"
    @close="handleClose"
  >
    <slot />
  </a-drawer>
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
    placement?: 'right' | 'left' | 'top' | 'bottom'
    width?: number
    maskClosable?: boolean
  }>(),
  {
    title: '抽屉详情',
    open: false,
    placement: 'right',
    width: 520,
    maskClosable: true,
  }
)

const emits = defineEmits<{
  close: []
}>()

const { isDesignMode } = useWidgetContext()
const internalOpen = shallowRef(props.open)

watch(
  () => props.open,
  (val) => {
    internalOpen.value = val
  }
)

function handleClose() {
  internalOpen.value = false
  emits('close')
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
