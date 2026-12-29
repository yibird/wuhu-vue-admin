<template>
  <div class="w-full grid gap-10">
    <div v-if="showHeader" class="flex items-center justify-between gap-10">
      <div class="text-14px text-main font-600">
        {{ title || '数据列表' }}
      </div>
      <div class="flex items-center gap-8">
        <a-button
          v-if="showCreate"
          type="primary"
          size="small"
          @click="emits('create')"
        >
          <Icon name="i-lucide:plus" :size="13" class="mr-4" />
          {{ createText }}
        </a-button>
        <a-button v-if="showRefresh" size="small" @click="emits('refresh')">
          <Icon name="i-lucide:refresh-cw" :size="13" />
        </a-button>
      </div>
    </div>

    <a-table
      v-bind="$attrs"
      :columns="computedColumns as never"
      :data-source="safeData as never"
      :row-key="rowKey || 'id'"
      :size="size"
      :bordered="bordered"
      :loading="loading"
      :pagination="paginationConfig"
      :row-selection="rowSelectionConfig"
      @change="onTableChange"
    >
      <template #bodyCell="{ column, record, text, index }">
        <div
          v-if="(column as MarsTableColumn).key === '__actions__'"
          class="inline-flex items-center gap-4"
        >
          <a-button
            v-for="act in rowActions"
            :key="act.key"
            type="link"
            size="small"
            :danger="act.danger"
            class="!px-4"
            @click="
              emits('rowAction', {
                action: act.key,
                label: act.label,
                record: record as Record<string, unknown>,
                index,
              })
            "
          >
            {{ act.label }}
          </a-button>
        </div>
        <a-tag
          v-else-if="isTagCell(column as MarsTableColumn, text)"
          :color="tagColorOf(text)"
        >
          {{ formatCellText(text) }}
        </a-tag>
        <span v-else-if="(column as MarsTableColumn).renderType === 'currency'">
          {{ formatCurrencyCell(text) }}
        </span>
      </template>
    </a-table>
  </div>
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { Icon } from '@/components/icon'
import { isNullish } from '@/utils/is'
import { useExposeWidgetMethods, useWidgetContext } from '../../config/sdk'

defineOptions({ inheritAttrs: false })

export interface TableActionButton {
  key: string
  label: string
  danger?: boolean
}

export interface MarsTableColumn {
  title: string
  dataIndex: string
  key?: string
  width?: number
  renderType?: 'text' | 'tag' | 'badge' | 'currency'
}

const STATUS_TAG_COLOR: Record<string, string> = {
  已完成: 'success',
  正常: 'success',
  启用: 'success',
  在线: 'success',
  已通过: 'success',
  进行中: 'processing',
  审批中: 'processing',
  待处理: 'warning',
  预警: 'warning',
  已停用: 'default',
  停用: 'default',
  已驳回: 'error',
  异常: 'error',
}

const props = withDefaults(
  defineProps<{
    title?: string
    columns?: MarsTableColumn[]
    dataSource?: Record<string, unknown>[]
    rowKey?: string
    size?: 'large' | 'middle' | 'small'
    bordered?: boolean
    loading?: boolean
    pagination?: boolean
    pageSize?: number
    selectable?: boolean
    showToolbar?: boolean
    showCreate?: boolean
    createText?: string
    showRefresh?: boolean
    rowActions?: TableActionButton[]
  }>(),
  {
    title: '',
    columns: () => [],
    dataSource: () => [],
    rowKey: 'id',
    size: 'middle',
    bordered: false,
    loading: false,
    pagination: true,
    pageSize: 10,
    selectable: false,
    showToolbar: false,
    showCreate: true,
    createText: '新增',
    showRefresh: true,
    rowActions: () => [],
  }
)

const emits = defineEmits<{
  change: [args: unknown[]]
  create: []
  refresh: []
  rowAction: [
    payload: {
      action: string
      label: string
      record: Record<string, unknown>
      index: number
    },
  ]
  selectionChange: [
    payload: {
      selectedRowKeys: (string | number)[]
      selectedRows: Record<string, unknown>[]
    },
  ]
}>()

const { runtime } = useWidgetContext()
const selectedKeys = shallowRef<(string | number)[]>([])
const selectedRows = shallowRef<Record<string, unknown>[]>([])

const showHeader = computed(() => props.showToolbar || Boolean(props.title))

const computedColumns = computed(() => {
  const base = (props.columns ?? []).map((col) => ({
    ...col,
    key: col.key || col.dataIndex,
  }))
  if (props.rowActions?.length) {
    base.push({
      title: '操作',
      dataIndex: '__actions__',
      key: '__actions__',
      width: Math.max(120, props.rowActions.length * 56),
    })
  }
  return base
})

const safeData = computed(() =>
  Array.isArray(props.dataSource) ? props.dataSource : []
)

const paginationConfig = computed(() =>
  props.pagination
    ? {
        pageSize: props.pageSize || 10,
        showSizeChanger: true,
        showTotal: (total: number) => `共 ${total} 条`,
      }
    : (false as const)
)

const rowSelectionConfig = computed(() =>
  props.selectable
    ? {
        selectedRowKeys: selectedKeys.value,
        onChange: (
          keys: (string | number)[],
          rows: Record<string, unknown>[]
        ) => {
          selectedKeys.value = keys
          selectedRows.value = rows
          emits('selectionChange', {
            selectedRowKeys: keys,
            selectedRows: rows,
          })
        },
      }
    : undefined
)

function formatCellText(val: unknown): string {
  return isNullish(val) ? '-' : String(val)
}

function isTagCell(col: MarsTableColumn, text: unknown): boolean {
  const str = formatCellText(text)
  return (
    col.renderType === 'tag' ||
    (!col.renderType && col.dataIndex === 'status' && str in STATUS_TAG_COLOR)
  )
}

function tagColorOf(text: unknown): string {
  return STATUS_TAG_COLOR[formatCellText(text)] ?? 'blue'
}

function formatCurrencyCell(text: unknown): string {
  const num = Number(text)
  return Number.isFinite(num)
    ? `¥ ${num.toLocaleString()}`
    : formatCellText(text)
}

function onTableChange(...args: unknown[]) {
  emits('change', args)
}

useExposeWidgetMethods({
  reload: () => {
    emits('refresh')
    return runtime?.refreshAutoQueries()
  },
  clearSelection: () => {
    selectedKeys.value = []
    selectedRows.value = []
    emits('selectionChange', { selectedRowKeys: [], selectedRows: [] })
  },
  getSelection: () => ({
    selectedRowKeys: [...selectedKeys.value],
    selectedRows: [...selectedRows.value],
  }),
})
</script>
