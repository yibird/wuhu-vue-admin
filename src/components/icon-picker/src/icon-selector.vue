<template>
  <a-select
    v-bind="$attrs"
    v-model:value="model"
    class="w-full"
    :allow-clear="allowClear"
    :disabled="disabled"
    :classes="selectClasses"
    :filter-option="false"
    :not-found-content="null"
    :open="modelOpen"
    :options="selectOptions"
    :placeholder="placeholder"
    :popup-match-select-width="false"
    :search-value="searchValue"
    show-search
    :size="size"
    :styles="selectStyles"
    :virtual="false"
    @open-change="handleOpenChange"
    @search="emitSearch"
  >
    <template #prefix>
      <Preview
        v-if="selectedOption"
        :name="selectedOption.value"
        :size="iconSize"
        class="pointer-events-none shrink-0 text-main"
      />
      <Icon
        v-else
        name="i-lucide:search"
        :size="iconSize"
        class="pointer-events-none shrink-0 text-muted"
      />
    </template>

    <template #popupRender>
      <div
        class="w-icon-selector-panel min-w-0 overflow-hidden bg-container"
        :class="{ 'w-icon-selector-panel--no-sidebar': !showCategories }"
        @mousedown.prevent
      >
        <WuhuIconPicker
          :columns="gridColumns"
          :disabled="disabled"
          :empty-text="emptyText"
          :height="popupMaxHeight"
          :items="groups"
          :library-label="title"
          :overscan="virtualOverscan"
          :show-search="false"
          :value="value ?? null"
          @select="handleSelect"
        />
      </div>
    </template>
  </a-select>
</template>

<script setup lang="ts">
import {
  IconPicker as WuhuIconPicker,
  type IconPickerItem,
} from '@wuhu-vue-ui/icon-picker'
import { Preview } from './components'
import { useIconOptions, useIconPickerGroups } from './hooks'
import type { CSSProperties } from 'vue'
import type { SelectProps } from 'antdv-next'
import type { IconOptionEmits, IconSelectorProps } from './types'

type IconSelectorBaseProps = Omit<IconSelectorProps, 'open'>

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<IconSelectorBaseProps>(), {
  allowClear: true,
  disabled: false,
  emptyText: 'No icons found',
  gridColumns: 6,
  iconSize: 18,
  maxVisible: 0,
  placeholder: 'Select icon',
  popupMaxHeight: 420,
  popupWidth: 620,
  searchPlaceholder: 'Search icons',
  showCategories: true,
  size: 'middle',
  title: 'Select icon',
  virtualOverscan: 4,
})

const emits = defineEmits<IconOptionEmits>()
const modelOpen = defineModel<boolean>('open', { default: false })

const {
  filteredOptions,
  normalizedOptions,
  searchValue,
  selectedOption,
  clearIcon,
  emitSearch,
  resetSearch,
  selectIcon,
} = useIconOptions(props, emits)

const { groups, optionMap } = useIconPickerGroups(
  filteredOptions,
  () => props.iconSize + 4
)

const selectOptions = computed<SelectProps['options']>(() => {
  const option = selectedOption.value
  return option
    ? [
        {
          disabled: option.disabled,
          label: option.label,
          value: option.value,
        },
      ]
    : []
})

const selectClasses: NonNullable<SelectProps['classes']> = {
  popup: {
    root: 'w-icon-selector-popup',
  },
}

const popupWidth = computed<CSSProperties['width']>(() => {
  if (typeof props.popupWidth === 'number') {
    return `min(${props.popupWidth}px, calc(100vw - 24px))`
  }
  return props.popupWidth
})

const selectStyles = computed<SelectProps['styles']>(() => ({
  popup: {
    root: {
      padding: 0,
      width: popupWidth.value,
    },
  },
}))

const model = computed<string | undefined>({
  get: () => props.value,
  set: (value) => {
    if (typeof value !== 'string') {
      clearIcon()
      return
    }

    const option = normalizedOptions.value.find((item) => item.value === value)
    if (option) selectIcon(option)
  },
})

function handleOpenChange(open: boolean) {
  modelOpen.value = open
  if (!open) resetSearch()
}

function handleSelect(item: IconPickerItem) {
  const option = optionMap.value.get(item.key)
  if (!option) return
  selectIcon(option)
  modelOpen.value = false
  resetSearch()
}
</script>

<style scoped>
.w-icon-selector-panel :deep(.w-icon-picker) {
  border: 0;
  border-radius: 0;
}

.w-icon-selector-panel :deep(.w-icon-picker__sidebar) {
  width: 156px;
}

.w-icon-selector-panel :deep(.w-icon-picker__sidebar-title) {
  display: none;
}

.w-icon-selector-panel--no-sidebar :deep(.w-icon-picker__sidebar) {
  display: none;
}
</style>
