<template>
  <div
    v-if="node && !node.meta?.hidden"
    ref="rootEl"
    class="lc-design-node"
    :class="[
      binding.customClassName.value,
      {
        'is-locked': node.meta?.locked,
        'is-condition-hidden': binding.conditionHidden.value,
        'is-container': binding.acceptsChildren.value,
        'is-empty-container':
          binding.acceptsChildren.value && !visibleChildIds.length,
      },
    ]"
    :data-node-id="node.id"
    :data-drop-container="binding.acceptsChildren.value ? node.id : undefined"
    :style="binding.style.value"
    @pointerenter.stop="onEnter"
    @pointerleave.stop="onLeave"
  >
    <div v-if="renderError" class="lc-material-state is-error" data-canvas-ui>
      <Icon name="i-lucide:alert-triangle" :size="14" class="shrink-0" />
      <span class="min-w-0 flex-1 truncate">
        {{ node.type }} 渲染异常：{{ renderError }}
      </span>
      <button
        class="lc-material-state__btn"
        type="button"
        @click.stop="renderError = null"
      >
        重置
      </button>
    </div>

    <div
      v-else-if="binding.materialStatus.value === 'loading'"
      class="lc-material-state is-loading"
    >
      <Icon name="i-lucide:loader-circle" :size="14" class="animate-spin" />
      <span>正在加载物料 {{ node.type }}…</span>
    </div>

    <div
      v-else-if="
        binding.materialStatus.value === 'error' ||
        binding.materialStatus.value === 'missing'
      "
      class="lc-material-state is-error"
      data-canvas-ui
    >
      <Icon name="i-lucide:package-x" :size="14" class="shrink-0" />
      <span class="min-w-0 flex-1 truncate">
        {{
          binding.materialStatus.value === 'missing'
            ? `物料「${node.type}」未注册`
            : binding.materialError.value || `物料「${node.type}」加载失败`
        }}
      </span>
      <button
        v-if="binding.materialStatus.value === 'error'"
        class="lc-material-state__btn"
        type="button"
        @click.stop="binding.retryLoad()"
      >
        重试加载
      </button>
    </div>

    <component
      :is="binding.component.value"
      v-else-if="binding.component.value"
      v-bind="binding.resolvedProps.value"
      :disabled="binding.disabled.value || undefined"
    >
      <template v-if="binding.acceptsChildren.value" #[binding.slotName.value]>
        <DesignNode
          v-for="childId in visibleChildIds"
          :key="childId"
          :node-id="childId"
          :parent-layout="binding.layout.value"
          :parent-direction="binding.direction.value"
          :parent-columns="binding.columns.value"
        />
      </template>
    </component>

    <div
      v-if="binding.acceptsChildren.value && !visibleChildIds.length"
      class="lc-design-node__empty"
    >
      <Icon name="i-lucide:plus" :size="13" />
      <span
        >拖入组件到{{
          node.name || binding.definition.value?.title || '容器'
        }}</span
      >
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onErrorCaptured,
  onMounted,
  shallowRef,
  toRef,
  watch,
} from 'vue'
import { Icon } from '@/components/icon'
import { useDesignerContext } from '../../hooks/useDesignerContext'
import { useNodeBinding } from '../../hooks/useNodeBinding'
import type { LayoutMode } from '../../core/schema/types'

const props = withDefaults(
  defineProps<{
    nodeId: string
    parentLayout?: LayoutMode
    parentDirection?: 'row' | 'column'
    parentColumns?: number
  }>(),
  {
    parentLayout: 'block',
    parentDirection: undefined,
    parentColumns: undefined,
  }
)

const designer = useDesignerContext()
const rootEl = shallowRef<HTMLElement | null>(null)
const renderError = shallowRef<string | null>(null)

// 细粒度订阅：仅订阅当前节点记录与直接子节点 ID 列表，兄弟/父级编辑零重渲染
const node = computed(
  () => designer.activeDoc.value.getNodeRef(props.nodeId)?.value
)
const childIds = computed(
  () => designer.activeDoc.value.getChildrenRef(props.nodeId).value
)
const visibleChildIds = computed(() => {
  const doc = designer.activeDoc.value
  return childIds.value.filter((id) => !doc.getNode(id)?.meta?.hidden)
})

const binding = useNodeBinding(node, {
  parentLayout: toRef(props, 'parentLayout'),
  parentDirection: toRef(props, 'parentDirection'),
  parentColumns: toRef(props, 'parentColumns'),
  mode: 'design',
})

onErrorCaptured((error) => {
  renderError.value = error instanceof Error ? error.message : String(error)
  return false
})

onMounted(() => {
  if (rootEl.value) {
    designer.registerNodeElement(props.nodeId, rootEl.value)
  }
})

watch(rootEl, (el) => {
  designer.registerNodeElement(props.nodeId, el)
})

onBeforeUnmount(() => {
  designer.registerNodeElement(props.nodeId, null)
})

function onEnter() {
  designer.hoveredId.value = props.nodeId
}

function onLeave() {
  if (designer.hoveredId.value === props.nodeId) {
    designer.hoveredId.value = undefined
  }
}
</script>

<style scoped lang="less">
.lc-design-node {
  position: relative;
  box-sizing: border-box;
  min-width: 0;

  /* 设计态拦截内部原生表单控件交互，子节点与远程重试按钮保持可交互 */
  & > :deep(*) {
    pointer-events: none;
  }

  & :deep(.lc-design-node),
  & > :deep([data-canvas-ui]) {
    pointer-events: auto;
  }

  &.is-empty-container {
    min-height: 52px;
  }

  &.is-locked {
    cursor: not-allowed;
  }

  &.is-condition-hidden > :deep(*) {
    opacity: 0.42;
  }
}

.lc-design-node__empty {
  display: flex;
  gap: 5px;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 8px 12px;
  font-size: 12px;
  color: rgb(var(--w-text-muted));
  pointer-events: none;
  background: rgb(var(--w-bg-secondary) / 55%);
  border: 1px dashed rgb(var(--w-border-regular));
  border-radius: 6px;
}

.lc-material-state {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 10px 12px;
  font-size: 12px;
  border-radius: 8px;

  &.is-loading {
    color: rgb(var(--w-text-secondary));
    background: rgb(var(--w-bg-secondary));
    border: 1px dashed rgb(var(--w-border-regular));
  }

  &.is-error {
    color: rgb(var(--w-color-error));
    background: rgb(var(--w-color-error) / 6%);
    border: 1px solid rgb(var(--w-color-error) / 30%);
  }
}

.lc-material-state__btn {
  flex: none;
  padding: 2px 8px;
  font-size: 11px;
  color: rgb(var(--w-color-error));
  cursor: pointer;
  background: rgb(var(--w-bg-container));
  border: 1px solid rgb(var(--w-color-error) / 35%);
  border-radius: 4px;

  &:hover {
    background: rgb(var(--w-color-error) / 10%);
  }
}
</style>
