<template>
  <div
    class="flex flex-col gap-10"
    :class="fillHeight ? 'min-h-0 flex-1' : undefined"
  >
    <div
      class="flex flex-col gap-10 overflow-y-auto pr-2"
      :class="fillHeight ? 'min-h-0 flex-1' : 'max-h-280'"
    >
      <div
        v-for="row in conditions"
        :key="row.id"
        class="flex items-center gap-6"
      >
        <a-space-compact block class="min-w-0 flex-1">
          <a-select
            :value="row.field"
            placeholder="请选择字段"
            allow-clear
            show-search
            option-filter-prop="label"
            :options="rowFieldOptionsMap.get(row.id)"
            class="w-148 shrink-0"
            @update:value="handleFieldChange(row.id, $event)"
            @open-change="emit('overlayOpenChange', `${row.id}:field`, $event)"
          />

          <a-select
            :value="row.operator"
            placeholder="请选择操作符"
            :disabled="!row.field"
            :options="getOperatorOptions(row.field)"
            class="w-116 shrink-0"
            @update:value="handleOperatorChange(row.id, $event)"
            @open-change="
              emit('overlayOpenChange', `${row.id}:operator`, $event)
            "
          />

          <FilterValueInput
            :field="getFieldMeta(row.field)"
            :operator="row.operator"
            :value="row.value"
            class="min-w-0 flex-1"
            @update:value="handleValueChange(row.id, $event)"
            @overlay-open-change="
              emit('overlayOpenChange', `${row.id}:value`, $event)
            "
            @press-enter="emit('pressEnter')"
          />
        </a-space-compact>

        <div class="flex shrink-0 items-center gap-4">
          <a-tooltip
            :title="
              !row.field
                ? '请先选择字段'
                : row.pinned
                  ? '取消固定到表格顶部'
                  : '固定到表格顶部快捷筛选'
            "
          >
            <button
              type="button"
              class="h-28 w-28 flex items-center justify-center rounded-4 border-none bg-transparent transition-colors"
              :class="
                !row.field
                  ? 'cursor-not-allowed text-muted opacity-45'
                  : row.pinned
                    ? 'cursor-pointer bg-primary/10 text-primary'
                    : 'cursor-pointer text-muted hover:bg-hover hover:text-main'
              "
              :disabled="!row.field"
              aria-label="固定筛选条件"
              @click="togglePin(row.id)"
            >
              <Icon name="i-lucide:pin" :size="15" />
            </button>
          </a-tooltip>

          <button
            type="button"
            class="h-28 w-28 flex cursor-pointer items-center justify-center rounded-4 border-none bg-transparent text-error/75 transition-colors hover:bg-error/10 hover:text-error"
            aria-label="删除筛选条件"
            @click="removeCondition(row.id)"
          >
            <Icon name="i-lucide:circle-minus" :size="16" />
          </button>
        </div>
      </div>
    </div>

    <a-tooltip
      :title="
        canAddCondition ? '' : `最多支持添加 ${maxConditionCount} 条筛选条件`
      "
    >
      <div class="flex-none">
        <a-button
          block
          type="dashed"
          :disabled="!canAddCondition"
          @click="addCondition"
        >
          添加筛选条件（{{ conditions.length }}/{{ maxConditionCount }}）
        </a-button>
      </div>
    </a-tooltip>
  </div>
</template>

<script lang="ts" setup>
import { Icon } from '@/components/icon'
import {
  FILTER_OPERATORS_BY_TYPE,
  createEmptyFilterCondition,
  createNextFilterCondition,
  getDefaultOperatorForType,
  getMaxFilterConditionCount,
  isMultiValueFilterOperator,
  isUnaryFilterOperator,
} from '@/components/table-plus/src/filter'
import FilterValueInput from '../../../filter-value-input.vue'
import type {
  TablePlusFilterCondition,
  TablePlusFilterFieldMeta,
  TablePlusFilterOperator,
} from '@/components/table-plus/src/types'

const props = withDefaults(
  defineProps<{
    /**
     * @desc 可参与筛选的字段列表
     */
    fields: TablePlusFilterFieldMeta[]

    /**
     * @desc 是否撑满父级剩余高度（弹窗内使用，避免外层出现滚动条）
     *
     * @default false
     */
    fillHeight?: boolean
  }>(),
  {
    fillHeight: false,
  }
)

