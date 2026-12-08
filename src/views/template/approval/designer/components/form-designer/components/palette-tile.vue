<template>
  <a-tooltip :title="item.label" :open="isDragging ? false : undefined">
    <button
      ref="tileRef"
      type="button"
      :tabindex="focusable ? 0 : -1"
      class="group w-full flex flex-col cursor-grab select-none items-center justify-center gap-4 rounded-8 b-1-secondary bg-secondary/45 px-4 py-12 text-center text-12px text-regular transition-[border-color,background-color,color,opacity,transform] duration-150 hover:(border-primary/45 bg-primary/6 text-primary) active:(scale-96 cursor-grabbing)"
      :class="{ 'opacity-45': isDragging }"
      @click="emits('add', item)"
    >
      <Icon
        :name="item.icon"
        :size="20"
        class="shrink-0 text-secondary transition-colors group-hover:text-primary"
      />
      <span class="max-w-full truncate leading-16px">
        {{ item.label }}
      </span>
    </button>
  </a-tooltip>
</template>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { useDraggable } from '@dnd-kit/vue'
import { Icon } from '@/components/icon'
import type { FormDndDragData } from '../dnd'
import type { PaletteItem } from '../registry'

const props = withDefaults(
  defineProps<{
    /**
     * @desc 组件库条目定义
     */
    item: PaletteItem
    /**
     * @desc 分组展开时允许键盘聚焦
     * @default true
     */
    focusable?: boolean
  }>(),
  { focusable: true }
)

const emits = defineEmits<{
  add: [item: PaletteItem]
}>()

const tileRef = useTemplateRef<HTMLButtonElement>('tileRef')

const { isDragging } = useDraggable<FormDndDragData>({
  id: computed(() => `palette:${props.item.id}`),
  type: 'palette-item',
  element: tileRef,
  data: computed(() => ({
    kind: 'palette',
    item: props.item,
  })),
})
</script>
