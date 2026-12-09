<template>
  <div class="lc-flow-branch">
    <template v-for="(node, index) in nodes" :key="node.id">
      <!-- 节点前插入按钮 -->
      <div class="lc-flow-connector">
        <span class="lc-flow-line" />
        <a-popover
          :open="pickerIndex === index"
          trigger="click"
          placement="right"
          @open-change="(v: boolean) => (pickerIndex = v ? index : null)"
        >
          <template #content>
            <div class="w-290px grid gap-10">
              <div
                v-for="group in nodeGroups"
                :key="group.category"
                class="grid gap-5"
              >
                <div class="text-11px text-muted font-600">
                  {{ group.category }}
                </div>
                <div class="grid grid-cols-2 gap-5">
                  <button
                    v-for="item in group.items"
                    :key="item.type"
                    class="lc-flow-pick-btn"
                    type="button"
                    @click="insertNodeAt(index, item.type)"
                  >
                    <span
                      class="size-20 flex-center shrink-0 rounded-5"
                      :style="{
                        background: `${item.accent}18`,
                        color: item.accent,
                      }"
                    >
                      <Icon :name="item.icon" :size="12" />
                    </span>
                    <span class="truncate">{{ item.label }}</span>
                  </button>
                </div>
              </div>
            </div>
          </template>
          <button
            class="lc-flow-add-btn"
            type="button"
            title="在此处插入动作节点"
          >
            <Icon name="i-lucide:plus" :size="12" />
          </button>
        </a-popover>
        <span class="lc-flow-line" />
      </div>

      <!-- 节点卡片 -->
      <div
        class="lc-flow-card"
        :class="{
          'is-selected': selectedId === node.id,
          'is-disabled': node.enabled === false,
        }"
        :style="{ '--lc-node-accent': metaOf(node.type).accent }"
        @click.stop="emits('select', node.id)"
      >
        <div class="lc-flow-card__head">
          <span
            class="size-22 flex-center shrink-0 rounded-6"
            :style="{
              background: `${metaOf(node.type).accent}18`,
              color: metaOf(node.type).accent,
            }"
          >
            <Icon :name="metaOf(node.type).icon" :size="13" />
          </span>
          <span class="min-w-0 flex-1 truncate text-12px text-main font-600">
            {{ node.title || metaOf(node.type).label }}
          </span>
          <div class="lc-flow-card__actions" @click.stop>
            <button
              class="lc-flow-mini-btn"
              type="button"
              :title="node.enabled === false ? '启用节点' : '禁用节点'"
              @click="toggleEnabled(index)"
            >
              <Icon
                :name="
                  node.enabled === false ? 'i-lucide:eye-off' : 'i-lucide:eye'
                "
                :size="11"
              />
            </button>
            <button
              class="lc-flow-mini-btn"
              type="button"
              title="上移"
              :disabled="index === 0"
              @click="moveNode(index, -1)"
            >
              <Icon name="i-lucide:arrow-up" :size="11" />
            </button>
            <button
              class="lc-flow-mini-btn"
              type="button"
              title="下移"
              :disabled="index === nodes.length - 1"
              @click="moveNode(index, 1)"
            >
              <Icon name="i-lucide:arrow-down" :size="11" />
            </button>
            <button
              class="lc-flow-mini-btn is-danger"
              type="button"
              title="删除节点"
              @click="removeNode(index)"
            >
              <Icon name="i-lucide:trash-2" :size="11" />
            </button>
          </div>
        </div>
        <div class="lc-flow-card__summary">
          {{ summaryOf(node) }}
        </div>
      </div>

      <!-- 分支子通道 -->
      <div v-if="branchSpecsOf(node).length" class="lc-flow-branches">
        <div
          v-for="branch in branchSpecsOf(node)"
          :key="branch.key"
          class="lc-flow-lane"
        >
          <span class="lc-flow-lane__badge" :class="`is-${branch.tone}`">
            {{ branch.label }}
          </span>
          <EventFlowBranch
            :nodes="branch.list"
            :selected-id="selectedId"
            @select="emits('select', $event)"
            @update:nodes="updateBranch(index, branch.key, $event)"
          />
        </div>
      </div>
    </template>

    <!-- 尾部追加按钮 -->
    <div class="lc-flow-connector">
      <span class="lc-flow-line" />
      <a-popover
        :open="pickerIndex === nodes.length"
        trigger="click"
        placement="right"
        @open-change="(v: boolean) => (pickerIndex = v ? nodes.length : null)"
      >
        <template #content>
          <div class="w-290px grid gap-10">
            <div
              v-for="group in nodeGroups"
              :key="group.category"
              class="grid gap-5"
            >
              <div class="text-11px text-muted font-600">
                {{ group.category }}
              </div>
              <div class="grid grid-cols-2 gap-5">
                <button
                  v-for="item in group.items"
                  :key="item.type"
                  class="lc-flow-pick-btn"
                  type="button"
                  @click="insertNodeAt(nodes.length, item.type)"
                >
                  <span
                    class="size-20 flex-center shrink-0 rounded-5"
                    :style="{
                      background: `${item.accent}18`,
                      color: item.accent,
                    }"
                  >
                    <Icon :name="item.icon" :size="12" />
                  </span>
                  <span class="truncate">{{ item.label }}</span>
                </button>
              </div>
            </div>
          </div>
        </template>
        <button class="lc-flow-add-btn" type="button" title="追加动作节点">
          <Icon name="i-lucide:plus" :size="12" />
        </button>
      </a-popover>
      <span class="lc-flow-line" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { shallowRef } from 'vue'
