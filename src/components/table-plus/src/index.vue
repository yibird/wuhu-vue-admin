<template>
  <div ref="slotRef" class="min-w-0" :style="placeholderStyle">
    <Teleport to="body" :disabled="!isFullscreen">
      <section
        ref="tableRef"
        tabindex="-1"
        class="table-plus flex flex-col overflow-hidden bg-container"
        :class="isFullscreen ? 'is-fullscreen' : 'rounded-8 b-1-muted'"
        :style="transitionNameStyle"
      >
        <Header class="flex-none">
          <template v-if="$slots.headerLeft" #headerLeft>
            <slot name="headerLeft" />
          </template>
          <template v-if="$slots.headerRight" #headerRight>
            <slot name="headerRight" />
          </template>
        </Header>

        <FilterBar
          v-if="hasFilterToolbar && pinnedFilterConditions.length > 0"
          class="flex-none"
        />

        <Content>
          <template v-if="$slots.bodyCell" #bodyCell="slotProps">
            <slot name="bodyCell" v-bind="slotProps" />
          </template>
          <template v-if="$slots.emptyText" #emptyText>
            <slot name="emptyText" />
          </template>
        </Content>
      </section>
    </Teleport>
  </div>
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
import { isRecord } from '@/utils/is'
import { useColumnPresets, useFilterPresets } from './hooks'
import { resolveToolbarItems } from './toolbar'
import type {
  TablePlusColumn,
  TablePlusColumnFixed,
  TablePlusColumnSettingItem,
  TablePlusEmits,
  TablePlusFilterCondition,
  TablePlusFilterFieldMeta,
  TablePlusFilterLogic,
  TablePlusPaginationPlacement,
  TablePlusProps,
  TablePlusSize,
  TablePlusSlots,
  TablePlusToolbarItem,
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
  toolbar: true,
  clientFilter: true,
})

const emits = defineEmits<TablePlusEmits>()
defineSlots<TablePlusSlots<T>>()

const hiddenKeys = ref<string[]>([])
const columnOrder = ref<string[]>([])
const columnFixed = ref<Record<string, TablePlusColumnFixed | undefined>>({})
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

const slotRef = useTemplateRef<HTMLElement>('slotRef')
const tableRef = useTemplateRef<HTMLElement>('tableRef')
const isFullscreen = shallowRef(false)
const isFullscreenTransitioning = shallowRef(false)
const placeholderHeight = shallowRef<number>()
let fullscreenAnim: Animation | null = null
let prevBodyOverflow = ''
let isBodyScrollLocked = false

const placeholderStyle = computed(() =>
  placeholderHeight.value !== undefined
    ? { minHeight: `${placeholderHeight.value}px` }
    : undefined
)

const transitionNameStyle = computed(() =>
  isFullscreenTransitioning.value
    ? { viewTransitionName: 'table-plus-fullscreen' }
    : undefined
)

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

const columnSettingItems = computed<TablePlusColumnSettingItem[]>(() =>
  orderedColumns.value.map((entry) => ({
    key: entry.key,
    label: entry.label,
    visible: !hiddenKeys.value.includes(entry.key),
    fixed: columnFixed.value[entry.key],
  }))
)

