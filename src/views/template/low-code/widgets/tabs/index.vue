<template>
  <a-tabs
    v-bind="$attrs"
    :active-key="resolvedActiveKey"
    :type="type"
    :size="size"
    @change="handleChange"
  >
    <a-tab-pane
      v-for="item in normalizedItems"
      :key="item.value"
      :tab="item.label"
    >
      <slot v-if="item.value === resolvedActiveKey" />
    </a-tab-pane>
  </a-tabs>
</template>

<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { isNullish } from '@/utils/is'
import { useExposeWidgetMethods } from '../../config/sdk'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    items?: { label: string; value: string }[]
    activeKey?: string
    type?: 'line' | 'card'
    size?: 'small' | 'middle' | 'large'
  }>(),
  {
    items: () => [
      { label: '概览', value: 'tab1' },
      { label: '明细', value: 'tab2' },
      { label: '设置', value: 'tab3' },
    ],
    activeKey: '',
    type: 'line',
    size: 'middle',
  }
)

const emits = defineEmits<{
  change: [key: string]
}>()

const currentKey = shallowRef(
  props.activeKey || props.items?.[0]?.value || 'tab1'
)

watch(
  () => props.activeKey,
  (val) => {
    if (val) currentKey.value = val
  }
)

const normalizedItems = computed(() =>
  props.items?.length ? props.items : [{ label: '标签一', value: 'tab1' }]
)

const resolvedActiveKey = computed(() =>
  normalizedItems.value.some((item) => item.value === currentKey.value)
    ? currentKey.value
    : normalizedItems.value[0].value
)

function handleChange(key: string | number) {
  const next = String(key)
  currentKey.value = next
  emits('change', next)
}

useExposeWidgetMethods({
  setActiveKey: (key) => {
    if (!isNullish(key)) {
      currentKey.value = String(key)
    }
  },
})
</script>
