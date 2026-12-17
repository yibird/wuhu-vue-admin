<template>
  <div class="min-w-0">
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
  getRowClassName,
} = useContext()

const resolvedRowSelection = computed(() =>
  selectionCol.value ? rowSelection.value : undefined
)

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
