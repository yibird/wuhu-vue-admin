<template>
  <section
    class="table-plus flex flex-col overflow-hidden rounded-8 b-1-muted bg-container"
  >
    <Header>
      <template v-if="$slots.headerLeft" #headerLeft>
        <slot name="headerLeft" />
      </template>
      <template v-if="$slots.headerRight" #headerRight>
        <slot name="headerRight" />
      </template>
    </Header>

    <Content>
      <template v-if="$slots.bodyCell" #bodyCell="slotProps">
        <slot name="bodyCell" v-bind="slotProps" />
      </template>
      <template v-if="$slots.emptyText" #emptyText>
        <slot name="emptyText" />
      </template>
    </Content>
  </section>
</template>

<script lang="ts" setup generic="T extends Record<string, unknown>">
import { Header, Content } from './components'
import { provideContext } from './context'
import { useColumnPresets } from './hooks'
import type {
  TablePlusColumn,
  TablePlusEmits,
  TablePlusProps,
  TablePlusSize,
  TablePlusSlots,
} from './types'
import type { TableColumnsType, TableColumnType, TableProps } from 'antdv-next'

defineOptions({
  name: 'TablePlus',
})

const props = withDefaults(defineProps<TablePlusProps<T>>(), {
  dataSource: () => [],
  loading: false,
  size: 'middle',
  bordered: false,
  striped: false,
  indexCol: true,
  selectionCol: true,
  showSetting: true,
  showRefresh: true,
  showColumnSetting: true,
  showExport: true,
  showFullscreen: true,
})

const emits = defineEmits<TablePlusEmits>()
defineSlots<TablePlusSlots<T>>()

const hiddenKeys = ref<string[]>([])
const columnOrder = ref<string[]>([])
const currentSize = ref<TablePlusSize>(props.size ?? 'middle')
const currentStriped = ref(props.striped)
const currentIndexCol = ref(props.indexCol)
const currentSelectionCol = ref(props.selectionCol)

const orderedColumns = computed(() => {
  const entries = props.columns.map((column, index) => ({
    key: getColumnKey(column, index),
    label: getColumnLabel(column, index),
    column,
  }))
  const map = new Map(entries.map((entry) => [entry.key, entry]))

  return columnOrder.value
    .map((key) => map.get(key))
    .filter((entry): entry is (typeof entries)[number] => Boolean(entry))
})

const columnSettingItems = computed(() =>
  orderedColumns.value.map((entry) => ({
    key: entry.key,
    label: entry.label,
    visible: !hiddenKeys.value.includes(entry.key),
  }))
)

const columnMetas = computed(() =>
  orderedColumns.value.map((entry) => ({
    key: entry.key,
    label: entry.label,
  }))
)
const columnKeys = computed(() => orderedColumns.value.map((item) => item.key))

const visibleColumns = computed(() =>
  orderedColumns.value
    .filter((entry) => !hiddenKeys.value.includes(entry.key))
    .map((entry) => entry.column)
)

const tableColumns = computed<TableColumnsType>(() => {
  const columns = visibleColumns.value as TableColumnsType
  if (!currentIndexCol.value) return columns

  const indexColumn: TableColumnType = {
    key: '__index',
    title: '序号',
    width: 64,
    align: 'center',
    render: (_value, _record, index) => index + 1,
  }

  return [indexColumn, ...columns]
})

const { readPresets, getPresetStorageKey } = useColumnPresets({
  id: props.id,
  columnKeys,
})

watch(
  () => props.columns,
  (columns) => {
    const keys = columns.map((column, index) => getColumnKey(column, index))
    const keySet = new Set(keys)

    const keptOrder = columnOrder.value.filter((key) => keySet.has(key))
    columnOrder.value = [
      ...keptOrder,
      ...keys.filter((key) => !keptOrder.includes(key)),
    ]

    const hidden = hiddenKeys.value.filter((key) => keySet.has(key))
    columns.forEach((column, index) => {
      if (column.show === false) hidden.push(getColumnKey(column, index))
    })
    hiddenKeys.value = [...new Set(hidden)]
  },
  { immediate: true }
)

// 初始化时应用默认预设,此处 columnOrder 已就绪
applyDefaultPreset()

