<template>
  <div
    class="w-icon-picker-trigger relative inline-flex w-full min-w-0 items-center"
  >
    <button
      ref="triggerRef"
      type="button"
      class="w-icon-picker-trigger__button box-border inline-flex w-full min-w-0 cursor-pointer items-center justify-between gap-8 rounded-6 b-1-secondary bg-container px-11 text-left text-sm text-main transition-colors hover:border-primary disabled:cursor-not-allowed"
      :class="{
        'h-24 text-xs': size === 'small',
        'h-32': size === 'middle',
        'h-40 text-md': size === 'large',
        'pr-56': allowClear && selectedOption && !disabled,
        'w-icon-picker-trigger__button--disabled': disabled,
      }"
      :disabled="disabled"
      :aria-controls="dialogId"
      :aria-expanded="modelOpen"
      :aria-label="accessibleTriggerLabel"
      aria-haspopup="dialog"
      @click="updateOpen(true)"
    >
      <span class="flex min-w-0 flex-1 items-center gap-8">
        <Preview
          v-if="selectedOption"
          :name="selectedOption.value"
          :size="iconSize"
          class="shrink-0 text-main"
        />
        <span
          :class="selectedOption ? 'text-main' : 'text-placeholder'"
          class="min-w-0 truncate"
        >
          {{ selectedOption?.label ?? placeholder }}
        </span>
      </span>
      <Icon
        name="i-lucide:chevrons-up-down"
        :size="14"
        class="shrink-0 text-muted"
      />
    </button>
    <button
      v-if="allowClear && selectedOption && !disabled"
      type="button"
      class="w-icon-picker-clear absolute right-28 top-1/2 z-1 inline-flex size-20 -translate-y-1/2 items-center justify-center rounded-4 border-0 bg-transparent p-0 text-muted hover:(bg-hover text-main)"
      :aria-label="clearText"
      :title="clearText"
      @click="handleClear"
    >
      <Icon name="i-lucide:x" :size="14" />
    </button>
  </div>

  <a-modal
    :id="dialogId"
    centered
    :footer="null"
    :title="title"
    :width="modalWidth"
    destroy-on-hidden
    :styles="{ body: { padding: '0' } }"
    :after-close="handleAfterClose"
    v-model:open="modelOpen"
  >
    <div
      class="w-icon-picker-panel min-w-0 p-12 sm:p-20"
      :class="{ 'w-icon-picker-panel--no-sidebar': !showCategories }"
    >
      <div class="mb-14 flex min-w-0 items-center gap-10">
        <a-input
          class="min-w-0 flex-1"
          :allow-clear="true"
          :placeholder="searchPlaceholder"
          :value="searchValue"
          @update:value="emitSearch"
        >
          <template #prefix>
            <Icon name="i-lucide:search" :size="16" class="text-muted" />
          </template>
        </a-input>
        <a-button
          v-if="allowClear"
          class="shrink-0"
          :disabled="!selectedOption"
          @click="clearIcon"
        >
          {{ clearText }}
        </a-button>
      </div>

      <WuhuIconPicker
        :columns="gridColumns"
        :disabled="disabled"
        :empty-text="emptyText"
        :height="gridMaxHeight"
        :items="groups"
        :overscan="virtualOverscan"
        :show-search="false"
        :value="value ?? null"
        @select="handleSelect"
      />
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import {
  IconPicker as WuhuIconPicker,
  type IconPickerItem,
} from '@wuhu-vue-ui/icon-picker'
import { Preview } from './components'
import { useIconOptions, useIconPickerGroups } from './hooks'
import type { IconOptionEmits, IconPickerProps } from './types'

type IconPickerBaseProps = Omit<IconPickerProps, 'open'>

const props = withDefaults(defineProps<IconPickerBaseProps>(), {
  allowClear: true,
  clearText: 'Clear icon',
  disabled: false,
  emptyText: 'No icons found',
  gridColumns: 7,
  iconSize: 20,
  maxVisible: 0,
  placeholder: 'Select icon',
  popupMaxHeight: 420,
  searchPlaceholder: 'Search icons',
  showCategories: true,
  size: 'middle',
  title: 'Select icon',
  virtualOverscan: 4,
  width: 760,
})

const emits = defineEmits<IconOptionEmits>()
const modelOpen = defineModel<boolean>('open', { default: false })
const dialogId = `icon-picker-${useId()}`
const triggerRef = useTemplateRef<HTMLButtonElement>('triggerRef')

const {
  filteredOptions,
  searchValue,
  selectedOption,
  clearIcon,
  emitSearch,
  resetSearch,
  selectIcon,
} = useIconOptions(props, emits)

const { groups, optionMap } = useIconPickerGroups(
  filteredOptions,
  () => props.iconSize + 2
)

const updateOpen = (open: boolean) => {
  if (props.disabled && open) return
  modelOpen.value = open
}

const modalWidth = computed(() => {
  if (typeof props.width === 'number') {
    return `min(${props.width}px, calc(100vw - 24px))`
  }

  return props.width
})

const accessibleTriggerLabel = computed(
  () =>
    props.triggerLabel ||
    `${props.title}: ${selectedOption.value?.label ?? props.placeholder}`
)

const gridMaxHeight = computed(() => Math.max(160, props.popupMaxHeight))

const handleSelect = (item: IconPickerItem) => {
  const option = optionMap.value.get(item.key)
  if (!option) return
  selectIcon(option)
  updateOpen(false)
}

const handleClear = (event: MouseEvent) => {
  event.stopPropagation()
  clearIcon()
}

const restoreTriggerFocus = () => {
  triggerRef.value?.focus()
}

const handleAfterClose = () => {
  resetSearch()
  restoreTriggerFocus()
}
</script>

<style scoped>
.w-icon-picker-trigger__button {
  outline: none;
}

.w-icon-picker-trigger__button--disabled {
  color: rgb(var(--w-text-disabled));
  cursor: not-allowed;
  background: rgb(var(--w-bg-disabled));
}

.w-icon-picker-trigger__button:focus-visible {
  border-color: rgb(var(--w-color-primary));
  box-shadow: var(--w-shadow-focus);
}

.w-icon-picker-panel--no-sidebar :deep(.w-icon-picker__sidebar) {
  display: none;
}
</style>
