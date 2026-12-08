<template>
  <div
    v-if="binding.visible.value"
    class="lc-runtime-node"
    :class="binding.customClassName.value"
    :style="binding.style.value"
  >
    <div v-if="renderError" class="lc-node-fallback is-error">
      <Icon name="i-lucide:alert-triangle" :size="14" class="shrink-0" />
      <span class="min-w-0 flex-1 truncate">
        组件 {{ node.type }} 渲染异常：{{ renderError }}
      </span>
      <button
        class="lc-node-fallback__btn"
        type="button"
        @click="resetRenderError"
      >
        重试
      </button>
    </div>

    <div
      v-else-if="binding.materialStatus.value === 'loading'"
      class="lc-node-fallback is-loading"
    >
      <Icon name="i-lucide:loader-circle" :size="14" class="animate-spin" />
      <span>正在加载远程物料 {{ node.type }}…</span>
    </div>

    <div
      v-else-if="
        binding.materialStatus.value === 'error' ||
        binding.materialStatus.value === 'missing'
      "
      class="lc-node-fallback is-error"
    >
      <Icon name="i-lucide:package-x" :size="14" class="shrink-0" />
      <span class="min-w-0 flex-1 truncate">
        {{
          binding.materialStatus.value === 'missing'
            ? `未注册的物料：${node.type}`
            : binding.materialError.value || `物料 ${node.type} 加载失败`
        }}
      </span>
      <button
        v-if="binding.materialStatus.value === 'error'"
        class="lc-node-fallback__btn"
        type="button"
        @click="binding.retryLoad()"
      >
        重试加载
      </button>
    </div>

    <component
      :is="binding.component.value"
      v-else-if="binding.component.value"
      v-bind="binding.resolvedProps.value"
      :disabled="binding.disabled.value || undefined"
      v-on="binding.listeners.value"
    >
      <template v-if="binding.acceptsChildren.value" #[binding.slotName.value]>
        <RuntimeNode
          v-for="child in node.children"
          :key="child.id"
          :node="child"
          :parent-layout="binding.layout.value"
          :parent-direction="binding.direction.value"
          :parent-columns="binding.columns.value"
        />
      </template>
    </component>
  </div>
</template>

<script setup lang="ts">
import { onErrorCaptured, shallowRef, toRef } from 'vue'
import { Icon } from '@/components/icon'
import { useNodeBinding } from '../../hooks/useNodeBinding'
import type { ComponentSchema, LayoutMode } from '../../core/schema/types'

const props = withDefaults(
  defineProps<{
    node: ComponentSchema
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

const renderError = shallowRef<string | null>(null)

onErrorCaptured((error) => {
  renderError.value = error instanceof Error ? error.message : String(error)
  return false
})

function resetRenderError() {
  renderError.value = null
}

const binding = useNodeBinding(toRef(props, 'node'), {
  parentLayout: toRef(props, 'parentLayout'),
  parentDirection: toRef(props, 'parentDirection'),
  parentColumns: toRef(props, 'parentColumns'),
  mode: 'runtime',
})
</script>

<style scoped lang="less">
.lc-runtime-node {
  box-sizing: border-box;
  min-width: 0;
}

.lc-node-fallback {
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
    border: 1px solid rgb(var(--w-color-error) / 28%);
  }
}

.lc-node-fallback__btn {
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
