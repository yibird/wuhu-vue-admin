<template>
  <div class="grid gap-14">
    <section
      v-for="event in definition?.events ?? []"
      :key="event.name"
      class="grid gap-8 rounded-8 b-1-secondary bg-container p-10"
    >
      <div class="flex-between-center gap-6">
        <span class="inline-flex-y-center gap-5 text-xs text-main font-600">
          <Icon name="i-lucide:zap" :size="13" class="text-primary" />
          {{ event.label }}
          <a-tooltip v-if="event.description" :title="event.description">
            <Icon name="i-lucide:help-circle" :size="12" class="text-muted" />
          </a-tooltip>
        </span>
        <a-button
          size="small"
          type="primary"
          @click="openFlowEditor(event.name, event.label)"
        >
          <template #icon
            ><Icon name="i-lucide:workflow" :size="12"
          /></template>
          {{
            flowCountOf(event.name)
              ? `编排事件流 (${flowCountOf(event.name)})`
              : '编排事件流'
          }}
        </a-button>
      </div>

      <!-- 已编排可视化事件流摘要 -->
      <div
        v-if="flowOf(event.name).length"
        class="grid gap-5 rounded-6 bg-primary/5 p-8"
      >
        <div class="flex-between-center text-11px text-primary font-600">
          <span>可视化事件流</span>
          <button
            class="border-0 bg-transparent p-0 text-11px text-error cursor-pointer"
            type="button"
            @click="clearFlow(event.name)"
          >
            清空
          </button>
        </div>
        <div class="flex flex-wrap items-center gap-4">
          <template v-for="(step, sIdx) in flowOf(event.name)" :key="step.id">
            <span
              class="inline-flex-y-center gap-4 rounded-5 bg-container px-6 py-2 text-11px text-main b-1-secondary"
            >
              <Icon
                :name="getEventFlowNodeMeta(step.type).icon"
                :size="11"
                :style="{ color: getEventFlowNodeMeta(step.type).accent }"
              />
              {{ step.title || getEventFlowNodeMeta(step.type).label }}
            </span>
            <Icon
              v-if="sIdx < flowOf(event.name).length - 1"
              name="i-lucide:arrow-right"
              :size="11"
              class="text-muted"
            />
          </template>
        </div>
      </div>

      <!-- 兼容快捷动作绑定 -->
      <div class="grid gap-6 border-0 b-t-1-secondary pt-8">
        <div class="flex-between-center gap-6">
          <span class="text-11px text-muted">快捷动作（可选）</span>
          <a-select
            :value="null"
            size="small"
            class="w-138px"
            placeholder="追加已有动作"
            :options="actionOptions"
            show-search
            option-filter-prop="label"
            @change="addAction(event.name, $event)"
          />
        </div>

        <div v-if="actionsOf(event.name).length" class="grid gap-6">
          <div
            v-for="(actionId, index) in actionsOf(event.name)"
            :key="`${actionId}-${index}`"
            class="rounded-6 b-1-secondary bg-secondary p-8"
          >
            <div class="flex-between-center gap-6">
              <span
                class="inline-flex-y-center gap-5 text-xs text-main font-500"
              >
                <Icon name="i-lucide:bolt" :size="12" class="text-primary" />
                {{ actionLabel(actionId) }}
              </span>
              <div class="flex-y-center gap-2">
                <button
                  class="toolbar-icon-button-sm"
                  type="button"
                  :disabled="index === 0"
                  @click="moveAction(event.name, index, -1)"
                >
                  <Icon name="i-lucide:arrow-up" :size="11" />
                </button>
                <button
                  class="toolbar-icon-button-sm"
                  type="button"
                  :disabled="index === actionsOf(event.name).length - 1"
                  @click="moveAction(event.name, index, 1)"
                >
                  <Icon name="i-lucide:arrow-down" :size="11" />
                </button>
                <button
                  class="toolbar-icon-button-sm"
                  type="button"
                  @click="removeAction(event.name, index)"
                >
                  <Icon name="i-lucide:x" :size="11" />
                </button>
              </div>
            </div>

            <div
              v-if="actionParams(actionId).length"
              class="mt-8 grid gap-8 border-0 b-t-1-secondary pt-8"
            >
              <ActionValueControl
                v-for="param in actionParams(actionId)"
                :key="param.key"
                :field="param"
                :value="actionSchema(actionId)?.params?.[param.key]"
                @update:value="setParam(actionId, param.key, $event)"
              />
            </div>
          </div>
        </div>
      </div>
    </section>

    <div
      v-if="!definition?.events?.length"
      class="py-12 text-center text-xs text-muted"
    >
      该组件无可配置事件
    </div>

    <a-button
      type="dashed"
      block
      :disabled="!definition?.events?.length"
      @click="openCreate(definition?.events?.[0]?.name ?? '')"
    >
      <template #icon><Icon name="i-lucide:plus" :size="14" /></template>
      新建复用的快捷动作
    </a-button>

    <ActionCreate
      :open="createOpen"
      @close="createOpen = false"
      @created="onActionCreated"
    />

    <EventFlow
      :open="flowModalOpen"
      :source-label="node.name || definition?.title || node.type"
      :event-label="editingEventLabel"
      :event-name="editingEventName"
      :flow="flowOf(editingEventName)"
      @close="flowModalOpen = false"
      @save="saveFlow"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { Icon } from '@/components/icon'