import { Icon } from '@/components/icon'

import {
  createEventFlowNode,
  EVENT_FLOW_NODE_META,
  getEventFlowNodeMeta,
} from '../../core'
import type { EventFlowNode, EventFlowNodeType } from '../../core'

defineOptions({ name: 'EventFlowBranch' })

const props = defineProps<{
  nodes: EventFlowNode[]
  selectedId?: string
}>()

const emits = defineEmits<{
  'update:nodes': [nodes: EventFlowNode[]]
  select: [nodeId: string]
}>()

const pickerIndex = shallowRef<number | null>(null)

const categories = ['数据与逻辑', '组件交互', '页面与反馈'] as const
const nodeGroups = categories.map((category) => ({
  category,
  items: EVENT_FLOW_NODE_META.filter((item) => item.category === category),
}))

type BranchKey =
  | 'trueBranch'
  | 'falseBranch'
  | 'okBranch'
  | 'cancelBranch'
  | 'successBranch'
  | 'errorBranch'

function metaOf(type: EventFlowNodeType) {
  return getEventFlowNodeMeta(type)
}

function branchSpecsOf(node: EventFlowNode): {
  key: BranchKey
  label: string
  tone: 'success' | 'warning' | 'danger' | 'primary' | 'muted'
  list: EventFlowNode[]
}[] {
  if (node.type === 'condition') {
    return [
      {
        key: 'trueBranch',
        label: '满足条件 (True)',
        tone: 'success',
        list: node.trueBranch ?? [],
      },
      {
        key: 'falseBranch',
        label: '不满足 (False)',
        tone: 'warning',
        list: node.falseBranch ?? [],
      },
    ]
  }
  if (node.type === 'confirm') {
    return [
      {
        key: 'okBranch',
        label: '点击确定',
        tone: 'primary',
        list: node.okBranch ?? [],
      },
      {
        key: 'cancelBranch',
        label: '点击取消',
        tone: 'muted',
        list: node.cancelBranch ?? [],
      },
    ]
  }
  if (node.type === 'requestApi') {
    return [
      {
        key: 'successBranch',
        label: '请求成功',
        tone: 'success',
        list: node.successBranch ?? [],
      },
      {
        key: 'errorBranch',
        label: '请求失败',
        tone: 'danger',
        list: node.errorBranch ?? [],
      },
    ]
  }
  return []
}

function summaryOf(node: EventFlowNode): string {
  const cfg = node.config ?? {}
  switch (node.type) {
    case 'requestApi':
      return cfg.queryId ? `执行查询：${String(cfg.queryId)}` : '未选择接口查询'
    case 'setVariable':
      return cfg.name
        ? `${String(cfg.name)} = ${String(cfg.value ?? '""')}`
        : '点击配置变量名与赋值'
    case 'condition':
      return cfg.mode === 'compare'
        ? `${String(cfg.left || '?')} ${String(cfg.operator || 'eq')} ${String(cfg.right ?? '')}`
        : `表达式：${String(cfg.expression || '未填写')}`
    case 'confirm':
      return String(cfg.title || '二次确认弹窗')
    case 'componentMethod':
      return cfg.targetNodeId
        ? `${String(cfg.targetNodeId)}.${String(cfg.method || 'open')}()`
        : '点击选择目标组件与方法'
    case 'showMessage':
      return `[${String(cfg.type || 'success')}] ${String(cfg.content || '消息提示')}`
    case 'showNotification':
      return String(cfg.title || '系统通知')
    case 'navigate':
      return cfg.mode === 'page'
        ? `切换页面：${String(cfg.pageId || '未选择')}`
        : `跳转路由：${String(cfg.path || '未填写')}`
    case 'openUrl':
      return String(cfg.url || '未填写链接')
    case 'delay':
      return `等待 ${Number(cfg.ms ?? 500)} ms`
    case 'runScript':
      return String(cfg.expression || '$prev')
    case 'copy':
      return String(cfg.text || '未填写复制文本')
    case 'reloadPage':
      return '重新拉取页面自动查询'
    default:
      return ''
  }
}

function insertNodeAt(index: number, type: EventFlowNodeType) {
  const created = createEventFlowNode(type)
  const next = [...props.nodes]
  next.splice(index, 0, created)
  pickerIndex.value = null
  emits('update:nodes', next)
  emits('select', created.id)
}

