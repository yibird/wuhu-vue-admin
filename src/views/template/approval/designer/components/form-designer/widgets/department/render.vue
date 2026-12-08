<template>
  <a-input
    v-if="isDesign"
    class="pointer-events-none"
    :size="size"
    :value="typeof node.defaultValue === 'string' ? node.defaultValue : ''"
    :placeholder="placeholderText"
    readonly
  >
    <template #prefix>
      <Icon name="i-lucide:building-2" :size="14" class="text-muted" />
    </template>
  </a-input>

  <a-select
    v-else
    class="w-full"
    :size="size"
    :disabled="disabled"
    :allow-clear="node.componentProps.allowClear !== false"
    :mode="node.componentProps.multiple ? 'multiple' : undefined"
    :options="DEMO_DEPARTMENTS"
    :value="value"
    :placeholder="placeholderText"
    @change="(v: unknown) => emits('update:value', v)"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@/components/icon'
import { DEMO_DEPARTMENTS } from '../shared'
import type { WidgetRenderProps } from '../types'

const props = defineProps<WidgetRenderProps>()
const emits = defineEmits<{
  'update:value': [value: unknown]
}>()

const isDesign = computed(() => props.mode === 'design')
const placeholderText = computed(() =>
  typeof props.node.componentProps.placeholder === 'string'
    ? props.node.componentProps.placeholder
    : '请选择部门'
)
</script>
