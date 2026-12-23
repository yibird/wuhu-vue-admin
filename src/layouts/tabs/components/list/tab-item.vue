<template>
  <a-dropdown
    :trigger="CONTEXT_TRIGGERS"
    :menu="dropdownMenu"
    placement="bottomLeft"
    @menu-click="onSelect"
  >
    <div
      data-testid="tab-item"
      :class="[
        'tab-item',
        { 'tab-item-active': active, 'tab-item-fixed': item.pin },
      ]"
      :aria-selected="active"
      :index="index"
      role="tab"
      tabindex="0"
      @click="onClick"
      @keydown.enter.prevent="onClick"
      @keydown.space.prevent="onClick"
    >
      <span class="tab-item__icon" v-if="showTabIcon">
        <Icon v-if="item.icon" :name="item.icon" :size="16" />
      </span>
      <span class="tab-item__title">{{ item?.title }}</span>
      <TabPin :pin="item.pin" @toggle="onTogglePin" />
      <TabClose :pin="item.pin" @close="onClose" />
    </div>
  </a-dropdown>
</template>

<script lang="ts" setup>
import { EmitEvent } from '../constant'
import { getOptions } from './options'
import TabPin from './tab-pin.vue'
import TabClose from './tab-close.vue'
import type { TabItemEmits, TabItemProps } from '../types'

const CONTEXT_TRIGGERS: ('contextmenu' | 'click' | 'hover')[] = ['contextmenu']

const {
  index = 0,
  active = false,
  item,
  showIcon = false,
} = defineProps<TabItemProps>()
const emits = defineEmits<TabItemEmits>()

const showTabIcon = computed(() => showIcon && item.icon)
const dropdownMenu = computed(() => ({ items: getOptions(item) }))

const onClick = () => {
  emits(EmitEvent.CHANGE, item, index)
}

const onTogglePin = () => {
  emits(EmitEvent.TOGGLE_PIN, item, !item.pin)
}
const onClose = () => {
  if (item.pin) return
  emits(EmitEvent.CLOSE, item, index)
}

const onSelect = ({ key }: { key: string }) => {
  switch (key) {
    case EmitEvent.REFRESH:
      emits(EmitEvent.REFRESH, item)
      break
    case EmitEvent.CLOSE_CURRENT:
      if (item.pin) return
      emits(EmitEvent.CLOSE_CURRENT, item)
      break
    case EmitEvent.CLOSE_LEFT:
      emits(EmitEvent.CLOSE_LEFT, item)
      break
    case EmitEvent.CLOSE_RIGHT:
      emits(EmitEvent.CLOSE_RIGHT, item)
      break
    case EmitEvent.CLOSE_OTHER:
      emits(EmitEvent.CLOSE_OTHER, item)
      break
    case EmitEvent.CLOSE_ALL:
      emits(EmitEvent.CLOSE_ALL)
      break
    case EmitEvent.COLLECT:
      emits(EmitEvent.COLLECT, index)
      break
    case EmitEvent.TOGGLE_PIN:
      emits(EmitEvent.TOGGLE_PIN, item, !item.pin)
      break
  }
}
</script>
