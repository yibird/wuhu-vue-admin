<template>
  <a-alert
    :type="alertType"
    :description="String(node.componentProps.content || '')"
    :show-icon="node.componentProps.showIcon !== false"
  >
    <template #title>
      <input
        v-if="isDesign && isEditingLabel"
        ref="inputRef"
        type="text"
        data-inline-editor
        class="h-22 max-w-full w-200 rounded-4 b-1-primary bg-container px-5 text-13px text-main font-600 leading-20px outline-none ring-2 ring-primary/14"
        :value="draftLabel ?? ''"
        @input="
          emits('update:draft-label', ($event.target as HTMLInputElement).value)
        "
        @pointerdown.stop
        @click.stop
        @dblclick.stop
        @keydown.enter.prevent="emits('commit-label-edit')"
        @keydown.esc.prevent="emits('cancel-label-edit')"
        @blur="emits('commit-label-edit')"
      />
      <span v-else @dblclick.stop="isDesign && emits('start-label-edit')">
        {{ node.label || '提示说明' }}
      </span>
    </template>
  </a-alert>
</template>

<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import type { WidgetRenderProps } from '../types'

const props = defineProps<WidgetRenderProps>()

const emits = defineEmits<{
  'update:draft-label': [value: string]
  'start-label-edit': []
  'commit-label-edit': []
  'cancel-label-edit': []
}>()

const inputRef = useTemplateRef<HTMLInputElement>('inputRef')
const isDesign = computed(() => props.mode === 'design')
const alertType = computed(
  () =>
    (props.node.componentProps.alertType as
      | 'info'
      | 'success'
      | 'warning'
      | 'error') || 'info'
)

watch(
  () => props.isEditingLabel,
  (editing) => {
    if (!editing || !isDesign.value) return
    nextTick(() => {
      inputRef.value?.focus()
      inputRef.value?.select()
    })
  }
)
</script>
