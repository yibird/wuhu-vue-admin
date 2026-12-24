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
    <button type="button" class="table-plus-toolbar-button" aria-label="列设置">
      <Icon name="i-lucide:columns-3" :size="18" />
    </button>
  </a-popover>
</template>

<script lang="ts" setup>
import { Icon } from '@/components/icon'
import Panel from './panel.vue'

const popoverOpen = ref(false)
const overlayOpen = ref(false)

/**
 * 面板内的浮层打开期间忽略外部点击触发的关闭
 *
 * 预设下拉、预设弹窗与删除确认都渲染在 body 上,点击它们会被浮层判定为外部点击;
 * 若不拦截,操作完浮层后列设置面板会一并消失,用户需要重新打开。
 */
function handleOpenChange(open: boolean) {
  if (!open && overlayOpen.value) return

  popoverOpen.value = open
}
</script>
