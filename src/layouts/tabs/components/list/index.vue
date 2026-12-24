<template>
  <DragDropProvider @drag-end="handleDragEnd">
    <MotionGroup
      animation="slide-left"
      direction="horizontal"
      :duration="200"
      :spring="false"
      class="layout-tabs-list__wrapper"
    >
      <DraggableItem
        v-for="(item, index) in items"
        :key="item.key"
        :disabled="item.pin ? PINNED_DRAG_DISABLED : UNPINNED_DRAG_DISABLED"
        :id="item.key"
        :index="index"
        accept="layout-tab"
        class="tab-item-wrapper"
        :data-tab-key="item.key"
        type="layout-tab"
      >
        <TabItem
          :index="index"
          :active="item.key === activeKey"
          :item="item"
          :showIcon="showIcon"
          @change="handleChange"
          @close="handleClose"
          @refresh="handleRefresh"
          @close-current="handleCloseCurrent"
          @close-left="handleCloseLeft"
          @close-right="handleCloseRight"
          @close-other="handleCloseOther"
          @close-all="handleCloseAll"
          @collect="handleCollect"
          @toggle-pin="handleTogglePin"
        />
      </DraggableItem>
    </MotionGroup>
  </DragDropProvider>
</template>
<script lang="ts" setup>
import { MotionGroup } from '@wuhu-vue-ui/motion-group'
import { DragDropProvider } from '@dnd-kit/vue'
import { arrayMove } from '@dnd-kit/helpers'
import { isSortable } from '@dnd-kit/vue/sortable'
import { DraggableItem } from '@/components/draggable'
import TabItem from './tab-item.vue'

import type { TabListEmits, TabListProps } from '../types'
import type { DragEndEvent } from '@dnd-kit/vue'
import type { ITab } from '#/config'

const PINNED_DRAG_DISABLED = { draggable: true } as const
const UNPINNED_DRAG_DISABLED = { draggable: false } as const

const { activeKey, showIcon } = defineProps<TabListProps>()

const emits = defineEmits<TabListEmits>()

const items = defineModel<ITab[]>('items')

const handleChange = (tab: ITab, idx: number) => emits('change', tab, idx)
const handleClose = (tab: ITab, idx: number) => emits('close', tab, idx)
const handleRefresh = (tab: ITab) => emits('refresh', tab)
const handleCloseCurrent = (tab: ITab) => emits('closeCurrent', tab)
const handleCloseLeft = (tab: ITab) => emits('closeLeft', tab)
const handleCloseRight = (tab: ITab) => emits('closeRight', tab)
const handleCloseOther = (tab: ITab) => emits('closeOther', tab)
const handleCloseAll = () => emits('closeAll')
const handleCollect = (idx: number) => emits('collect', idx)
const handleTogglePin = (tab: ITab, pin: boolean) =>
  emits('togglePin', tab, pin)

function handleDragEnd(e: DragEndEvent) {
  const currentItems = items.value ?? []
  const source = e.operation.source
  if (e.canceled || !source || !isSortable(source)) return
  const nextItems = arrayMove(currentItems, source.initialIndex, source.index)
  if (nextItems === currentItems) return
  items.value = nextItems
  const sourceId = e.operation.source?.id
  const tab = nextItems.find((item) => item.key === sourceId)
  if (tab) emits('dragEnd', tab)
}
</script>
