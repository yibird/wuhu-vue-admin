<template>
  <div class="w-260 flex flex-col gap-12 p-2">
    <div class="flex items-center justify-between gap-12">
      <span class="shrink-0 text-sm text-main">表格尺寸</span>
      <a-segmented v-model:value="size" block :options="sizeOptions" />
    </div>
    <div class="flex items-center justify-between">
      <span class="text-sm text-main">选择列</span>
      <a-switch v-model:checked="selectionCol" />
    </div>
    <div class="flex items-center justify-between">
      <span class="text-sm text-main">序号列</span>
      <a-switch v-model:checked="indexCol" />
    </div>
    <div class="flex items-center justify-between">
      <span class="text-sm text-main">斑马纹</span>
      <a-switch v-model:checked="striped" />
    </div>
    <div class="flex items-center justify-between">
      <span class="text-sm text-main">分页</span>
      <a-switch v-model:checked="showPagination" />
    </div>
    <div class="flex items-center justify-between gap-12">
      <span
        class="shrink-0 text-sm transition-colors"
        :class="showPagination ? 'text-main' : 'text-muted'"
      >
        分页位置
      </span>
      <a-segmented
        v-model:value="paginationPlacement"
        block
        :disabled="!showPagination"
        :options="paginationPlacementOptions"
      />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { useContext } from '@/components/table-plus/src/context'
import type {
  TablePlusPaginationPlacement,
  TablePlusSize,
} from '@/components/table-plus/src/types'

const {
  size,
  selectionCol,
  indexCol,
  striped,
  showPagination,
  paginationPlacement,
} = useContext()

const sizeOptions: Array<{ label: string; value: TablePlusSize }> = [
  { label: '紧凑', value: 'small' },
  { label: '默认', value: 'middle' },
  { label: '宽松', value: 'large' },
]

const paginationPlacementOptions: Array<{
  label: string
  value: TablePlusPaginationPlacement
}> = [
  { label: '左侧', value: 'bottomStart' },
  { label: '居中', value: 'bottomCenter' },
  { label: '右侧', value: 'bottomEnd' },
]
</script>
