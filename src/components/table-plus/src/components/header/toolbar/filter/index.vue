<template>
  <a-popover
    :open="popoverOpen"
    trigger="click"
    placement="bottomRight"
    :styles="{ container: { padding: 0 } }"
    @open-change="handleOpenChange"
  >
    <template #content>
      <Panel
        v-model:overlay-open="overlayOpen"
        :open="popoverOpen"
        @close="popoverOpen = false"
      />
    </template>
    <a-badge
      :count="activeFilterCount"
      size="small"
      :offset="[-4, 4]"
      color="rgb(var(--w-color-primary))"
    >
      <button
        type="button"
        class="table-plus-toolbar-button"
        :class="{ 'text-primary': activeFilterCount > 0 }"
        aria-label="高级筛选"
      >
        <Icon name="i-lucide:filter" :size="18" />
      </button>
    </a-badge>
  </a-popover>
</template>

<script lang="ts" setup>
import { Icon } from '@/components/icon'
import { useContext } from '@/components/table-plus/src/context'
import Panel from './panel.vue'

const { activeFilterCount } = useContext()

const popoverOpen = ref(false)
const overlayOpen = ref(false)

/**
 * 面板内的下拉选框或日期选择弹层打开期间，忽略外部点击触发的关闭
 */
function handleOpenChange(open: boolean) {
  if (!open && overlayOpen.value) return

  popoverOpen.value = open
}
</script>
