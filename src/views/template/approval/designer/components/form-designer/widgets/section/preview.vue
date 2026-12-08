<template>
  <section
    class="rounded-8 p-14"
    :class="
      node.componentProps.bordered === false
        ? 'bg-fill/35'
        : 'b-1-secondary bg-container'
    "
  >
    <header
      class="mb-12 flex items-center justify-between gap-8 b-b-1-secondary pb-8"
      :class="
        node.componentProps.collapsible ? 'cursor-pointer select-none' : ''
      "
      @click="node.componentProps.collapsible && emits('toggle-section')"
    >
      <div class="flex items-center gap-7">
        <span class="h-14 w-3 rounded-full bg-primary" />
        <strong class="text-14px text-main font-700">
          {{ node.label }}
        </strong>
        <span
          v-if="node.componentProps.subtitle"
          class="text-12px text-secondary"
        >
          {{ node.componentProps.subtitle }}
        </span>
      </div>
      <Icon
        v-if="node.componentProps.collapsible"
        :name="collapsed ? 'i-lucide:chevron-right' : 'i-lucide:chevron-down'"
        :size="15"
        class="text-secondary"
      />
    </header>

    <div
      v-show="!collapsed"
      class="grid items-start"
      :class="isMobile ? 'grid-cols-1' : 'grid-cols-24'"
      :style="
        isMobile
          ? { rowGap: '14px' }
          : { marginInline: `${-formConfig.gutter / 2}px`, rowGap: '16px' }
      "
    >
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'
import type {
  FormLayoutConfig,
  FormNodeSchema,
} from '@/components/approval-designer'

defineProps<{
  /**
   * @desc 分组节点 Schema
   */
  node: FormNodeSchema
  /**
   * @desc 表单全局布局配置
   */
  formConfig: FormLayoutConfig
  /**
   * @desc 是否为移动端单列模式
   */
  isMobile: boolean
  /**
   * @desc 当前分组是否处于折叠态
   */
  collapsed: boolean
}>()

const emits = defineEmits<{
  'toggle-section': []
}>()
</script>