import {
  actionRegistry,
  countEventFlowNodes,
  getEventFlowNodeMeta,
  componentRegistry,
  registryVersion,
} from '../../core'
import type {
  EventFlowNode,
  EventSchema,
  FlatNodeRecord,
  ValueSchema,
} from '../../core'
import { useDesignerContext } from '../../hooks'
import EventFlow from '../event-flow/event-flow.vue'
import ActionCreate from './action-create.vue'
import ActionValueControl from './action-value-control.vue'

const props = defineProps<{ node: FlatNodeRecord }>()
const designer = useDesignerContext()
const createOpen = shallowRef(false)
const pendingEvent = shallowRef<string | undefined>(undefined)

const flowModalOpen = shallowRef(false)
const editingEventName = shallowRef('')
const editingEventLabel = shallowRef('')

const definition = computed(() => {
  registryVersion.value
  return componentRegistry.getDefinition(props.node.type)
})

const actionOptions = computed(() =>
  designer.actions.value.map((action) => ({
    label: action.name || action.type,
    value: action.id,
  }))
)

function eventOf(name: string): EventSchema | undefined {
  return props.node.events?.find((item) => item.name === name)
}

function actionsOf(name: string) {
  return eventOf(name)?.actions ?? []
}

function flowOf(name: string): EventFlowNode[] {
  return eventOf(name)?.flow ?? []
}

function flowCountOf(name: string) {
  return countEventFlowNodes(eventOf(name)?.flow)
}

function actionSchema(actionId: string) {
  return designer.actions.value.find((action) => action.id === actionId)
}

function actionLabel(actionId: string) {
  const action = actionSchema(actionId)
  if (!action) return '已删除动作'
  return action.name || actionRegistry.get(action.type)?.label || action.type
}

function actionParams(actionId: string) {
  const action = actionSchema(actionId)
  if (!action) return []
  return actionRegistry.get(action.type)?.params ?? []
}

function commitEvent(
  name: string,
  actions: string[],
  flow: EventFlowNode[] | undefined = flowOf(name)
) {
  const rest = (props.node.events ?? []).filter((item) => item.name !== name)
  const cleanFlow = flow?.length ? flow : undefined
  if (actions.length || cleanFlow) {
    rest.push({ name, actions, flow: cleanFlow })
  }
  designer.setEvents(props.node.id, rest)
}

function openFlowEditor(eventName: string, eventLabel: string) {
  editingEventName.value = eventName
  editingEventLabel.value = eventLabel
  flowModalOpen.value = true
}

function saveFlow(flow: EventFlowNode[]) {
  if (!editingEventName.value) return
  commitEvent(editingEventName.value, actionsOf(editingEventName.value), flow)
}

function clearFlow(eventName: string) {
  commitEvent(eventName, actionsOf(eventName), [])
}

function addAction(eventName: string, actionId: unknown) {
  if (!actionId) return
  commitEvent(eventName, [...actionsOf(eventName), String(actionId)])
}

function removeAction(eventName: string, index: number) {
  commitEvent(
    eventName,
    actionsOf(eventName).filter((_, i) => i !== index)
  )
}

function moveAction(eventName: string, index: number, offset: number) {
  const next = [...actionsOf(eventName)]
  const target = index + offset
  if (target < 0 || target >= next.length) return
  const [item] = next.splice(index, 1)
  next.splice(target, 0, item)
  commitEvent(eventName, next)
}

function setParam(actionId: string, key: string, value: ValueSchema) {
  const next = designer.actions.value.map((action) =>
    action.id === actionId
      ? { ...action, params: { ...action.params, [key]: value } }
      : action
  )
  designer.updateActions(
    next,
    '修改动作参数',
    `action-param:${actionId}:${key}`
  )
}

function openCreate(eventName: string) {
  pendingEvent.value = eventName
  createOpen.value = true
}

function onActionCreated(actionId: string) {
  const eventName = pendingEvent.value ?? definition.value?.events?.[0]?.name
  if (eventName) addAction(eventName, actionId)
  pendingEvent.value = undefined
}
</script>