watch(
  () => props.size,
  (size) => {
    currentSize.value = size ?? 'middle'
  }
)

watch(
  () => props.striped,
  (striped) => {
    currentStriped.value = striped
  }
)

watch(
  () => props.indexCol,
  (indexCol) => {
    currentIndexCol.value = indexCol
  }
)

watch(
  () => props.selectionCol,
  (selectionCol) => {
    currentSelectionCol.value = selectionCol
  }
)

/**
 * 列的稳定标识
 *
 * @param column 列配置
 * @param index 列下标
 * @returns 用于列显隐与设置列表的 key
 */
function getColumnKey(column: TablePlusColumn<T>, index: number) {
  return String(column.key ?? column.dataIndex ?? index)
}

/**
 * 列设置中的显示名称
 *
 * @param column 列配置
 * @param index 列下标
 * @returns 可读的列名,标题为渲染函数时退回 key
 */
function getColumnLabel(column: TablePlusColumn<T>, index: number) {
  if (typeof column.title === 'string' && column.title) return column.title
  return String(column.key ?? column.dataIndex ?? `列 ${index + 1}`)
}

function toggleColumn(key: string) {
  if (!hiddenKeys.value.includes(key) && visibleColumns.value.length <= 1) {
    return
  }

  hiddenKeys.value = hiddenKeys.value.includes(key)
    ? hiddenKeys.value.filter((item) => item !== key)
    : [...hiddenKeys.value, key]
}

function reorderColumns(keys: string[]) {
  const known = new Set(columnOrder.value)
  const next = keys.filter((key) => known.has(key))
  for (const key of columnOrder.value) {
    if (!next.includes(key)) next.push(key)
  }
  columnOrder.value = next
}

function applyColumnPreset(keys: string[]) {
  const known = new Set(columnOrder.value)
  const visible = keys.filter((key) => known.has(key))
  if (!visible.length) return

  const visibleSet = new Set(visible)
  const hidden = columnOrder.value.filter((key) => !visibleSet.has(key))
  columnOrder.value = [...visible, ...hidden]
  hiddenKeys.value = hidden
}

/**
 * 应用默认预设
 *
 * 仅在表格初始化时执行一次:列设置面板是懒渲染的,
 * 等用户打开面板再应用会让表格列在交互中突然变化。
 */
function applyDefaultPreset() {
  const preset = readPresets(
    getPresetStorageKey(props.id, columnOrder.value)
  ).find((item) => item.isDefault)
  if (!preset) return

  applyColumnPreset(preset.keys)
}

function getRowClassName(_record: T, index: number) {
  return currentStriped.value && index % 2 === 1 ? 'table-plus-row-striped' : ''
}

provideContext({
  id: computed(() => props.id),
  title: computed(() => props.title),
  description: computed(() => props.description),
  loading: computed(() => props.loading),
  showSetting: computed(() => props.showSetting),
  showRefresh: computed(() => props.showRefresh),
  showColumnSetting: computed(() => props.showColumnSetting),
  showExport: computed(() => props.showExport),
  showFullscreen: computed(() => props.showFullscreen),
  columnItems: columnSettingItems,
  columnMetas,
  size: currentSize,
  striped: currentStriped,
  indexCol: currentIndexCol,
  selectionCol: currentSelectionCol,
  columns: tableColumns,
  dataSource: computed(() => props.dataSource),
  rowKey: computed(() => props.rowKey as TableProps['rowKey']),
  rowSelection: computed(
    () => props.rowSelection as TableProps['rowSelection']
  ),
  pagination: computed(() => props.pagination),
  bordered: computed(() => props.bordered),
  scroll: computed(() => props.scroll),
  getRowClassName: (record, index) => getRowClassName(record as T, index),
  toggleColumn,
  reorderColumns,
  applyColumnPreset,
  refresh: () => emits('refresh'),
})
</script>

<style lang="less" scoped>
.table-plus {
  :deep(.ant-table-tbody > tr.table-plus-row-striped > td) {
    background-color: rgb(var(--w-bg-secondary));
  }

  :deep(.ant-table-tbody > tr.table-plus-row-striped:hover > td) {
    background-color: rgb(var(--w-bg-hover));
  }
}
</style>
