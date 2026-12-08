<template>
  <div
    class="mb-10 flex items-center justify-between gap-8 b-b-1-secondary pb-8"
  >
    <div class="min-w-0 flex items-center gap-7">
      <span class="h-14 w-3 shrink-0 rounded-full bg-primary" />
      <input
        v-if="isEditingLabel"
        ref="inputRef"
        type="text"
        data-inline-editor
        class="h-22 max-w-full w-180 rounded-4 b-1-primary bg-container px-5 text-13px text-main font-700 leading-20px outline-none ring-2 ring-primary/14"
        :value="draftLabel"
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
      <strong
        v-else
        class="truncate text-13px text-main font-700"
        @dblclick.stop="emits('start-label-edit')"
      >
        {{ node.label || '分组区块' }}
      </strong>
      <span
        v-if="node.componentProps.subtitle"
        class="truncate text-11px text-secondary"
      >
        {{ node.componentProps.subtitle }}
      </span>
    </div>
    <Icon
      v-if="node.componentProps.collapsible"
      name="i-lucide:chevron-down"
      :size="14"
      class="shrink-0 text-muted"
    />
  </div>

  <div
    :ref="bindDropzoneRef"
    :data-container-dropzone="node.id"
    class="section-dropzone relative min-h-72 rounded-7 px-8 pb-10 transition-colors"
    :class="[
      node.children?.length ? 'pt-42' : 'pt-10',
      isInvalidDropInside
        ? 'b-dashed-1-error bg-error/6'
        : isDropInside
          ? 'b-dashed-1-primary bg-primary/8'
          : 'b-dashed-1-secondary bg-page/45',
    ]"
  >
    <div
      v-if="isInvalidDropInside"
      class="pointer-events-none absolute right-8 top-6 z-20 flex items-center gap-4 rounded-5 bg-error px-8 py-2 text-11px text-white font-500"
    >
      <Icon name="i-lucide:ban" :size="12" />
      <span>暂不支持放入该组件</span>
    </div>

    <div
      v-if="!node.children?.length"
      class="h-64 flex flex-col items-center justify-center gap-4 text-12px transition-colors"
      :class="
        isInvalidDropInside
          ? 'text-error'
          : isDropInside
            ? 'text-primary'
            : 'text-muted'
      "
    >
      <Icon
        :name="isInvalidDropInside ? 'i-lucide:ban' : 'i-lucide:plus-circle'"
        :size="16"
      />
      <span>
        {{
          isInvalidDropInside
            ? '该组件无法嵌套放入此分组'
            : '拖拽左侧组件到此分组内'
        }}
      </span>
    </div>
    <div
      v-else
      class="grid items-start"
      :class="viewport === 'mobile' ? 'grid-cols-1' : 'grid-cols-24'"
      :style="
        viewport === 'mobile'
          ? { rowGap: '16px' }
          : { marginInline: `${-formConfig.gutter / 2}px`, rowGap: '18px' }
      "
    >
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, useTemplateRef, watch } from 'vue'
import type { ComponentPublicInstance } from 'vue'
import { Icon } from '@/components/icon'
import type {
  FormLayoutConfig,
  FormNodeSchema,
} from '@/components/approval-designer'

const props = defineProps<{
  /**
   * @desc 分组节点 Schema
   */
  node: FormNodeSchema
  /**
   * @desc 当前画布设备视图
   */
  viewport: 'desktop' | 'tablet' | 'mobile' | 'custom'
  /**
   * @desc 表单全局布局配置
   */
  formConfig: FormLayoutConfig
  /**
   * @desc 拖拽悬停命中当前容器
   */
  isDropInside: boolean
  /**
   * @desc 拖拽悬停但组件不允许放入当前容器
   */
  isInvalidDropInside: boolean
  /**
   * @desc 是否正在行内编辑标题
   */
  isEditingLabel: boolean
  /**
   * @desc 标题编辑草稿
   */
  draftLabel: string
  /**
   * @desc 回传容器投放区 DOM 引用给 dnd-kit useDroppable
   */
  setDropzoneEl: (el: HTMLElement | null) => void
}>()

const emits = defineEmits<{
  'update:draft-label': [value: string]
  'start-label-edit': []
  'commit-label-edit': []
  'cancel-label-edit': []
}>()

const inputRef = useTemplateRef<HTMLInputElement>('inputRef')

function bindDropzoneRef(el: Element | ComponentPublicInstance | null) {
  props.setDropzoneEl(el instanceof HTMLElement ? el : null)
}

watch(
  () => props.isEditingLabel,
  (editing) => {
    if (!editing) return
    nextTick(() => {
      inputRef.value?.focus()
      inputRef.value?.select()
    })
  }
)
</script>
