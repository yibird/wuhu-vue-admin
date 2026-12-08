<template>
  <div @dblclick.stop="isDesign && emits('start-label-edit')">
    <a-divider
      :class="isDesign ? 'my-6!' : 'my-4!'"
      :dashed="Boolean(node.componentProps.dashed)"
      :title-placement="orientation"
    >
      <input
        v-if="isDesign && isEditingLabel"
        ref="inputRef"
        type="text"
        data-inline-editor
        class="h-22 w-140 rounded-4 b-1-primary bg-container px-5 text-13px text-main leading-20px outline-none ring-2 ring-primary/14"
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
      <span v-else-if="node.label.trim()">
        {{ node.label }}
      </span>
    </a-divider>
  </div>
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
const orientation = computed(
  () =>
    (props.node.componentProps.orientation as 'left' | 'center' | 'right') ||
    'left'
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
