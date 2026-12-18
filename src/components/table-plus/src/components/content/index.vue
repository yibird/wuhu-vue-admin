<template>
  <div
    class="min-w-0"
    :class="{ 'min-h-0 flex-1 overflow-auto': isFullscreen }"
  >
    <a-table
      :columns="columns"
      :data-source="dataSource"
      :loading="loading"
      :row-key="rowKey"
      :row-selection="resolvedRowSelection"
      :pagination="resolvedPagination"
      :size="size"
      :bordered="bordered"
      :scroll="scroll"
      :row-class-name="getRowClassName"
    >
      <template v-if="$slots.bodyCell" #bodyCell="slotProps">
        <slot name="bodyCell" v-bind="slotProps" />
      </template>
      <template v-if="$slots.emptyText" #emptyText>
        <slot name="emptyText" />
      </template>
    </a-table>
  </div>
</template>

<script lang="ts" setup>
import type { TablePaginationConfig, TableProps } from 'antdv-next'
import { useContext } from '../../context'

type TablePaginationPlacement = NonNullable<
  TablePaginationConfig['placement']
>[number]

const {
  columns,
  dataSource,
  loading,
  rowKey,
  rowSelection,
  selectionCol,
  showPagination,
  paginationPlacement,
  pagination,
  size,
  bordered,
  scroll,
  isFullscreen,
  getRowClassName,
} = useContext()

const resolvedRowSelection = computed(() => {
  if (!selectionCol.value || !rowSelection.value) return undefined
  const hasLeftFixed = columns.value.some(
    (column) => column.fixed === 'left' || column.fixed === true
  )
  if (!hasLeftFixed || rowSelection.value.fixed !== undefined) {
    return rowSelection.value
  }
  return {
    ...rowSelection.value,
    fixed: true,
  }
})

const resolvedPagination = computed<TableProps['pagination']>(() => {
  if (!showPagination.value) return false

  const base =
    pagination.value && typeof pagination.value === 'object'
      ? pagination.value
      : {}
  const { position, placement, ...rest } = base
  const existing = Array.isArray(placement)
    ? placement
    : Array.isArray(position)
      ? position
      : []
  const topPlacement = existing.find((item) => item.includes('top'))
  const nextPlacement: TablePaginationPlacement[] = topPlacement
    ? [
        topPlacement
          .replace('Left', 'Start')
          .replace('Right', 'End') as TablePaginationPlacement,
        paginationPlacement.value,
      ]
    : [paginationPlacement.value]

  return {
    ...rest,
    placement: nextPlacement,
  }
})
</script>
