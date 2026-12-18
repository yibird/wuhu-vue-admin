<template>
  <a-modal
    v-model:open="open"
    centered
    :z-index="1020"
    :footer="null"
    :width="modalWidth"
    destroy-on-hidden
    title="预览"
  >
    <div class="flex flex-col gap-12">
      <!-- 预览顶部工具条 -->
      <div
        class="flex flex-wrap items-center justify-between gap-8 rounded-8 b-1-secondary bg-fill/55 px-12 py-8"
      >
        <div class="flex items-center gap-8">
          <a-segmented v-model:value="device" :options="deviceOptions" />
          <span
            v-if="totalRuleCount > 0"
            class="inline-flex items-center gap-4 rounded-5 px-8 py-3 text-12px"
            :class="
              matchedRuleCount > 0
                ? 'bg-primary/10 text-primary font-500'
                : 'bg-fill text-secondary'
            "
          >
            <Icon name="i-lucide:git-branch" :size="13" />
            <span>
              联动已触发 {{ matchedRuleCount }} / {{ totalRuleCount }}
            </span>
          </span>
        </div>

        <div class="flex items-center gap-8">
          <a-button @click="fillSampleData">
            <template #icon>
              <Icon name="i-lucide:wand-sparkles" :size="14" />
            </template>
            填入示例
          </a-button>
          <a-button @click="showPayload = !showPayload">
            <template #icon>
              <Icon name="i-lucide:braces" :size="14" />
            </template>
            {{ showPayload ? '隐藏数据' : '实时数据' }}
          </a-button>
          <a-button @click="resetFormData">
            <template #icon>
              <Icon name="i-lucide:rotate-ccw" :size="14" />
            </template>
            重置
          </a-button>
          <a-button
            v-if="device === 'print'"
            type="primary"
            @click="handlePrintSheet"
          >
            <template #icon>
              <Icon name="i-lucide:printer" :size="14" />
            </template>
            打印 / 导出 PDF
          </a-button>
          <a-button
            v-else-if="
              formSchema.fields.length > 0 &&
              !formSchema.config.showSubmitButton
            "
            type="primary"
            @click="handleSubmit"
          >
            <template #icon>
              <Icon name="i-lucide:check-circle-2" :size="14" />
            </template>
            校验提交
          </a-button>
        </div>
      </div>

      <!-- 预览画布 + 可选 JSON 数据侧栏 -->
      <div
        class="grid h-[80vh] min-h-520 grid-rows-[minmax(0,1fr)] gap-12 overflow-hidden"
        :class="showPayload ? 'grid-cols-[minmax(0,1fr)_360px]' : 'grid-cols-1'"
      >
        <div
          class="preview-canvas-viewport min-h-0 flex justify-center rounded-8 b-1-secondary p-18"
          :class="
            device === 'print'
              ? 'items-start overflow-y-auto'
              : 'items-center overflow-hidden'
          "
        >
          <PrintSheet
            v-if="device === 'print'"
            ref="printSheetRef"
            :form-schema="formSchema"
            :form-title="formTitle"
            :form-data="formData"
            :serial-number="serialNumberPreview"
            :workflow-nodes="workflowNodes"
          />

          <div
            v-else
            class="mx-auto h-full min-h-0 w-full flex flex-col transition-[max-width] duration-200"
            :class="device === 'desktop' ? 'justify-start' : 'justify-center'"
            :style="{ maxWidth: previewMaxWidth }"
          >
            <DeviceFrame
              :mode="device"
              :title="formTitle"
              :body-class="previewBodyClass"
              :grow-height="device === 'desktop'"
              scrollable-screen
              :max-height-class="
                device === 'desktop'
                  ? ''
                  : device === 'mobile'
                    ? 'max-h-760'
                    : 'max-h-full'
              "
            >
              <div
                v-if="serialNumberPreview"
                class="mb-14 flex items-center justify-between gap-8 rounded-6 b-1-secondary bg-fill/55 px-12 py-7 text-12px"
              >
                <span class="text-secondary">自动单据编号</span>
                <strong class="font-mono text-13px text-primary">
                  {{ serialNumberPreview }}
                </strong>
              </div>

              <a-empty
                v-if="formSchema.fields.length === 0"
                description="当前表单暂无组件"
                class="my-auto"
              />

              <a-form
                v-else
                :layout="isVertical ? 'vertical' : formSchema.config.layout"
                :label-align="toFormLabelAlign(formSchema.config.labelAlign)"
                :colon="formSchema.config.colon"
                :size="formSchema.config.size"
                :label-col="
                  isVertical
                    ? undefined
                    : {
                        style: {
                          width: `${formSchema.config.labelWidth}px`,
                          maxWidth: '48%',
                        },
                      }
                "
                class="grid flex-1 items-start content-start"
                :class="device === 'mobile' ? 'grid-cols-1' : 'grid-cols-24'"
                :style="
                  device === 'mobile'
                    ? { rowGap: '14px' }
                    : {
                        marginInline: `${-formSchema.config.gutter / 2}px`,
                        rowGap: '16px',
                      }
                "
              >
                <PreviewNode
                  v-for="node in formSchema.fields"
                  :key="node.id"
                  :node="node"
                  :form-config="formSchema.config"
                  :is-vertical="isVertical"
                  :is-mobile="device === 'mobile'"
                  :form-data="formData"
                  :field-errors="fieldErrors"
                  :cell-errors="cellErrors"
                  :runtime-map="runtimeMap"
                  :collapsed-sections="collapsedSections"
                  @toggle-section="toggleSection"
                  @update-field="setFieldValue"
                  @add-subform-row="addSubformRow"
                  @duplicate-subform-row="duplicateSubformRow"
                  @remove-subform-row="removeSubformRow"
                  @update-subform-cell="setSubformCell"
                />
              </a-form>

              <template
                v-if="
                  formSchema.fields.length > 0 &&
                  formSchema.config.showSubmitButton
                "
                #footer
              >
                <div
                  class="flex items-center gap-8"
                  :class="previewSubmitAlignClass"
                >
                  <a-button
                    v-if="formSchema.config.showResetButton"
                    :class="{ 'flex-1': isPreviewSubmitBlock }"
                    :size="formSchema.config.size"
                    @click="resetFormData"
                  >
                    {{ formSchema.config.resetText || '重置' }}
                  </a-button>
                  <a-button
                    type="primary"
                    :class="{ 'flex-1': isPreviewSubmitBlock }"
                    :block="
                      isPreviewSubmitBlock && !formSchema.config.showResetButton
                    "
                    :size="formSchema.config.size"
                    @click="handleSubmit"
                  >
                    <template #icon>
                      <Icon name="i-lucide:check-circle-2" :size="14" />
                    </template>
                    {{ formSchema.config.submitText || '提交审批' }}
                  </a-button>
                </div>
              </template>
            </DeviceFrame>
          </div>
        </div>

        <!-- 实时提交数据 JSON 面板 -->
        <aside
          v-if="showPayload"
          class="min-h-0 flex flex-col overflow-hidden rounded-8 b-1-secondary bg-container"
        >
          <header
            class="flex flex-none items-center justify-between b-b-1-secondary px-12 py-8"
          >
            <strong class="text-13px text-main">实时表单数据</strong>
            <a-button type="link" class="px-4!" @click="copyPayload">
              复制
            </a-button>
          </header>
          <pre
            class="m-0 min-h-0 flex-1 overflow-auto bg-fill/40 p-10 text-12px text-regular leading-18px font-mono"
            >{{ payloadText }}</pre>
        </aside>
      </div>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { computed, reactive, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { message } from 'antdv-next'
import { cloneDeep } from 'es-toolkit/object/cloneDeep'
import { Icon } from '@/components/icon'
import { formatSerialNumberPreview } from '@/components/approval-designer'
import type {
  ApprovalFormSchema,
  ApprovalNode,
  FormNodeSchema,
} from '@/components/approval-designer'
import { computeFormulas } from '../../formula'
import { getWidgetModule, VALIDATION_PRESET_MAP } from '../../widgets'
import {
  collectAllNodes,
  countMatchedLinkageRules,
  evaluateLinkageRules,
  toFormLabelAlign,
} from '../../schema'
import DeviceFrame from '../device-frame.vue'
import PreviewNode from './preview-node.vue'
import PrintSheet from './print-sheet.vue'

const props = withDefaults(
  defineProps<{
    formSchema: ApprovalFormSchema
    formTitle?: string
    workflowNodes?: readonly ApprovalNode[]
  }>(),
  { formTitle: '审批表单预览', workflowNodes: () => [] }
)

const open = defineModel<boolean>('open', { required: true })

const device = shallowRef<'desktop' | 'tablet' | 'mobile' | 'print'>('desktop')
const printSheetRef = useTemplateRef<{ printSheet?: () => void }>(
  'printSheetRef'
)
const showPayload = shallowRef(false)
const formData = reactive<Record<string, unknown>>({})
const fieldErrors = reactive<Record<string, string>>({})
const cellErrors = reactive<Record<string, string>>({})
const collapsedSections = ref<Set<string>>(new Set())

const deviceOptions = [
  { label: '桌面端', value: 'desktop' },
  { label: '平板', value: 'tablet' },
  { label: '移动端', value: 'mobile' },
  { label: '打印单据', value: 'print' },
]

const serialNumberPreview = computed(() =>
  props.formSchema.config.serialNumber.enabled
    ? formatSerialNumberPreview(props.formSchema.config.serialNumber, 1)
    : ''
)

function handlePrintSheet() {
  printSheetRef.value?.printSheet?.()
}

const modalWidth = computed(() =>
  showPayload.value ? 'min(1680px, 96vw)' : 'min(1440px, 94vw)'
)
const previewMaxWidth = computed(() =>
  device.value === 'mobile'
    ? '400px'
    : device.value === 'tablet'
      ? '900px'
      : '1320px'
)
const previewBodyClass = computed(() =>
  device.value === 'mobile'
    ? 'px-16 py-16'
    : device.value === 'tablet'
      ? 'px-20 py-20'
      : 'px-24 py-22'
)
const isVertical = computed(
  () =>
    device.value === 'mobile' || props.formSchema.config.layout === 'vertical'
)

const isPreviewSubmitBlock = computed(
  () =>
    device.value === 'mobile' || props.formSchema.config.submitAlign === 'block'
)

const previewSubmitAlignClass = computed(() => {
  if (isPreviewSubmitBlock.value) return 'justify-stretch'
  switch (props.formSchema.config.submitAlign) {
    case 'left':
      return 'justify-start'
    case 'center':
      return 'justify-center'
    default:
      return 'justify-end'
  }
})

const runtimeMap = computed(() =>
  evaluateLinkageRules(props.formSchema, formData)
)

const totalRuleCount = computed(() => props.formSchema.rules?.length ?? 0)
const matchedRuleCount = computed(() =>
  countMatchedLinkageRules(props.formSchema, formData)
)

const payloadText = computed(() => JSON.stringify(formData, null, 2))

function clearReactiveObj(obj: Record<string, unknown>) {
  for (const key of Object.keys(obj)) {
    delete obj[key]
  }
}

function createSubformEmptyRow(node: FormNodeSchema): Record<string, unknown> {
  const row: Record<string, unknown> = {}
  for (const col of node.children ?? []) {
    if (!col.name) continue
    row[col.name] =
      col.defaultValue !== undefined ? col.defaultValue : undefined
  }
  return row
}

function buildSampleValue(node: FormNodeSchema, rowIndex = 0): unknown {
  if (node.defaultValue !== undefined && node.defaultValue !== '') {
    return cloneDeep(node.defaultValue)
  }
  return getWidgetModule(node.type).createSampleValue?.(node, rowIndex)
}

function syncFormulaValues() {
  const computedMap = computeFormulas(props.formSchema, formData)
  for (const [key, val] of Object.entries(computedMap)) {
    if (formData[key] !== val) {
      formData[key] = val
    }
  }
}

function fillSampleData() {
  clearReactiveObj(fieldErrors)
  clearReactiveObj(cellErrors)
  const fillNodes = (nodes: readonly FormNodeSchema[]) => {
    for (const node of nodes) {
      if (node.type === 'section') {
        if (node.children?.length) fillNodes(node.children)
        continue
      }
      if (!node.name) continue
      if (node.formula?.trim()) continue
      if (node.type === 'subform') {
        formData[node.name] = [0, 1].map((rowIdx) => {
          const row: Record<string, unknown> = {}
          for (const col of node.children ?? []) {
            if (!col.name) continue
            row[col.name] = buildSampleValue(col, rowIdx)
          }
          return row
        })
      } else {
        formData[node.name] = buildSampleValue(node)
      }
    }
  }
  fillNodes(props.formSchema.fields)
  syncFormulaValues()
  message.success('已填入示例数据，可直接体验公式计算、联动与提交校验')
}

function resetFormData() {
  clearReactiveObj(formData)
  clearReactiveObj(fieldErrors)
  clearReactiveObj(cellErrors)
  collapsedSections.value = new Set()

  const initNodes = (nodes: readonly FormNodeSchema[]) => {
    for (const node of nodes) {
      if (node.type === 'section') {
        if (node.children?.length) initNodes(node.children)
        continue
      }
      if (!node.name) continue
      if (node.type === 'subform') {
        formData[node.name] = [createSubformEmptyRow(node)]
      } else if (node.defaultValue !== undefined) {
        formData[node.name] = cloneDeep(node.defaultValue)
      } else if (
        node.type === 'checkbox' ||
        node.type === 'uploadFile' ||
        node.type === 'uploadImage'
      ) {
        formData[node.name] = []
      } else if (node.type === 'switch') {
        formData[node.name] = false
      } else {
        formData[node.name] = undefined
      }
    }
  }
  initNodes(props.formSchema.fields)
  syncFormulaValues()
}

watch(
  [open, () => props.formSchema],
  ([isOpen]) => {
    if (isOpen) resetFormData()
  },
  { immediate: true }
)

function getNodeRuntime(nodeId: string) {
  return (
    runtimeMap.value[nodeId] ?? {
      visible: true,
      required: false,
      disabled: false,
      readonly: false,
    }
  )
}

function toggleSection(nodeId: string) {
  const next = new Set(collapsedSections.value)
  if (next.has(nodeId)) next.delete(nodeId)
  else next.add(nodeId)
  collapsedSections.value = next
}

function getSubformRows(node: FormNodeSchema): Record<string, unknown>[] {
  if (!node.name) return []
  const list = formData[node.name]
  return Array.isArray(list) ? (list as Record<string, unknown>[]) : []
}

function addSubformRow(node: FormNodeSchema) {
  if (!node.name) return
  const rows = getSubformRows(node)
  const maxRows = Number(node.componentProps.maxRows ?? 50)
  if (rows.length >= maxRows) {
    message.warning(`最多允许添加 ${maxRows} 行`)
    return
  }
  formData[node.name] = [...rows, createSubformEmptyRow(node)]
  syncFormulaValues()
}

function duplicateSubformRow(node: FormNodeSchema, rowIdx: number) {
  if (!node.name) return
  const rows = getSubformRows(node)
  const source = rows[rowIdx]
  if (!source) return
  const maxRows = Number(node.componentProps.maxRows ?? 50)
  if (rows.length >= maxRows) {
    message.warning(`最多允许添加 ${maxRows} 行`)
    return
  }
  const next = [...rows]
  next.splice(rowIdx + 1, 0, cloneDeep(source))
  formData[node.name] = next
  syncFormulaValues()
}

function removeSubformRow(node: FormNodeSchema, rowIdx: number) {
  if (!node.name) return
  const rows = getSubformRows(node)
  formData[node.name] = rows.filter((_, idx) => idx !== rowIdx)
  clearReactiveObj(cellErrors)
  syncFormulaValues()
}

function setSubformCell(
  node: FormNodeSchema,
  rowIdx: number,
  colName: string,
  val: unknown
) {
  if (!node.name) return
  const rows = getSubformRows(node)
  if (!rows[rowIdx]) return
  rows[rowIdx][colName] = val
  delete fieldErrors[node.id]
  delete cellErrors[`${node.id}:${rowIdx}:${colName}`]
  syncFormulaValues()
}

function setFieldValue(node: FormNodeSchema, value: unknown) {
  if (!node.name) return
  formData[node.name] = value
  delete fieldErrors[node.id]
  syncFormulaValues()
}

function isEmptyValue(val: unknown): boolean {
  if (val === undefined || val === null || val === '') return true
  if (Array.isArray(val)) return val.length === 0
  return false
}

function handleSubmit() {
  syncFormulaValues()
  clearReactiveObj(fieldErrors)
  clearReactiveObj(cellErrors)
  let errorCount = 0

  for (const node of collectAllNodes(props.formSchema.fields)) {
    if (
      node.type === 'section' ||
      node.type === 'divider' ||
      node.type === 'alert'
    ) {
      continue
    }
    if (!node.name) continue
    const rt = getNodeRuntime(node.id)
    if (!rt.visible) continue

    if (node.type === 'subform') {
      const rows = getSubformRows(node)
      if (rt.required && rows.length === 0) {
        fieldErrors[node.id] =
          node.validation?.requiredMessage || `请至少填写一行${node.label}`
        errorCount += 1
        continue
      }
      let firstCellMsg = ''
      rows.forEach((row, rowIdx) => {
        for (const col of node.children ?? []) {
          if (!col.name) continue
          const cellVal = row[col.name]
          const cellKey = `${node.id}:${rowIdx}:${col.name}`
          if (col.validation?.required && isEmptyValue(cellVal)) {
            const msg = col.validation.requiredMessage || `请填写${col.label}`
            cellErrors[cellKey] = msg
            if (!firstCellMsg) {
              firstCellMsg = `第 ${rowIdx + 1} 行「${col.label}」为必填项`
            }
            errorCount += 1
          } else if (typeof cellVal === 'number') {
            if (
              typeof col.validation?.min === 'number' &&
              cellVal < col.validation.min
            ) {
              cellErrors[cellKey] = `不能小于 ${col.validation.min}`
              if (!firstCellMsg) {
                firstCellMsg = `第 ${rowIdx + 1} 行「${col.label}」数值过小`
              }
              errorCount += 1
            } else if (
              typeof col.validation?.max === 'number' &&
              cellVal > col.validation.max
            ) {
              cellErrors[cellKey] = `不能大于 ${col.validation.max}`
              if (!firstCellMsg) {
                firstCellMsg = `第 ${rowIdx + 1} 行「${col.label}」数值过大`
              }
              errorCount += 1
            }
          }
        }
      })
      if (firstCellMsg) {
        fieldErrors[node.id] = firstCellMsg
      }
      continue
    }

    const val = formData[node.name]
    if (rt.required && isEmptyValue(val)) {
      fieldErrors[node.id] =
        node.validation?.requiredMessage || `请填写${node.label}`
      errorCount += 1
      continue
    }

    if (isEmptyValue(val)) continue

    if (typeof val === 'string') {
      if (
        typeof node.validation?.minLength === 'number' &&
        val.length < node.validation.minLength
      ) {
        fieldErrors[node.id] = `至少输入 ${node.validation.minLength} 个字符`
        errorCount += 1
        continue
      }
      if (
        typeof node.validation?.maxLength === 'number' &&
        val.length > node.validation.maxLength
      ) {
        fieldErrors[node.id] = `最多输入 ${node.validation.maxLength} 个字符`
        errorCount += 1
        continue
      }
      if (node.validation?.preset) {
        const presetMeta = VALIDATION_PRESET_MAP.get(node.validation.preset)
        if (presetMeta && !presetMeta.regex.test(val)) {
          fieldErrors[node.id] = presetMeta.message
          errorCount += 1
          continue
        }
      }
      if (node.validation?.pattern) {
        try {
          if (!new RegExp(node.validation.pattern).test(val)) {
            fieldErrors[node.id] =
              node.validation.patternMessage || '输入格式不符合规则'
            errorCount += 1
            continue
          }
        } catch {
          // 忽略无效正则
        }
      }
    }

    if (typeof val === 'number') {
      if (
        typeof node.validation?.min === 'number' &&
        val < node.validation.min
      ) {
        fieldErrors[node.id] = `不能小于 ${node.validation.min}`
        errorCount += 1
        continue
      }
      if (
        typeof node.validation?.max === 'number' &&
        val > node.validation.max
      ) {
        fieldErrors[node.id] = `不能大于 ${node.validation.max}`
        errorCount += 1
        continue
      }
    }
  }

  if (errorCount > 0) {
    message.warning(`表单校验未通过，共 ${errorCount} 项待修正`)
    return
  }

  showPayload.value = true
  message.success('表单校验通过！已在右侧展示提交数据 JSON')
}

async function copyPayload() {
  await navigator.clipboard.writeText(payloadText.value)
  message.success('实时表单数据已复制')
}
</script>

<style scoped>
.preview-canvas-viewport {
  background-color: rgb(var(--w-bg-page));
}
</style>