function removeNode(index: number) {
  const next = props.nodes.filter((_, i) => i !== index)
  emits('update:nodes', next)
}

function moveNode(index: number, offset: number) {
  const target = index + offset
  if (target < 0 || target >= props.nodes.length) return
  const next = [...props.nodes]
  const [item] = next.splice(index, 1)
  next.splice(target, 0, item)
  emits('update:nodes', next)
}

function toggleEnabled(index: number) {
  const next = props.nodes.map((item, i) =>
    i === index ? { ...item, enabled: item.enabled === false } : item
  )
  emits('update:nodes', next)
}

function updateBranch(index: number, key: BranchKey, list: EventFlowNode[]) {
  const next = props.nodes.map((item, i) =>
    i === index ? { ...item, [key]: list } : item
  )
  emits('update:nodes', next)
}
</script>

<style scoped lang="less">
.lc-flow-branch {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.lc-flow-connector {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.lc-flow-line {
  width: 2px;
  height: 14px;
  background: rgb(var(--w-border-regular));
}

.lc-flow-add-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  color: rgb(var(--w-color-primary));
  cursor: pointer;
  background: rgb(var(--w-bg-container));
  border: 1.5px solid rgb(var(--w-color-primary) / 45%);
  border-radius: 999px;
  transition:
    transform 140ms ease,
    background-color 140ms ease,
    color 140ms ease;

  &:hover {
    color: #fff;
    background: rgb(var(--w-color-primary));
    transform: scale(1.1);
  }
}

.lc-flow-pick-btn {
  display: flex;
  gap: 6px;
  align-items: center;
  min-width: 0;
  padding: 6px 8px;
  font-size: 12px;
  color: rgb(var(--w-text-regular));
  cursor: pointer;
  background: rgb(var(--w-bg-container));
  border: 1px solid rgb(var(--w-border-secondary));
  border-radius: 6px;
  transition:
    border-color 140ms ease,
    background-color 140ms ease;

  &:hover {
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-color-primary) / 5%);
    border-color: rgb(var(--w-color-primary) / 45%);
  }
}

.lc-flow-card {
  position: relative;
  width: 244px;
  padding: 9px 11px;
  cursor: pointer;
  background: rgb(var(--w-bg-container));
  border: 1px solid rgb(var(--w-border-secondary));
  border-left: 3px solid var(--lc-node-accent, rgb(var(--w-color-primary)));
  border-radius: 8px;
  box-shadow: 0 2px 8px rgb(15 23 42 / 5%);
  transition:
    border-color 140ms ease,
    box-shadow 140ms ease;

  &:hover {
    border-color: rgb(var(--w-color-primary) / 55%);
    border-left-color: var(--lc-node-accent, rgb(var(--w-color-primary)));
  }

  &.is-selected {
    border-color: rgb(var(--w-color-primary));
    box-shadow: 0 0 0 2px rgb(var(--w-color-primary) / 18%);
  }

  &.is-disabled {
    opacity: 0.52;
  }
}

.lc-flow-card__head {
  display: flex;
  gap: 7px;
  align-items: center;
}

.lc-flow-card__actions {
  display: none;
  flex: none;
  gap: 2px;
  align-items: center;
}

.lc-flow-card:hover .lc-flow-card__actions,
.lc-flow-card.is-selected .lc-flow-card__actions {
  display: inline-flex;
}

.lc-flow-mini-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  color: rgb(var(--w-text-secondary));
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 4px;

  &:hover:not(:disabled) {
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-color-primary) / 10%);
  }

  &.is-danger:hover {
    color: rgb(var(--w-color-error));
    background: rgb(var(--w-color-error) / 10%);
  }

  &:disabled {
    color: rgb(var(--w-text-disabled));
    cursor: not-allowed;
  }
}

.lc-flow-card__summary {
  margin-top: 6px;
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  color: rgb(var(--w-text-muted));
  white-space: nowrap;
}

.lc-flow-branches {
  position: relative;
  display: flex;
  gap: 24px;
  align-items: flex-start;
  justify-content: center;
  padding: 16px 14px 10px;
  margin-top: 12px;
  background: rgb(var(--w-bg-secondary) / 55%);
  border: 1px dashed rgb(var(--w-border-regular));
  border-radius: 10px;
}

.lc-flow-lane {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 244px;
}

.lc-flow-lane__badge {
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 600;
  border-radius: 999px;

  &.is-success {
    color: rgb(var(--w-color-success));
    background: rgb(var(--w-color-success) / 12%);
  }

  &.is-warning {
    color: rgb(var(--w-color-warning));
    background: rgb(var(--w-color-warning) / 12%);
  }

  &.is-danger {
    color: rgb(var(--w-color-error));
    background: rgb(var(--w-color-error) / 12%);
  }

  &.is-primary {
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-color-primary) / 12%);
  }

  &.is-muted {
    color: rgb(var(--w-text-secondary));
    background: rgb(var(--w-bg-container));
    border: 1px solid rgb(var(--w-border-secondary));
  }
}
</style>
