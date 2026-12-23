<template>
  <section>
    <div class="mb-8 flex items-center justify-between">
      <strong class="text-14px text-main font-600">
        <span v-if="required" class="mr-2 text-error">*</span>
        {{ node.label }}
      </strong>
      <span class="text-12px text-muted">共 {{ rows.length }} 行</span>
    </div>

    <!-- 移动端：卡片式明细布局 -->
    <div v-if="isMobile" class="flex flex-col gap-10">
      <div
        v-for="(row, rowIdx) in rows"
        :key="rowIdx"
        class="flex flex-col gap-10 rounded-8 b-1-secondary bg-fill/35 p-10"
      >
        <div
          class="flex items-center justify-between b-b-1-secondary pb-6 text-12px text-secondary"
        >
          <span class="font-600">明细 {{ rowIdx + 1 }}</span>
          <div class="flex items-center gap-2">
            <a-button
              type="text"
              size="small"
              :disabled="disabled"
              title="复制此行"
              @click="emits('duplicate-row', rowIdx)"
            >
              <Icon name="i-lucide:copy" :size="13" />
            </a-button>
            <a-button
              danger
              type="text"
              size="small"
              :disabled="disabled"
              title="删除此行"
              @click="emits('remove-row', rowIdx)"
            >
              <Icon name="i-lucide:trash-2" :size="13" />
            </a-button>
          </div>
        </div>

        <div
          v-for="col in node.children ?? []"
          :key="col.id"
          class="flex flex-col gap-4"
        >
          <span class="text-12px text-secondary">
            <span v-if="col.validation?.required" class="mr-2 text-error">
              *
            </span>
            {{ col.label }}
          </span>
          <component
            :is="resolveRenderer(col.type)"
            mode="preview"
            :node="col"
            :size="controlSize"
            :value="row[col.name ?? col.id]"
            :disabled="disabled || Boolean(col.state?.disabled)"
            @update:value="
              (next: unknown) =>
                emits('update-cell', rowIdx, col.name ?? col.id, next)
            "
          />
          <span
            v-if="getCellError(rowIdx, col)"
            class="text-11px text-error leading-16px"
          >
            {{ getCellError(rowIdx, col) }}
          </span>
        </div>
      </div>

      <div
        v-if="showSummaryRow"
        class="flex flex-col gap-4 rounded-8 b-1-secondary bg-fill/55 px-10 py-8 text-12px"
      >
        <strong class="text-secondary font-600">合计汇总</strong>
        <div
          v-for="col in summaryColumns"
          :key="col.id"
          class="flex items-center justify-between"
        >
          <span class="text-secondary">{{ col.label }}</span>
          <strong class="text-main tabular-nums">
            {{ formatSummary(col) }}
          </strong>
        </div>
      </div>
    </div>

    <!-- 桌面/平板端：标准数据表格布局 -->
    <div v-else class="overflow-x-auto rounded-8 b-1-secondary">
      <table class="w-full border-collapse text-13px">
        <thead>
          <tr class="b-b-1-secondary bg-fill/75 text-secondary">
            <th class="w-40 px-8 py-7 text-center font-500">#</th>
            <th
              v-for="col in node.children ?? []"
              :key="col.id"
              class="min-w-140 px-8 py-7 text-left font-500"
            >
              <span v-if="col.validation?.required" class="mr-2 text-error">
                *
              </span>
              {{ col.label }}
            </th>
            <th class="w-80 px-8 py-7 text-center font-500">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, rowIdx) in rows" :key="rowIdx" class="b-b-1-muted">
            <td class="px-8 py-6 text-center text-muted">
              {{ rowIdx + 1 }}
            </td>
            <td
              v-for="col in node.children ?? []"
              :key="col.id"
              class="px-6 py-6 align-top"
            >
              <component
                :is="resolveRenderer(col.type)"
                mode="preview"
                :node="col"
                :size="controlSize"
                :value="row[col.name ?? col.id]"
                :disabled="disabled || Boolean(col.state?.disabled)"
                @update:value="
                  (next: unknown) =>
                    emits('update-cell', rowIdx, col.name ?? col.id, next)
                "
              />
              <div
                v-if="getCellError(rowIdx, col)"
                class="mt-3 text-11px text-error leading-14px"
              >
                {{ getCellError(rowIdx, col) }}
              </div>
            </td>
            <td class="px-6 py-6 text-center align-top">
              <div class="inline-flex items-center gap-2">
                <a-button
                  type="text"
                  size="small"
                  :disabled="disabled"
                  title="复制此行"
                  @click="emits('duplicate-row', rowIdx)"
                >
                  <Icon name="i-lucide:copy" :size="13" />
                </a-button>
                <a-button
                  danger
                  type="text"
                  size="small"
                  :disabled="disabled"
                  title="删除此行"
                  @click="emits('remove-row', rowIdx)"
                >
                  <Icon name="i-lucide:trash-2" :size="14" />
                </a-button>
              </div>
            </td>
          </tr>
          <tr v-if="showSummaryRow" class="bg-fill/45 text-13px font-600">
            <td class="px-8 py-6 text-center text-secondary">合计</td>
            <td
              v-for="col in node.children ?? []"
              :key="col.id"
              class="px-8 py-6 text-main tabular-nums"
            >
              {{ formatSummary(col) }}
            </td>
            <td />
          </tr>
        </tbody>
      </table>
    </div>

    <a-button
      block
      class="mt-6"
      type="dashed"
      :disabled="disabled"
      @click="emits('add-row')"
    >
      + {{ String(node.componentProps.addText || '新增一行') }}
    </a-button>
    <p v-if="errorMessage" class="m-0 mt-4 text-12px text-error">
      {{ errorMessage }}
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Component } from 'vue'
import { Icon } from '@/components/icon'
import type {
  ApprovalFormFieldType,
  FormLayoutConfig,
  FormNodeSchema,
} from '@/components/approval-designer'