const defaultColumnItems = computed<TablePlusColumnSettingItem[]>(() =>
  props.columns.map((column, index) => ({
    key: getColumnKey(column, index),
    label: getColumnLabel(column, index),
    visible: column.show !== false,
    fixed: normalizeColumnFixed(column.fixed),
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

const toolbarItems = computed<TablePlusToolbarItem[]>(() => {
  const items = resolveToolbarItems(props.toolbar)
  return filterFields.value.length > 0
    ? items
    : items.filter((item) => item !== 'filter')
})

const hasFilterToolbar = computed(() => toolbarItems.value.includes('filter'))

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

const visibleColumns = computed(() => {
  const leftFixed: TablePlusColumn<T>[] = []
  const normal: TablePlusColumn<T>[] = []
  const rightFixed: TablePlusColumn<T>[] = []

  for (const entry of orderedColumns.value) {
    if (hiddenKeys.value.includes(entry.key)) continue
    const fixed = columnFixed.value[entry.key]
    const resolved: TablePlusColumn<T> = { ...entry.column, fixed }
    if (fixed === 'left') {
      leftFixed.push(resolved)
    } else if (fixed === 'right') {
      rightFixed.push(resolved)
    } else {
      normal.push(resolved)
    }
  }

  return [...leftFixed, ...normal, ...rightFixed]
})

const tableColumns = computed<TableColumnsType>(() => {
  const columns = visibleColumns.value as TableColumnsType
  if (!currentIndexCol.value) return columns

  const hasLeftFixed = columns.some((column) => column.fixed === 'left')
  const indexColumn: TableColumnType = {
    key: '__index',
    title: '序号',
    width: 64,
    align: 'center',
    fixed: hasLeftFixed ? 'left' : undefined,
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
    const nextFixed: Record<string, TablePlusColumnFixed | undefined> = {}
    columns.forEach((column, index) => {
      const key = getColumnKey(column, index)
      if (column.show === false) hidden.push(key)
      nextFixed[key] = Object.hasOwn(columnFixed.value, key)
        ? columnFixed.value[key]
        : normalizeColumnFixed(column.fixed)
    })
    hiddenKeys.value = [...new Set(hidden)]
    columnFixed.value = nextFixed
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
  if (!isRecord(pagination)) return undefined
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
 * 将列配置中的 fixed 属性归一化为 'left' | 'right' | undefined
 */
function normalizeColumnFixed(
  fixed: TableColumnType['fixed']
): TablePlusColumnFixed | undefined {
  if (fixed === true || fixed === 'left' || fixed === 'start') return 'left'
  if (fixed === 'right' || fixed === 'end') return 'right'
  return undefined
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

  const nextFixed: Record<string, TablePlusColumnFixed | undefined> = {
    ...columnFixed.value,
  }
  for (const item of items) {
    if (known.has(item.key)) {
      nextFixed[item.key] = item.fixed
    }
  }

  columnOrder.value = nextOrder
  hiddenKeys.value = nextHidden
  columnFixed.value = nextFixed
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
  if (!hasFilterToolbar.value || filterFieldKeys.value.length === 0) return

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

function setBodyScrollLocked(locked: boolean) {
  if (typeof document === 'undefined') return
  if (locked && !isBodyScrollLocked) {
    prevBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    isBodyScrollLocked = true
  } else if (!locked && isBodyScrollLocked) {
    document.body.style.overflow = prevBodyOverflow
    isBodyScrollLocked = false
  }
}

function focusFullscreenTarget() {
  const trigger = tableRef.value?.querySelector<HTMLButtonElement>(
    '[data-table-plus-fullscreen-btn]'
  )
  ;(trigger ?? tableRef.value)?.focus({ preventScroll: true })
}

function cancelFullscreenAnimation() {
  if (fullscreenAnim) {
    fullscreenAnim.cancel()
    fullscreenAnim = null
  }
}

async function runFallbackFlipTransition(next: boolean) {
  const el = tableRef.value
  const fromRect = el?.getBoundingClientRect()

  if (next) {
    if (fromRect && fromRect.height > 0) {
      placeholderHeight.value = fromRect.height
    }
    isFullscreen.value = true
    setBodyScrollLocked(true)
    await nextTick()

    const targetEl = tableRef.value
    if (
      !targetEl ||
      !fromRect ||
      fromRect.width <= 0 ||
      fromRect.height <= 0 ||
      typeof targetEl.animate !== 'function'
    ) {
      focusFullscreenTarget()
      return
    }

    const scaleX = fromRect.width / window.innerWidth
    const scaleY = fromRect.height / window.innerHeight
    const anim = targetEl.animate(
      [
        {
          transformOrigin: 'top left',
          transform: `translate(${fromRect.left}px, ${fromRect.top}px) scale(${scaleX}, ${scaleY})`,
          opacity: 0.9,
        },
        {
          transformOrigin: 'top left',
          transform: 'translate(0, 0) scale(1, 1)',
          opacity: 1,
        },
      ],
      {
        duration: 280,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      }
    )
    fullscreenAnim = anim
    try {
      await anim.finished
    } catch {
      // 快速打断时忽略 AbortError
    } finally {
      if (fullscreenAnim === anim) fullscreenAnim = null
      focusFullscreenTarget()
    }
    return
  }

  const toRect = slotRef.value?.getBoundingClientRect()
  if (
    !el ||
    !toRect ||
    toRect.width <= 0 ||
    toRect.height <= 0 ||
    typeof el.animate !== 'function'
  ) {
    isFullscreen.value = false
    placeholderHeight.value = undefined
    setBodyScrollLocked(false)
    await nextTick()
    focusFullscreenTarget()
    return
  }

  const scaleX = toRect.width / window.innerWidth
  const scaleY = toRect.height / window.innerHeight
  const anim = el.animate(
    [
      {
        transformOrigin: 'top left',
        transform: 'translate(0, 0) scale(1, 1)',
        opacity: 1,
      },
      {
        transformOrigin: 'top left',
        transform: `translate(${toRect.left}px, ${toRect.top}px) scale(${scaleX}, ${scaleY})`,
        opacity: 0.9,
      },
    ],
    {
      duration: 240,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'forwards',
    }
  )
  fullscreenAnim = anim
  try {
    await anim.finished
  } catch {
    return
  } finally {
    if (fullscreenAnim === anim) fullscreenAnim = null
  }

  isFullscreen.value = false
  placeholderHeight.value = undefined
  setBodyScrollLocked(false)
  anim.cancel()
  await nextTick()
  focusFullscreenTarget()
}

async function toggleFullscreen() {
  if (isFullscreenTransitioning.value) return

  const next = !isFullscreen.value
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  cancelFullscreenAnimation()

  if (prefersReducedMotion) {
    if (next) {
      const rect = tableRef.value?.getBoundingClientRect()
      if (rect && rect.height > 0) placeholderHeight.value = rect.height
    }
    isFullscreen.value = next
    setBodyScrollLocked(next)
    if (!next) placeholderHeight.value = undefined
    await nextTick()
    focusFullscreenTarget()
    return
  }

  if (typeof document !== 'undefined' && 'startViewTransition' in document) {
    if (next) {
      const rect = tableRef.value?.getBoundingClientRect()
      if (rect && rect.height > 0) placeholderHeight.value = rect.height
    }

    isFullscreenTransitioning.value = true
    await nextTick()

    try {
      const transition = document.startViewTransition(async () => {
        isFullscreen.value = next
        setBodyScrollLocked(next)
        if (!next) placeholderHeight.value = undefined
        await nextTick()
      })
      await transition.finished
    } catch {
      isFullscreen.value = next
      setBodyScrollLocked(next)
      if (!next) placeholderHeight.value = undefined
    } finally {
      isFullscreenTransitioning.value = false
      focusFullscreenTarget()
    }
    return
  }

  isFullscreenTransitioning.value = true
  try {
    await runFallbackFlipTransition(next)
  } finally {
    isFullscreenTransitioning.value = false
  }
}

function handleFullscreenKeydown(event: KeyboardEvent) {
  if (
    event.key !== 'Escape' ||
    !isFullscreen.value ||
    isFullscreenTransitioning.value
  ) {
    return
  }
  const hasOpenModal = Boolean(
    document.querySelector('.ant-modal-wrap:not([style*="display: none"])')
  )
  if (hasOpenModal) return

  void toggleFullscreen()
}

onMounted(() => {
  window.addEventListener('keydown', handleFullscreenKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleFullscreenKeydown)
  cancelFullscreenAnimation()
  setBodyScrollLocked(false)
})

provideContext({
  id: computed(() => props.id),
  title: computed(() => props.title),
  description: computed(() => props.description),
  loading: computed(() => props.loading),
  toolbarItems,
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
  isFullscreen: computed(() => isFullscreen.value),
  toggleFullscreen,
  refresh: () => emits('refresh'),
})
</script>

<style lang="less" scoped>
.table-plus {
  &.is-fullscreen {
    position: fixed;
    inset: 0;
    z-index: 1005;
    width: 100vw;
    height: 100dvh;
    border-radius: 0;
  }

  &:focus {
    outline: none;
  }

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

<style lang="less">
::view-transition-group(table-plus-fullscreen) {
  z-index: 2;
  overflow: hidden;
  background-color: rgb(var(--w-bg-container));
  box-shadow: 0 24px 64px rgb(15 23 42 / 22%);

  @media (prefers-reduced-motion: no-preference) {
    animation-duration: 280ms;
    animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
  }
}

::view-transition-old(table-plus-fullscreen),
::view-transition-new(table-plus-fullscreen) {
  width: 100%;
  height: 100%;
  object-fit: none;
  object-position: top left;

  @media (prefers-reduced-motion: no-preference) {
    animation-duration: 280ms;
    animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
  }
}
</style>
