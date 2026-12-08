<template>
  <div
    class="drag-overlay-card pointer-events-none select-none rounded-8 bg-container text-main"
    :class="cardLayoutClass"
    :style="cardStyle"
  >
    <!-- 1. 左侧组件库拖出浮层 -->
    <template v-if="overlay.source.kind === 'palette'">
      <span
        class="size-24 flex shrink-0 items-center justify-center rounded-6 bg-primary/12 text-primary"
      >
        <Icon :name="overlay.source.item.icon" :size="14" />
      </span>
      <span class="truncate text-13px font-600">
        {{ overlay.source.item.label }}
      </span>
      <span class="ml-auto shrink-0 text-11px text-secondary font-400">
        松手放置
      </span>
    </template>

    <!-- 2. 容器（分组 / 子表）或高卡片紧凑浮层 -->
    <template v-else-if="overlay.compact">
      <span class="h-22 w-4 shrink-0 rounded-full bg-primary" />
      <Icon
        :name="nodeWidgetModule?.icon || 'i-lucide:box'"
        :size="16"
        class="shrink-0 text-primary"
      />
      <div class="min-w-0 flex flex-1 flex-col gap-2">
        <span class="truncate text-13px font-600 leading-16px">
          {{ overlay.source.node.label || nodeWidgetModule?.label }}
        </span>
        <span class="truncate text-11px text-secondary leading-14px">
          {{ compactNodeMeta }}
        </span>
      </div>
    </template>

    <!-- 3. 展示类组件动态预览浮层 -->
    <component
      :is="nodeWidgetModule.render"
      v-else-if="
        nodeWidgetModule?.category === 'display' && nodeWidgetModule.render
      "
      mode="design"
      :node="overlay.source.node"
      :size="formConfig.size"
    />

    <!-- 4. 常规数据表单节点实景动态预览浮层 -->
    <a-form
      v-else
      :layout="isVertical ? 'vertical' : formConfig.layout"
      :label-align="formConfig.labelAlign"
      :colon="isVertical ? false : formConfig.colon"
      :size="formConfig.size"
    >
      <a-form-item
        class="mb-0!"
        :layout="isVertical ? 'vertical' : 'horizontal'"
        :required="Boolean(overlay.source.node.validation?.required)"
        :extra="overlay.source.node.description || undefined"
        :colon="isVertical ? false : formConfig.colon"
        :label-col="
          isVertical
            ? undefined
            : {
                style: {
                  width: `${overlay.source.node.layout.labelWidth ?? formConfig.labelWidth}px`,
                  maxWidth: '48%',
                },
              }
        "
      >
        <template v-if="!overlay.source.node.layout.labelHidden" #label>
          <span class="truncate">
            {{ overlay.source.node.label || '未命名字段' }}
          </span>
        </template>
        <component
          :is="nodeWidgetModule?.render"
          mode="design"
          :node="overlay.source.node"
          :size="formConfig.size"
        />
      </a-form-item>
    </a-form>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@/components/icon'
import type { FormLayoutConfig } from '@/components/approval-designer'
import type { FormDragOverlayState } from '../../dnd'
import { getWidgetModule } from '../../widgets'

const props = defineProps<{
  /**
   * @desc 当前拖拽浮层状态
   */
  overlay: FormDragOverlayState
  /**
   * @desc 表单全局布局配置
   */
  formConfig: FormLayoutConfig
  /**
   * @desc 当前是否处于移动端/窄屏紧凑视图
   */
  isCompactViewport: boolean
  /**
   * @desc 是否强制垂直标签布局（例如明细子表列拖拽时）
   * @default false
   */
  forceVertical?: boolean
}>()

const nodeWidgetModule = computed(() =>
  props.overlay.source.kind === 'node'
    ? getWidgetModule(props.overlay.source.node.type)
    : null
)

const compactNodeMeta = computed(() => {
  if (props.overlay.source.kind !== 'node' || !nodeWidgetModule.value) return ''
  const childCount = props.overlay.source.node.children?.length ?? 0
  return childCount > 0
    ? `${nodeWidgetModule.value.label} · ${childCount} 个子项`
    : nodeWidgetModule.value.label
})

const isVertical = computed(
  () =>
    Boolean(props.forceVertical) ||
    props.isCompactViewport ||
    props.formConfig.layout === 'vertical'
)

const cardLayoutClass = computed(() => {
  if (props.overlay.source.kind === 'palette') {
    return 'inline-flex h-44 min-w-168 items-center gap-8 px-12'
  }
  if (props.overlay.compact) {
    return 'inline-flex h-50 min-w-224 max-w-320 items-center gap-10 px-14'
  }
  return props.isCompactViewport ? 'px-10 py-10' : 'px-12 py-10'
})

const cardStyle = computed(() => {
  if (props.overlay.source.kind === 'palette' || props.overlay.compact) {
    return {
      transform: `translate3d(${Math.round(props.overlay.offsetX)}px, ${Math.round(props.overlay.offsetY)}px, 0)`,
    }
  }
  return {
    width: `${Math.max(140, Math.round(props.overlay.width))}px`,
    transform: 'scale(1.01)',
  }
})
</script>

<style scoped>
.drag-overlay-card {
  border: 1.5px solid rgb(var(--w-color-primary) / 70%);
  box-shadow:
    0 18px 40px rgb(15 23 42 / 14%),
    0 6px 16px rgb(15 23 42 / 8%),
    0 0 0 1px rgb(var(--w-color-primary) / 14%);
}

:global([data-theme='dark']) .drag-overlay-card {
  box-shadow:
    0 20px 44px rgb(0 0 0 / 68%),
    0 6px 18px rgb(0 0 0 / 48%),
    0 0 0 1px rgb(var(--w-color-primary) / 36%);
}
</style>
