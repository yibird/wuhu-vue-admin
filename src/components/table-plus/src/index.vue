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

    <FilterBar v-if="showFilter && pinnedFilterConditions.length > 0" />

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
import { Header, Content, FilterBar } from './components'
import { provideContext } from './context'
import {
  collectDistinctFilterOptions,
  filterTableRows,
  inferFilterFieldType,
  isEffectiveFilterCondition,
  sanitizeFilterConditions,
} from './filter'
import { useColumnPresets, useFilterPresets } from './hooks'
import type {
  TablePlusColumn,
  TablePlusColumnSettingItem,
  TablePlusEmits,
  TablePlusFilterCondition,
  TablePlusFilterFieldMeta,
  TablePlusFilterLogic,
  TablePlusPaginationPlacement,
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
  showFilter: true,
  clientFilter: true,
  showExport: true,
  showFullscreen: true,
})

const emits = defineEmits<TablePlusEmits>()
defineSlots<TablePlusSlots<T>>()

const hiddenKeys = ref<string[]>([])
const columnOrder = ref<string[]>([])
const currentSize = shallowRef<TablePlusSize>(props.size ?? 'middle')
const currentStriped = shallowRef(props.striped)
const currentIndexCol = shallowRef(props.indexCol)
const currentSelectionCol = shallowRef(props.selectionCol)
const currentShowPagination = shallowRef(props.pagination !== false)
const currentPaginationPlacement = shallowRef<TablePlusPaginationPlacement>(
  extractBottomPaginationPlacement(props.pagination) ?? 'bottomEnd'
)
const filterConditions = ref<TablePlusFilterCondition[]>([])
const filterLogic = shallowRef<TablePlusFilterLogic>('and')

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

const defaultColumnItems = computed<TablePlusColumnSettingItem[]>(() =>
  props.columns.map((column, index) => ({
    key: getColumnKey(column, index),
    label: getColumnLabel(column, index),
    visible: column.show !== false,
  }))
)

const columnMetas = computed(() =>
  orderedColumns.value.map((entry) => ({
    key: entry.key,
    label: entry.label,
  }))
)
const columnKeys = computed(() => orderedColumns.value.map((item) => item.key))

const filterFields = computed<TablePlusFilterFieldMeta[]>(() =>
  orderedColumns.value
    .filter((entry) => {
      if (entry.column.filterable === false) return false
      return entry.column.dataIndex !== undefined || entry.column.filterable
    })
    .map((entry) => {
      const col = entry.column
      const dataIndex = col.dataIndex ?? entry.key
      const explicitOptions =
        col.filterOptions ??
        col.filters?.map((item) => ({
          label: String(item.text),
          value:
            typeof item.value === 'number' ? item.value : String(item.value),
        }))
      const type =
        col.filterType ??
        inferFilterFieldType(
          props.dataSource,
          dataIndex,
          Boolean(explicitOptions?.length)
        )
      const options =
        type === 'select'
          ? (explicitOptions ??
            collectDistinctFilterOptions(props.dataSource, dataIndex))
          : undefined
      return {
        key: entry.key,
        label: entry.label,
        dataIndex,
        type,
        options,
      }
    })
)

const filterFieldMap = computed(
  () => new Map(filterFields.value.map((field) => [field.key, field]))
)
const filterFieldKeys = computed(() =>
  filterFields.value.map((field) => field.key)
)

const activeFilterCount = computed(
  () => filterConditions.value.filter(isEffectiveFilterCondition).length
)

const pinnedFilterConditions = computed(() =>
  filterConditions.value.filter((item) => item.pinned && item.field)
)

const filteredDataSource = computed<T[]>(() => {
  if (!props.clientFilter || activeFilterCount.value === 0) {
    return props.dataSource
  }
  return filterTableRows(
    props.dataSource,
    filterConditions.value,
    filterLogic.value,
    filterFieldMap.value
  )
})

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

