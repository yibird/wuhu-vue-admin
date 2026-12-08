<template>
  <div class="mb-8 flex items-center justify-between gap-8">
    <div class="min-w-0 flex items-center gap-6">
      <Icon name="i-lucide:table-2" :size="15" class="shrink-0 text-primary" />
      <input
        v-if="isEditingLabel"
        ref="inputRef"
        type="text"
        data-inline-editor
        class="h-22 max-w-full w-180 rounded-4 b-1-primary bg-container px-5 text-13px text-main font-600 leading-20px outline-none ring-2 ring-primary/14"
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
        class="truncate text-13px text-main font-600"
        @dblclick.stop="emits('start-label-edit')"
      >
        <span v-if="node.validation?.required" class="mr-2 text-error">*</span>
        {{ node.label || '明细子表' }}
      </strong>
      <span
        class="shrink-0 rounded-4 bg-fill px-6 py-1 text-10px text-secondary"
      >
        {{ node.children?.length ?? 0 }} 列
      </span>
    </div>
    <span
      v-if="node.componentProps.showSummary"
      class="shrink-0 text-11px text-muted"
    >
      支持合计行
    </span>
  </div>

  <div
    :ref="bindDropzoneRef"
    :data-container-dropzone="node.id"
    class="subform-dropzone relative rounded-7 px-8 pb-8 transition-colors"
    :class="[
      node.children?.length ? 'pt-42' : 'pt-8',
      isInvalidDropInside
        ? 'b-dashed-1-error bg-error/6'
        : isDropInside
          ? 'b-dashed-1-primary bg-primary/8'
          : 'b-1-secondary bg-page/55',
    ]"
  >
    <div
      v-if="isInvalidDropInside"
      class="pointer-events-none absolute right-8 top-6 z-20 flex items-center gap-4 rounded-5 bg-error px-8 py-2 text-11px text-white font-500"
    >
      <Icon name="i-lucide:ban" :size="12" />
      <span>明细子表暂不支持该组件</span>
    </div>

    <div
      v-if="!node.children?.length"
      class="flex flex-col items-center justify-center gap-8 py-14 text-12px transition-colors"
      :class="
        isInvalidDropInside
          ? 'text-error'
          : isDropInside
            ? 'text-primary'
            : 'text-muted'
      "
    >
      <div class="flex items-center gap-6">
        <Icon
          :name="isInvalidDropInside ? 'i-lucide:ban' : 'i-lucide:columns-3'"
          :size="16"
        />
        <span>
          {{
            isInvalidDropInside
              ? '明细子表仅支持文本、数字、金额、日期、下拉、人员、部门、开关'
              : '拖入字段作为明细列，或快捷添加常用列'
          }}
        </span>
      </div>
      <div
        v-if="!isInvalidDropInside"
        class="flex flex-wrap items-center justify-center gap-6"
      >
        <button
          v-for="preset in SUBFORM_QUICK_COLUMNS"
          :key="preset.type"
          type="button"
          data-quick-action
          class="cursor-pointer rounded-5 b-1-secondary bg-container px-8 py-3 text-11px text-regular transition-colors hover:(border-primary/50 bg-primary/6 text-primary)"
          @pointerdown.stop
          @click.stop="emits('quick-add-column', preset.type, preset.label)"
        >
          + {{ preset.chip }}
        </button>
      </div>
    </div>
    <div
      v-else
      class="grid items-stretch"
      :class="viewport === 'mobile' ? 'grid-cols-1' : 'grid-cols-24'"
      :style="
        viewport === 'mobile'
          ? { rowGap: '10px' }
          : { marginInline: '-4px', rowGap: '10px' }
      "
    >
      <slot />
    </div>

    <div
      class="mt-8 flex items-center justify-center gap-5 rounded-6 b-dashed-1-regular bg-container py-6 text-11px text-primary"
    >
      <Icon name="i-lucide:plus" :size="13" />
      <span>{{ String(node.componentProps.addText || '新增一行') }}</span>
    </div>

    <div
      v-if="node.children?.length && isSelected && !isDraggingAny"
      class="mt-8 flex flex-wrap items-center gap-6 b-t-1-secondary pt-8"
    >
      <span class="text-11px text-muted">快捷添加列：</span>
      <button
        v-for="preset in SUBFORM_QUICK_COLUMNS"
        :key="preset.type"
        type="button"
        data-quick-action
        class="cursor-pointer rounded-5 b-1-secondary bg-container px-7 py-2 text-11px text-regular transition-colors hover:(border-primary/50 bg-primary/6 text-primary)"
        @pointerdown.stop
        @click.stop="emits('quick-add-column', preset.type, preset.label)"
      >
        + {{ preset.chip }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, useTemplateRef, watch } from 'vue'
import type { ComponentPublicInstance } from 'vue'
import { Icon } from '@/components/icon'
import type {
  ApprovalFormFieldType,
  FormNodeSchema,
} from '@/components/approval-designer'

const SUBFORM_QUICK_COLUMNS: readonly {
  type: ApprovalFormFieldType
  chip: string
  label: string
}[] = [
  { type: 'text', chip: '文本列', label: '明细名称' },
  { type: 'money', chip: '金额列', label: '金额' },
  { type: 'number', chip: '数量列', label: '数量' },
  { type: 'date', chip: '日期列', label: '日期' },
  { type: 'select', chip: '下拉列', label: '类型' },
]

const props = defineProps<{
  /**
   * @desc 明细子表节点 Schema
   */
  node: FormNodeSchema
  /**
   * @desc 当前画布设备视图
   */
  viewport: 'desktop' | 'tablet' | 'mobile' | 'custom'
  /**
   * @desc 是否处于选中状态
   */
  isSelected: boolean
  /**
   * @desc 画布是否正在发生任意拖拽
   */
  isDraggingAny: boolean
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
  'quick-add-column': [type: ApprovalFormFieldType, label?: string]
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
