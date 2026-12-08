<template>
  <a-modal
    :open="open"
    title="新建动作"
    :width="520"
    :destroy-on-hidden="true"
    @ok="submit"
    @cancel="emits('close')"
  >
    <div class="grid gap-12 py-4">
      <label class="grid gap-4">
        <span class="text-xs text-secondary">动作名称</span>
        <a-input v-model:value="name" placeholder="例如：提交成功后提示" />
      </label>
      <label class="grid gap-4">
        <span class="text-xs text-secondary">动作类型</span>
        <a-select
          v-model:value="type"
          :options="typeOptions"
          @change="resetParams"
        />
      </label>
      <div v-if="definition" class="grid gap-10">
        <span class="text-11px text-muted">{{ definition.description }}</span>
        <ActionValueControl
          v-for="param in definition.params"
          :key="param.key"
          :field="param"
          :value="params[param.key]"
          @update:value="updateParam(param.key, $event)"
        />
      </div>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { actionRegistry } from '../../core/runtime'
import { createNodeId } from '../../core/schema'
import { useDesignerContext } from '../../hooks'
import ActionValueControl from './action-value-control.vue'
import type { ValueSchema } from '../../core/schema/types'

const props = defineProps<{ open: boolean }>()
const emits = defineEmits<{
  close: []
  created: [actionId: string]
}>()

const designer = useDesignerContext()
const name = shallowRef('')
const type = shallowRef('showMessage')
const params = shallowRef<Record<string, ValueSchema>>({})

const typeOptions = computed(() =>
  actionRegistry.list().map((item) => ({
    label: item.label,
    value: item.type,
  }))
)

const definition = computed(() => actionRegistry.get(type.value))

function resetParams() {
  const next: Record<string, ValueSchema> = {}
  for (const param of definition.value?.params ?? []) {
    next[param.key] = {
      type: 'value',
      value: param.defaultValue ?? '',
    }
  }
  params.value = next
}

function updateParam(key: string, value: ValueSchema) {
  params.value = { ...params.value, [key]: value }
}

watch(
  () => props.open,
  (open) => {
    if (!open) return
    name.value = ''
    type.value = actionRegistry.list()[0]?.type ?? 'showMessage'
    resetParams()
  }
)

function submit() {
  if (!definition.value) return
  const id = createNodeId('action')
  const actionName = name.value.trim() || definition.value.label
  designer.updateActions(
    [
      ...designer.actions.value,
      {
        id,
        name: actionName,
        type: type.value,
        params: { ...params.value },
      },
    ],
    '新增动作'
  )
  emits('created', id)
  emits('close')
}
</script>