const emit = defineEmits<{
  /**
   * @desc 任意筛选条件发生变更
   */
  mutate: []

  /**
   * @desc 内置下拉或日期弹层显隐变化
   */
  overlayOpenChange: [key: string, open: boolean]

  /**
   * @desc 某条条件行被删除（供外层清理其弹层追踪状态）
   */
  removeRow: [id: string]

  /**
   * @desc 输入框按下回车
   */
  pressEnter: []
}>()

const conditions = defineModel<TablePlusFilterCondition[]>({ required: true })

const fieldMap = computed(
  () => new Map(props.fields.map((field) => [field.key, field]))
)

const maxConditionCount = computed(() =>
  getMaxFilterConditionCount(props.fields.length)
)

const canAddCondition = computed(
  () => conditions.value.length < maxConditionCount.value
)

const rowFieldOptionsMap = computed(() => {
  const map = new Map<
    string,
    { label: string; value: string; disabled: boolean }[]
  >()
  for (const row of conditions.value) {
    const usedByOthers = new Set(
      conditions.value
        .filter((item) => item.id !== row.id && item.field)
        .map((item) => item.field!)
    )
    map.set(
      row.id,
      props.fields.map((field) => ({
        label: field.label,
        value: field.key,
        disabled: usedByOthers.has(field.key),
      }))
    )
  }
  return map
})

function getFieldMeta(
  fieldKey: string | undefined
): TablePlusFilterFieldMeta | undefined {
  return fieldKey ? fieldMap.value.get(fieldKey) : undefined
}

function getOperatorOptions(fieldKey: string | undefined) {
  const meta = getFieldMeta(fieldKey)
  if (!meta) return []
  return [...FILTER_OPERATORS_BY_TYPE[meta.type]]
}

function handleFieldChange(id: string, next: unknown) {
  const nextField = typeof next === 'string' && next ? next : undefined
  if (
    nextField &&
    conditions.value.some((row) => row.id !== id && row.field === nextField)
  ) {
    return
  }

  const meta = getFieldMeta(nextField)
  conditions.value = conditions.value.map((row) => {
    if (row.id !== id) return row
    if (!nextField || !meta) {
      return {
        ...row,
        field: undefined,
        operator: undefined,
        value: undefined,
        pinned: false,
      }
    }
    return {
      ...row,
      field: nextField,
      operator: getDefaultOperatorForType(meta.type),
      value: undefined,
    }
  })
  emit('mutate')
}

function handleOperatorChange(id: string, next: unknown) {
  const nextOperator =
    typeof next === 'string' && next
      ? (next as TablePlusFilterOperator)
      : undefined

  conditions.value = conditions.value.map((row) => {
    if (row.id !== id) return row
    if (!nextOperator || isUnaryFilterOperator(nextOperator)) {
      return { ...row, operator: nextOperator, value: undefined }
    }

    const wasMulti = isMultiValueFilterOperator(row.operator)
    const isMulti = isMultiValueFilterOperator(nextOperator)
    let nextValue = row.value

    if (wasMulti && !isMulti) {
      nextValue = Array.isArray(row.value) ? row.value[0] : row.value
    } else if (!wasMulti && isMulti) {
      nextValue =
        row.value !== undefined && row.value !== ''
          ? Array.isArray(row.value)
            ? row.value
            : [row.value]
          : undefined
    }

    return {
      ...row,
      operator: nextOperator,
      value: nextValue,
    }
  })
  emit('mutate')
}

function handleValueChange(
  id: string,
  value: TablePlusFilterCondition['value']
) {
  conditions.value = conditions.value.map((row) =>
    row.id === id ? { ...row, value } : row
  )
  emit('mutate')
}

function togglePin(id: string) {
  conditions.value = conditions.value.map((row) =>
    row.id === id && row.field ? { ...row, pinned: !row.pinned } : row
  )
  emit('mutate')
}

function addCondition() {
  if (!canAddCondition.value) return
  conditions.value = [
    ...conditions.value,
    createNextFilterCondition(props.fields, conditions.value),
  ]
  emit('mutate')
}

function removeCondition(id: string) {
  emit('removeRow', id)
  if (conditions.value.length <= 1) {
    conditions.value = [createEmptyFilterCondition()]
  } else {
    conditions.value = conditions.value.filter((row) => row.id !== id)
  }
  emit('mutate')
}
</script>
