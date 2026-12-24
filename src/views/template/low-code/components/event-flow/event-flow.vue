<template>
  <a-modal
    :open="open"
    :footer="null"
    :width="'min(1260px, 94vw)'"
    :styles="{ body: { padding: 0 } }"
    :destroy-on-hidden="true"
    @cancel="emits('close')"
  >
    <template #title>
      <div class="flex-y-center gap-8 pr-24">
        <span class="size-24 flex-center rounded-6 bg-primary/10 text-primary">
          <Icon name="i-lucide:workflow" :size="14" />
        </span>
        <span class="text-14px text-main font-600">可视化事件流编排</span>
        <span
          class="rounded-4 bg-secondary px-6 py-1 text-11px text-secondary font-mono"
        >
          {{ sourceLabel }} · {{ eventLabel }}
        </span>
        <span class="text-11px text-muted"> 共 {{ totalNodes }} 个节点 </span>
      </div>
    </template>

    <div class="flex flex-col h-[74vh] min-h-480px overflow-hidden">
      <!-- 顶部工具条 -->
      <div
        class="flex-between-center shrink-0 gap-10 border-0 b-b-1-secondary bg-container px-14 py-8"
      >
        <div class="flex-y-center gap-8">
          <a-button :loading="running" @click="runDryTest">
            <template #icon><Icon name="i-lucide:play" :size="13" /></template>
            试运行事件流
          </a-button>
          <a-input
            v-model:value="mockEventJson"
            class="w-260px font-mono text-12px"
            placeholder='模拟 $event JSON，如 {"action":"edit"}'
          />
        </div>
        <div class="flex-y-center gap-8">
          <a-button danger :disabled="!draftFlow.length" @click="clearAll">
            清空流程
          </a-button>
          <a-button @click="emits('close')">取消</a-button>
          <a-button type="primary" @click="saveFlow">
            <template #icon><Icon name="i-lucide:check" :size="13" /></template>
            保存事件流
          </a-button>
        </div>
      </div>

      <!-- 主体：左侧可视化画布 + 右侧节点配置 -->
      <div
        class="min-h-0 flex-1 grid grid-cols-[minmax(0,1fr)_340px] overflow-hidden"
      >
        <div
          class="lc-flow-canvas min-h-0 overflow-auto p-24"
          @click="selectedId = undefined"
        >
          <div class="mx-auto flex flex-col items-center pb-24">
            <!-- 开始触发节点 -->
            <div class="lc-flow-pill is-start">
              <Icon name="i-lucide:zap" :size="13" />
              <span>触发：{{ sourceLabel }} / {{ eventLabel }}</span>
            </div>

            <EventFlowBranch
              :nodes="draftFlow"
              :selected-id="selectedId"
              @select="selectedId = $event"
              @update:nodes="draftFlow = $event"
            />

            <!-- 结束节点 -->
            <div class="lc-flow-pill is-end">
              <Icon name="i-lucide:flag" :size="12" />
              <span>结束</span>
            </div>
          </div>
        </div>

        <aside class="min-h-0 border-0 b-l-1-secondary bg-container">
          <Scrollbar class="h-full">
            <div class="p-14">
              <EventFlowNodeConfig
                v-if="selectedNode"
                :node="selectedNode"
                @update="updateSelectedNode"
              />
              <div
                v-else
                class="flex-center flex-col gap-8 py-48 text-center text-xs text-muted"
              >
                <Icon
                  name="i-lucide:mouse-pointer-click"
                  :size="24"
                  class="text-muted/60"
                />
                <div class="text-13px text-secondary font-500">
                  点击画布节点进行配置
                </div>
                <div class="max-w-220px text-11px text-muted">
                  点击连线上的「+」按钮可随时插入请求接口、条件分支、二次确认或组件方法节点
                </div>
              </div>
            </div>
          </Scrollbar>
        </aside>
      </div>

      <!-- 试运行轨迹输出 -->
      <div
        v-if="lastRunLog"
        class="shrink-0 border-0 b-t-1-secondary bg-secondary/50 px-14 py-8"
      >
        <div class="flex-between-center mb-6">
          <span class="inline-flex-y-center gap-6 text-12px font-600 text-main">
            <Icon
              :name="
                lastRunLog.status === 'success'
                  ? 'i-lucide:circle-check'
                  : 'i-lucide:circle-x'
              "
              :size="14"
              :class="
                lastRunLog.status === 'success' ? 'text-success' : 'text-error'
              "
            />
            试运行轨迹（耗时 {{ lastRunLog.duration }}ms · 共
            {{ lastRunLog.entries.length }} 步）
          </span>
          <button
            class="toolbar-icon-button-sm"
            type="button"
            @click="lastRunLog = undefined"
          >
            <Icon name="i-lucide:x" :size="12" />
          </button>
        </div>
        <div class="flex flex-wrap gap-6">
          <span
            v-for="(entry, idx) in lastRunLog.entries"
            :key="`${entry.nodeId}-${idx}`"
            class="inline-flex-y-center gap-5 rounded-5 px-8 py-3 text-11px"
            :class="
              entry.status === 'error'
                ? 'bg-error/10 text-error'
                : entry.status === 'skipped'
                  ? 'bg-container text-muted'
                  : 'bg-container text-main b-1-secondary'
            "
          >
            <span class="font-600">{{ idx + 1 }}. {{ entry.title }}</span>
            <span v-if="entry.branch" class="text-primary">
              [{{ entry.branch }}]
            </span>
            <span v-if="entry.detail" class="text-muted">{{
              entry.detail
            }}</span>
            <span class="text-10px text-muted">{{ entry.duration }}ms</span>
          </span>
        </div>
      </div>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { message } from 'antdv-next'
