<template>
  <div class="rounded-8 b-1-secondary bg-fill/60 p-10">
    <div class="mb-6 flex items-center justify-between gap-6">
      <div class="flex items-center gap-6">
        <strong class="text-13px text-main font-600">选项管理</strong>
        <span
          v-if="duplicateValues.size > 0"
          class="rounded-4 bg-warning/14 px-5 py-1 text-10px text-warning font-500"
        >
          存储值重复
        </span>
      </div>
      <div class="flex items-center gap-4">
        <a-popover
          v-model:open="batchOpen"
          placement="left"
          trigger="click"
          title="批量编辑选项（每行：显示名=值）"
        >
          <template #content>
            <div class="w-260 flex flex-col gap-8">
              <a-textarea
                v-model:value="batchText"
                :rows="6"
                placeholder="年假=annual&#10;病假=sick&#10;事假=personal"
              />
              <div class="flex justify-end gap-6">
                <a-button @click="batchOpen = false">取消</a-button>
                <a-button type="primary" @click="applyBatchOptions">
                  应用
                </a-button>
              </div>
            </div>
          </template>
          <a-button type="link" class="px-4!" @click="openBatchEditor">
            批量
          </a-button>
        </a-popover>
        <a-button type="link" class="px-4!" @click="addOption">
          + 添加
        </a-button>
      </div>
    </div>

    <p v-if="hint" class="m-0 mb-8 text-11px text-muted leading-16px">
      {{ hint }}
    </p>

    <div class="flex flex-col gap-6">
      <div
        v-for="(opt, idx) in options"
        :key="idx"
        class="grid grid-cols-[1fr_1fr_auto] items-center gap-4"
      >
        <a-input
          :value="opt.label"
          placeholder="显示名称"
          @update:value="(v: string) => updateOption(idx, { label: String(v) })"
        />
        <a-input
          :value="opt.value"
          :status="duplicateValues.has(opt.value) ? 'warning' : undefined"
          placeholder="存储值"
          @update:value="(v: string) => updateOption(idx, { value: String(v) })"
        />
        <div class="flex items-center gap-1">
          <button
            type="button"
            class="toolbar-icon-button-sm"
            :disabled="idx === 0"
            title="上移选项"
            @click="moveOption(idx, -1)"
          >
            <Icon name="i-lucide:arrow-up" :size="12" />
          </button>
          <button
            type="button"
            class="toolbar-icon-button-sm"
            :disabled="idx === options.length - 1"
            title="下移选项"
            @click="moveOption(idx, 1)"
          >
            <Icon name="i-lucide:arrow-down" :size="12" />
          </button>
          <button
            type="button"
            class="toolbar-icon-button-sm hover:text-error!"
            :disabled="options.length <= 1"
            title="移除选项"
            @click="removeOption(idx)"
          >
            <Icon name="i-lucide:x" :size="13" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { Icon } from '@/components/icon'
import type { FormOptionItem } from '@/components/approval-designer'

const props = defineProps<{
  /**
   * @desc 当前选中节点 ID（切换节点时自动收起批量编辑浮层）
   */
  nodeId: string
  /**
   * @desc 当前选项列表
   */
  options: readonly FormOptionItem[]
  /**
   * @desc 可选的填写提示（如级联路径格式说明）
   */
  hint?: string
}>()

const emits = defineEmits<{
  change: [options: FormOptionItem[], coalesceKey?: string]
}>()

const batchOpen = shallowRef(false)
const batchText = shallowRef('')

const duplicateValues = computed(() => {
  const seen = new Set<string>()
  const dups = new Set<string>()
  for (const opt of props.options) {
    if (seen.has(opt.value)) dups.add(opt.value)
    else seen.add(opt.value)
  }
  return dups
})

watch(
  () => props.nodeId,
  () => {
    batchOpen.value = false
  }
)

function addOption() {
  const nextIndex = props.options.length + 1
  emits('change', [
    ...props.options,
    { label: `选项 ${nextIndex}`, value: `option_${nextIndex}` },
  ])
}

function updateOption(index: number, patch: Partial<FormOptionItem>) {
  emits(
    'change',
    props.options.map((opt, idx) =>
      idx === index ? { ...opt, ...patch } : opt
    ),
    `opt_${index}`
  )
}

function moveOption(index: number, offset: -1 | 1) {
  const target = index + offset
  if (target < 0 || target >= props.options.length) return
  const next = [...props.options]
  const [moved] = next.splice(index, 1)
  next.splice(target, 0, moved)
  emits('change', next)
}

function removeOption(index: number) {
  if (props.options.length <= 1) return
  emits(
    'change',
    props.options.filter((_, idx) => idx !== index)
  )
}

function openBatchEditor() {
  batchText.value = props.options
    .map((opt) =>
      opt.label === opt.value ? opt.label : `${opt.label}=${opt.value}`
    )
    .join('\n')
  batchOpen.value = true
}

function applyBatchOptions() {
  const parsed: FormOptionItem[] = batchText.value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, idx) => {
      const [labelPart, valuePart] = line.split(/[=:]/)
      const label = (labelPart ?? '').trim() || `选项 ${idx + 1}`
      const value = (valuePart ?? '').trim() || label
      return { label, value }
    })
  if (parsed.length > 0) {
    emits('change', parsed)
  }
  batchOpen.value = false
}
</script>
