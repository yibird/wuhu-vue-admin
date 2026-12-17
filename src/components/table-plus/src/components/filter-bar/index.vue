<template>
  <div
    class="flex flex-wrap items-center gap-8 b-b-1-muted bg-secondary/40 px-14 py-8"
  >
    <div
      v-for="condition in pinnedFilterConditions"
      :key="condition.id"
      class="flex items-center gap-6 rounded-6 b-1-muted bg-container py-3 pl-8 pr-4"
    >
      <span class="shrink-0 text-xs text-main font-500">
        {{ getFieldLabel(condition.field) }}
      </span>
      <span class="shrink-0 text-xs text-muted">
        {{ getOperatorText(condition) }}
      </span>

      <FilterValueInput
        v-if="!isUnaryFilterOperator(condition.operator)"
        :field="getFieldMeta(condition.field)"
        :operator="condition.operator"
        :value="condition.value"
        size="small"
        class="w-160"
        @update:value="updatePinnedFilterValue(condition.id, $event)"
      />

      <a-tooltip title="取消固定">
        <button
          type="button"
          class="h-22 w-22 flex shrink-0 cursor-pointer items-center justify-center rounded-4 border-none bg-transparent text-muted transition-colors hover:bg-hover hover:text-main"
          aria-label="取消固定筛选条件"
          @click="unpinFilterCondition(condition.id)"
        >
          <Icon name="i-lucide:pin-off" :size="13" />
        </button>
      </a-tooltip>
    </div>

    <a-button
      v-if="activeFilterCount > 0"
      type="link"
      size="small"
      class="ml-auto px-4"
      @click="resetFilters"
    >
      清空筛选
    </a-button>
  </div>
</template>

<script lang="ts" setup>
import { Icon } from '@/components/icon'
import { useContext } from '@/components/table-plus/src/context'
import {
  getFilterOperatorLabel,
  isUnaryFilterOperator,
} from '@/components/table-plus/src/filter'
import FilterValueInput from '../filter-value-input.vue'
import type {
  TablePlusFilterCondition,
  TablePlusFilterFieldMeta,
} from '@/components/table-plus/src/types'

const {
  filterFields,
  pinnedFilterConditions,
  activeFilterCount,
  updatePinnedFilterValue,
  unpinFilterCondition,
  resetFilters,
} = useContext()

const fieldMap = computed(
  () => new Map(filterFields.value.map((field) => [field.key, field]))
)

function getFieldMeta(
  fieldKey: string | undefined
): TablePlusFilterFieldMeta | undefined {
  return fieldKey ? fieldMap.value.get(fieldKey) : undefined
}

function getFieldLabel(fieldKey: string | undefined): string {
  return getFieldMeta(fieldKey)?.label ?? fieldKey ?? ''
}

function getOperatorText(condition: TablePlusFilterCondition): string {
  return getFilterOperatorLabel(
    condition.operator,
    getFieldMeta(condition.field)?.type
  )
}
</script>
