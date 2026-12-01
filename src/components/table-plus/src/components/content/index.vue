<template>
  <div class="min-w-0">
    <a-table
      :columns="columns"
      :data-source="dataSource"
      :loading="loading"
      :row-key="rowKey"
      :row-selection="resolvedRowSelection"
      :pagination="pagination"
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
import { useContext } from '../../context'

const {
  columns,
  dataSource,
  loading,
  rowKey,
  rowSelection,
  selectionCol,
  pagination,
  size,
  bordered,
  scroll,
  getRowClassName,
} = useContext()

const resolvedRowSelection = computed(() =>
  selectionCol.value ? rowSelection.value : undefined
)
</script>