import { computed, shallowRef, watch } from 'vue'
import { Icon } from '@/components'
import { Scrollbar } from '@wuhu-vue-ui/scrollbar'

import { countEventFlowNodes, clonePlain } from '../../core'
import type { EventFlowRunLog, EventFlowNode } from '../../core'
import { useDesignerContext } from '../../hooks'
import EventFlowBranch from './event-flow-branch.vue'
import EventFlowNodeConfig from './event-flow-node-config.vue'

const props = defineProps<{
  open: boolean
  sourceLabel: string
  eventLabel: string
  eventName: string
  flow?: EventFlowNode[]
}>()

const emits = defineEmits<{
  close: []
  save: [flow: EventFlowNode[]]
}>()

const designer = useDesignerContext()
const draftFlow = shallowRef<EventFlowNode[]>([])
const selectedId = shallowRef<string | undefined>(undefined)
const mockEventJson = shallowRef('')
const running = shallowRef(false)
const lastRunLog = shallowRef<EventFlowRunLog | undefined>(undefined)

const totalNodes = computed(() => countEventFlowNodes(draftFlow.value))

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return
    draftFlow.value = clonePlain(props.flow ?? [])
    selectedId.value = draftFlow.value[0]?.id
    lastRunLog.value = undefined
  }
)

function findNodeById(
  list: EventFlowNode[] | undefined,
  id: string
): EventFlowNode | undefined {
  if (!list?.length) return undefined
  for (const item of list) {
    if (item.id === id) return item
    const found =
      findNodeById(item.trueBranch, id) ??
      findNodeById(item.falseBranch, id) ??
      findNodeById(item.okBranch, id) ??
      findNodeById(item.cancelBranch, id) ??
      findNodeById(item.successBranch, id) ??
      findNodeById(item.errorBranch, id)
    if (found) return found
  }
  return undefined
}

function replaceNodeById(
  list: EventFlowNode[],
  updated: EventFlowNode
): EventFlowNode[] {
  return list.map((item) => {
    if (item.id === updated.id) return updated
    const next: EventFlowNode = { ...item }
    if (next.trueBranch)
      next.trueBranch = replaceNodeById(next.trueBranch, updated)
    if (next.falseBranch) {
      next.falseBranch = replaceNodeById(next.falseBranch, updated)
    }
    if (next.okBranch) next.okBranch = replaceNodeById(next.okBranch, updated)
    if (next.cancelBranch) {
      next.cancelBranch = replaceNodeById(next.cancelBranch, updated)
    }
    if (next.successBranch) {
      next.successBranch = replaceNodeById(next.successBranch, updated)
    }
    if (next.errorBranch) {
      next.errorBranch = replaceNodeById(next.errorBranch, updated)
    }
    return next
  })
}

const selectedNode = computed(() =>
  selectedId.value ? findNodeById(draftFlow.value, selectedId.value) : undefined
)

function updateSelectedNode(updated: EventFlowNode) {
  draftFlow.value = replaceNodeById(draftFlow.value, updated)
}

function clearAll() {
  draftFlow.value = []
  selectedId.value = undefined
}

async function runDryTest() {
  if (!draftFlow.value.length) {
    message.info('当前事件流为空，请先点击「+」添加节点')
    return
  }
  let payload: unknown
  if (mockEventJson.value.trim()) {
    try {
      payload = JSON.parse(mockEventJson.value)
    } catch {
      message.warning('模拟 $event 不是合法 JSON，请检查格式')
      return
    }
  }
  running.value = true
  try {
    lastRunLog.value = await designer.runtime.runEventFlow(draftFlow.value, {
      source: props.sourceLabel,
      eventName: props.eventName,
      payload,
    })
  } finally {
    running.value = false
  }
}

function saveFlow() {
  emits('save', clonePlain(draftFlow.value))
  emits('close')
}
</script>

<style scoped lang="less">
.lc-flow-canvas {
  background-color: rgb(var(--w-bg-page));
  background-image: radial-gradient(
    rgb(var(--w-border-regular) / 70%) 1px,
    transparent 1px
  );
  background-size: 18px 18px;
}

.lc-flow-pill {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  padding: 6px 14px;
  font-size: 12px;
  font-weight: 600;
  border-radius: 999px;

  &.is-start {
    color: #fff;
    background: rgb(var(--w-color-primary));
    box-shadow: 0 4px 12px rgb(var(--w-color-primary) / 28%);
  }

  &.is-end {
    color: rgb(var(--w-text-secondary));
    background: rgb(var(--w-bg-container));
    border: 1px solid rgb(var(--w-border-secondary));
  }
}
</style>