const props = withDefaults(
  defineProps<{
    /**
     * @desc 明细子表节点 Schema
     */
    node: FormNodeSchema
    /**
     * @desc 子表行数据列表
     */
    rows: readonly Record<string, unknown>[]
    /**
     * @desc 控件尺寸
     */
    controlSize: FormLayoutConfig['size']
    /**
     * @desc 动态解析列控件渲染组件（由上层渲染器注入，避免循环依赖）
     */
    resolveRenderer: (type: ApprovalFormFieldType) => Component | undefined
    /**
     * @desc 是否为移动端卡片模式
     * @default false
     */
    isMobile?: boolean
    /**
     * @desc 是否必填
     */
    required: boolean
    /**
     * @desc 是否禁用或只读
     */
    disabled: boolean
    /**
     * @desc 校验报错信息
     */
    errorMessage?: string
    /**
     * @desc 单元格级校验报错映射
     */
    cellErrors?: Readonly<Record<string, string>>
  }>(),
  { isMobile: false }
)

const emits = defineEmits<{
  'add-row': []
  'duplicate-row': [rowIdx: number]
  'remove-row': [rowIdx: number]
  'update-cell': [rowIdx: number, colName: string, value: unknown]
}>()

const summaryColumns = computed(() =>
  (props.node.children ?? []).filter(
    (col) => col.type === 'money' || col.type === 'number'
  )
)

const showSummaryRow = computed(
  () =>
    props.node.componentProps.showSummary !== false &&
    summaryColumns.value.length > 0
)

function getCellError(rowIdx: number, col: FormNodeSchema): string {
  const colName = col.name ?? col.id
  return props.cellErrors?.[`${props.node.id}:${rowIdx}:${colName}`] ?? ''
}

function formatSummary(col: FormNodeSchema) {
  if (col.type !== 'money' && col.type !== 'number') return ''
  const total = props.rows.reduce((sum, row) => {
    const num = Number(row[col.name ?? ''] ?? 0)
    return sum + (Number.isNaN(num) ? 0 : num)
  }, 0)
  const precision =
    typeof col.componentProps.precision === 'number'
      ? col.componentProps.precision
      : col.type === 'money'
        ? 2
        : 0
  const formatted = total.toFixed(precision)
  return col.type === 'money'
    ? `${String(col.componentProps.currency || '¥')}${formatted}`
    : formatted
}
</script>
