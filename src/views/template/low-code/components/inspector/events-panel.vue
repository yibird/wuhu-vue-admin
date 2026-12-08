<template>
  <div class="grid gap-14">
    <section
      v-for="event in definition?.events ?? []"
      :key="event.name"
      class="grid gap-8"
    >
      <div class="flex-between-center gap-6">
        <span class="inline-flex-y-center gap-4 text-xs text-main font-600">
          {{ event.label }}
          <a-tooltip v-if="event.description" :title="event.description">
            <Icon name="i-lucide:help-circle" :size="12" class="text-muted" />
          </a-tooltip>
        </span>
        <a-select
          :value="null"
          class="w-150px"
          placeholder="绑定已有动作"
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
            <span class="inline-flex-y-center gap-5 text-xs text-main font-500">
              <Icon name="i-lucide:zap" :size="12" class="text-primary" />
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
      <div v-else class="text-11px text-muted">暂未绑定动作</div>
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
      新建动作并绑定
    </a-button>

    <ActionCreateModal
      :open="createOpen"
      @close="createOpen = false"
      @created="onActionCreated"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { Icon } from '@/components/icon'
import { actionRegistry } from '../../core/runtime'
import { componentRegistry, registryVersion } from '../../core/registry'
import { useDesignerContext } from '../../hooks'
import ActionCreateModal from './action-create-modal.vue'
import ActionValueControl from './action-value-control.vue'
import type { FlatNodeRecord, ValueSchema } from '../../core/schema/types'

const props = defineProps<{ node: FlatNodeRecord }>()
const designer = useDesignerContext()
const createOpen = shallowRef(false)
const pendingEvent = shallowRef<string | undefined>(undefined)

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

function actionsOf(name: string) {
  return props.node.events?.find((item) => item.name === name)?.actions ?? []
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

function commitEvent(name: string, actions: string[]) {
  const rest = (props.node.events ?? []).filter((item) => item.name !== name)
  if (actions.length) rest.push({ name, actions })
  designer.setEvents(props.node.id, rest)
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
