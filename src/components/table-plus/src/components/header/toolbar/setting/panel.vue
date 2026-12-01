<template>
  <div class="w-260 flex flex-col gap-12 p-2">
    <div class="flex items-center justify-between">
      <span class="text-sm text-main">表格尺寸</span>
      <a-segmented v-model:value="size" block :options="sizeOptions" />
    </div>
    <div class="flex items-center justify-between">
      <span class="text-sm text-main">斑马纹</span>
      <a-switch v-model:checked="striped" />
    </div>
    <div class="flex items-center justify-between">
      <span class="text-sm text-main">序号列</span>
      <a-switch v-model:checked="indexCol" />
    </div>
    <div class="flex items-center justify-between">
      <span class="text-sm text-main">选择列</span>
      <a-switch v-model:checked="selectionCol" />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { useContext } from '@/components/table-plus/src/context'
import type { TablePlusSize } from '@/components/table-plus/src/types'

const { size, striped, indexCol, selectionCol } = useContext()

const sizeOptions: Array<{ label: string; value: TablePlusSize }> = [
  { label: '紧凑', value: 'small' },
  { label: '默认', value: 'middle' },
  { label: '宽松', value: 'large' },
]
</script>
