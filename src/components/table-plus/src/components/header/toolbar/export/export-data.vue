<template>
  <a-modal
    v-model:open="open"
    title="导出数据"
    :width="720"
    ok-text="导出"
    cancel-text="取消"
    destroy-on-hidden
    :ok-button-props="{ disabled: selectedColumns.length === 0 }"
    @ok="handleExport"
  >
    <div class="grid gap-16">
      <ColumnPicker v-model="selectedColumns" :columns="columnMetas" />

      <div class="grid grid-cols-2 gap-12">
        <div>
          <div class="mb-6 text-xs text-secondary">文件格式</div>
          <a-select
            v-model:value="format"
            class="w-full"
            :options="formatOptions"
          />
        </div>
        <div>
          <div class="mb-6 text-xs text-secondary">文件名</div>
          <a-input v-model:value="filename" />
        </div>
      </div>

      <div>
        <div class="mb-6 text-xs text-secondary">导出模板</div>
        <a-select
          v-model:value="template"
          class="w-full"
          :options="templateOptions"
        />
      </div>
    </div>
  </a-modal>
</template>

<script lang="ts" setup>
import ColumnPicker from '../column-picker.vue'
import { useContext } from '@/components/table-plus/src/context'

const { columnMetas } = useContext()

const open = defineModel<boolean>('open', { required: true })
const selectedColumns = ref<string[]>([])
const format = ref('xlsx')
const filename = ref('数据导出')
const template = ref('default')

const formatOptions = [
  { label: 'Excel (.xlsx)', value: 'xlsx' },
  { label: 'CSV (.csv)', value: 'csv' },
  { label: 'JSON (.json)', value: 'json' },
]

const templateOptions = [
  { label: '默认模板', value: 'default' },
  { label: '仅当前页', value: 'current' },
  { label: '自定义模板', value: 'custom' },
]

watch(
  open,
  (value) => {
    if (!value) return

    selectedColumns.value = columnMetas.value.map((column) => column.key)
  },
  { immediate: true }
)

function handleExport() {
  open.value = false
}
</script>
