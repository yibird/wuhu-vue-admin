<template>
  <article
    ref="sheetRef"
    class="oa-print-sheet mx-auto w-full max-w-780 rounded-4 bg-white p-28 text-[#1f2937] shadow-card"
  >
    <!-- 单据标题与编号抬头 -->
    <header class="b-b-2-[#1f2937] pb-14 text-center">
      <h1 class="m-0 text-20px text-[#111827] font-700 tracking-wide">
        {{ formTitle }}
      </h1>
      <div
        class="mt-10 flex flex-wrap items-center justify-between gap-8 text-12px text-[#4b5563]"
      >
        <span class="font-mono">单据编号：{{ displaySerialNumber }}</span>
        <span>打印日期：{{ printDate }}</span>
        <span>状态：审批打印预览</span>
      </div>
    </header>

    <!-- 主表单两列表格 -->
    <table class="oa-print-table mt-16 w-full border-collapse text-12px">
      <tbody>
        <tr v-for="(row, rowIdx) in fieldRows" :key="rowIdx">
          <template v-for="(cell, cellIdx) in row" :key="cellIdx">
            <th class="oa-print-th w-120">{{ cell.label }}</th>
            <td class="oa-print-td" :colspan="row.length === 1 ? 3 : 1">
              {{ cell.value }}
            </td>
          </template>
        </tr>
        <tr v-if="fieldRows.length === 0">
          <td colspan="4" class="oa-print-td py-18 text-center text-[#9ca3af]">
            当前表单暂无主表字段
          </td>
        </tr>
      </tbody>
    </table>

    <!-- 明细子表区域 -->
    <section v-for="sub in subformTables" :key="sub.id" class="mt-16">
      <div class="mb-6 text-13px text-[#111827] font-700">
        {{ sub.label }}
      </div>
      <table class="oa-print-table w-full border-collapse text-12px">
        <thead>
          <tr>
            <th class="oa-print-th w-48 text-center">序号</th>
            <th
              v-for="col in sub.columns"
              :key="col.id"
              class="oa-print-th text-left"
            >
              {{ col.label }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, rIdx) in sub.rows" :key="rIdx">
            <td class="oa-print-td text-center tabular-nums">{{ rIdx + 1 }}</td>
            <td v-for="col in sub.columns" :key="col.id" class="oa-print-td">
              {{ formatValue(row[col.name ?? '']) }}
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <!-- 审批签字意见表（泛微 OA 标准归档打印区） -->
    <section class="mt-20">
      <div class="mb-6 text-13px text-[#111827] font-700">审批签字意见</div>
      <table class="oa-print-table w-full border-collapse text-12px">
        <thead>
          <tr>
            <th class="oa-print-th w-140">审批节点</th>
            <th class="oa-print-th w-110">处理人</th>
            <th class="oa-print-th">审批意见</th>
            <th class="oa-print-th w-120">签字 / 盖章</th>
            <th class="oa-print-th w-110">处理时间</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="step in approvalSteps" :key="step.id">
            <td class="oa-print-td font-600">{{ step.title }}</td>
            <td class="oa-print-td">{{ step.actor }}</td>
            <td class="oa-print-td text-[#6b7280]">{{ step.opinion }}</td>
            <td class="oa-print-td h-34" />
            <td class="oa-print-td text-[#6b7280]">{{ step.time }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <footer
      class="mt-16 flex items-center justify-between text-11px text-[#9ca3af]"
    >
      <span>由 Wuhu OA 审批工作流引擎自动生成</span>
      <span>第 1 页 / 共 1 页</span>
    </footer>
  </article>
</template>

<script setup lang="ts">
import dayjs from 'dayjs'
import { isBool, isNullish, isObject } from '@/utils/is'
import { collectNodes, getAssigneeLabel } from '@/components/approval-designer'
import type {
  ApprovalFormSchema,
  ApprovalNode,
  FormNodeSchema,
} from '@/components/approval-designer'

const props = withDefaults(
  defineProps<{
    formSchema: ApprovalFormSchema
    formTitle: string
    formData: Record<string, unknown>
    serialNumber?: string
    workflowNodes?: readonly ApprovalNode[]
  }>(),
  {
    serialNumber: '',
    workflowNodes: () => [],
  }
)

const sheetRef = useTemplateRef<HTMLElement>('sheetRef')
const printDate = computed(() => dayjs().format('YYYY-MM-DD HH:mm'))
const displaySerialNumber = computed(
  () => props.serialNumber || `APV-${dayjs().format('YYYYMM')}-0001`
)

function formatValue(val: unknown): string {
  if (isNullish(val) || val === '') return '—'
  if (isBool(val)) return val ? '是' : '否'
  if (Array.isArray(val)) {
    return val.length ? val.map((item) => formatValue(item)).join('、') : '—'
  }
  if (isObject(val)) {
    return JSON.stringify(val)
  }
  return String(val)
}

function collectLeafFields(nodes: readonly FormNodeSchema[]): FormNodeSchema[] {
  const result: FormNodeSchema[] = []
  for (const node of nodes) {
    if (node.type === 'section') {
      if (node.children?.length)
        result.push(...collectLeafFields(node.children))
      continue
    }
    if (
      node.type === 'divider' ||
      node.type === 'alert' ||
      node.type === 'subform'
    ) {
      continue
    }
    if (!node.name) continue
    result.push(node)
  }
  return result
}

const fieldRows = computed(() => {
  const fields = collectLeafFields(props.formSchema.fields)
  const rows: Array<Array<{ label: string; value: string }>> = []
  let buffer: Array<{ label: string; value: string }> = []

  for (const field of fields) {
    const cell = {
      label: field.label,
      value: formatValue(field.name ? props.formData[field.name] : undefined),
    }
    const isFullRow = field.layout.span >= 18 || field.type === 'textarea'
    if (isFullRow) {
      if (buffer.length > 0) {
        rows.push(buffer)
        buffer = []
      }
      rows.push([cell])
    } else {
      buffer.push(cell)
      if (buffer.length === 2) {
        rows.push(buffer)
        buffer = []
      }
    }
  }
  if (buffer.length > 0) rows.push(buffer)
  return rows
})

const subformTables = computed(() => {
  const result: Array<{
    id: string
    label: string
    columns: FormNodeSchema[]
    rows: Record<string, unknown>[]
  }> = []

  const walk = (nodes: readonly FormNodeSchema[]) => {
    for (const node of nodes) {
      if (node.type === 'section' && node.children?.length) {
        walk(node.children)
        continue
      }
      if (node.type === 'subform' && node.name) {
        const raw = props.formData[node.name]
        const rows =
          Array.isArray(raw) && raw.length > 0
            ? (raw as Record<string, unknown>[])
            : [{}]
        result.push({
          id: node.id,
          label: node.label,
          columns: (node.children ?? []).filter((c) => Boolean(c.name)),
          rows,
        })
      }
    }
  }

  walk(props.formSchema.fields)
  return result
})

const approvalSteps = computed(() => {
  const nodes = collectNodes(props.workflowNodes).filter(
    (n) => n.type === 'start' || n.type === 'approver' || n.type === 'handler'
  )
  if (!nodes.length) {
    return [
      {
        id: 'default-start',
        title: '发起申请',
        actor: '申请人',
        opinion: '已提交审批',
        time: dayjs().format('YYYY-MM-DD'),
      },
      {
        id: 'default-approve',
        title: '部门审批',
        actor: '待审批',
        opinion: '（待签署意见）',
        time: '—',
      },
    ]
  }
  return nodes.map((node) => ({
    id: node.id,
    title: node.title,
    actor: node.type === 'start' ? '发起人' : getAssigneeLabel(node),
    opinion: node.type === 'start' ? '提交单据' : '（待审批签署）',
    time: node.type === 'start' ? dayjs().format('YYYY-MM-DD') : '—',
  }))
})

function printSheet() {
  const html = sheetRef.value?.outerHTML
  if (!html) return
  const printWindow = window.open('', '_blank', 'width=900,height=720')
  if (!printWindow) {
    window.print()
    return
  }
  printWindow.document.write(`<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>${props.formTitle} - 打印单据</title>
  <style>
    body { margin: 20px; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; color: #1f2937; }
    .oa-print-sheet { max-width: 780px; margin: 0 auto; }
    header { border-bottom: 2px solid #1f2937; padding-bottom: 12px; text-align: center; }
    header h1 { margin: 0; font-size: 20px; }
    header > div { display: flex; justify-content: space-between; margin-top: 10px; font-size: 12px; color: #4b5563; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 12px; }
    th, td { border: 1px solid #9ca3af; padding: 7px 10px; text-align: left; vertical-align: middle; }
    th { background: #f3f4f6; font-weight: 600; color: #374151; }
    section { margin-top: 16px; }
    footer { margin-top: 16px; display: flex; justify-content: space-between; font-size: 11px; color: #9ca3af; }
    @media print { body { margin: 0; } }
  </style>
</head>
<body>${html}</body>
</html>`)
  printWindow.document.close()
  printWindow.focus()
  setTimeout(() => {
    printWindow.print()
  }, 150)
}

defineExpose({ printSheet })
</script>

<style scoped>
.oa-print-table {
  border: 1px solid #9ca3af;
}

.oa-print-th,
.oa-print-td {
  padding: 7px 10px;
  vertical-align: middle;
  text-align: left;
  border: 1px solid #d1d5db;
}

.oa-print-th {
  font-weight: 600;
  color: #374151;
  background-color: #f3f4f6;
}
</style>