const {
  readPresets: readFilterPresets,
  getPresetStorageKey: getFilterPresetStorageKey,
} = useFilterPresets({
  id: props.id,
  fieldKeys: filterFieldKeys,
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

// 初始化时应用默认预设,此处 columnOrder 与 filterFields 已就绪
applyDefaultPreset()
applyDefaultFilterPreset()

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

watch(
  () => props.pagination === false,
  (disabled) => {
    currentShowPagination.value = !disabled
  }
)

watch(
  () => extractBottomPaginationPlacement(props.pagination),
  (placement) => {
    if (placement) currentPaginationPlacement.value = placement
  }
)

/**
 * 从分页配置中提取底部分页位置，兼容 placement 与已弃用的 position
 */
function extractBottomPaginationPlacement(
  pagination: TableProps['pagination']
): TablePlusPaginationPlacement | undefined {
  if (!pagination || typeof pagination !== 'object') return undefined
  const raw = pagination.placement ?? pagination.position
  const bottom = Array.isArray(raw)
    ? raw.find((item) => item.includes('bottom'))
    : undefined
  if (!bottom) return undefined

  const lower = bottom.toLowerCase()
  if (lower.includes('center')) return 'bottomCenter'
  if (lower.includes('start') || lower.includes('left')) return 'bottomStart'
  return 'bottomEnd'
}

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

function applyColumnSettings(items: TablePlusColumnSettingItem[]) {
  const known = new Set(columnOrder.value)
  const nextOrder = items
    .map((item) => item.key)
    .filter((key) => known.has(key))
  for (const key of columnOrder.value) {
    if (!nextOrder.includes(key)) nextOrder.push(key)
  }

  const nextHidden = items
    .filter((item) => !item.visible && known.has(item.key))
    .map((item) => item.key)
  if (nextHidden.length >= nextOrder.length) return

  columnOrder.value = nextOrder
  hiddenKeys.value = nextHidden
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

/**
 * 应用默认筛选预设
 */
function applyDefaultFilterPreset() {
  if (!props.showFilter || filterFieldKeys.value.length === 0) return

  const preset = readFilterPresets(
    getFilterPresetStorageKey(props.id, filterFieldKeys.value)
  ).find((item) => item.isDefault)
  if (!preset) return

  const validKeys = new Set(filterFieldKeys.value)
  const validConditions = sanitizeFilterConditions(preset.conditions, validKeys)
  if (!validConditions.length) return

  filterConditions.value = validConditions
  filterLogic.value = preset.logic
}

function emitFilterChange() {
  emits('filterChange', {
    logic: filterLogic.value,
    conditions: filterConditions.value
      .filter(isEffectiveFilterCondition)
      .map((item) => ({
        ...item,
        value: Array.isArray(item.value) ? [...item.value] : item.value,
      })),
  })
}

function applyFilters(
  conditions: TablePlusFilterCondition[],
  logic: TablePlusFilterLogic
) {
  const validKeys = new Set(filterFieldKeys.value)
  filterConditions.value = sanitizeFilterConditions(conditions, validKeys)
  filterLogic.value = logic
  emitFilterChange()
}

function resetFilters() {
  filterConditions.value = []
  filterLogic.value = 'and'
  emitFilterChange()
}

function updatePinnedFilterValue(
  id: string,
  value: TablePlusFilterCondition['value']
) {
  filterConditions.value = filterConditions.value.map((item) =>
    item.id === id ? { ...item, value } : item
  )
  emitFilterChange()
}

function unpinFilterCondition(id: string) {
  filterConditions.value = filterConditions.value
    .map((item) => (item.id === id ? { ...item, pinned: false } : item))
    .filter((item) => isEffectiveFilterCondition(item) || item.pinned)
  emitFilterChange()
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
  showFilter: computed(() => props.showFilter && filterFields.value.length > 0),
  showExport: computed(() => props.showExport),
  showFullscreen: computed(() => props.showFullscreen),
  columnItems: columnSettingItems,
  defaultColumnItems,
  columnMetas,
  filterFields,
  filterConditions: computed(() => filterConditions.value),
  filterLogic: computed(() => filterLogic.value),
  activeFilterCount,
  pinnedFilterConditions,
  size: currentSize,
  striped: currentStriped,
  indexCol: currentIndexCol,
  selectionCol: currentSelectionCol,
  showPagination: currentShowPagination,
  paginationPlacement: currentPaginationPlacement,
  columns: tableColumns,
  dataSource: filteredDataSource,
  rowKey: computed(() => props.rowKey as TableProps['rowKey']),
  rowSelection: computed(
    () => props.rowSelection as TableProps['rowSelection']
  ),
  pagination: computed(() => props.pagination),
  bordered: computed(() => props.bordered),
  scroll: computed(() => props.scroll),
  getRowClassName: (record, index) => getRowClassName(record as T, index),
  applyColumnSettings,
  applyColumnPreset,
  applyFilters,
  resetFilters,
  updatePinnedFilterValue,
  unpinFilterCondition,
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

  :deep(.ant-table-pagination.ant-pagination) {
    padding-inline: 14px;
  }
}
</style>
