<template>
  <BaseNode
    :detail-items="detailItems"
    kind-label="办理节点"
    :node="node"
    :selected="selected"
    :summary-items="summaryItems"
  />
</template>

<script setup lang="ts">
import BaseNode from './base-node.vue'
import {
  formatActionCount,
  formatAssigneeDetail,
  formatPrimaryAssigneeMode,
  formatTimeout,
} from './node-formatters'
import type { ApprovalNodeViewProps } from './types'

const props = defineProps<ApprovalNodeViewProps>()

const summaryItems = computed(() => [
  '业务办理',
  formatPrimaryAssigneeMode(props.node),
  formatTimeout(props.node),
])

const detailItems = computed(() => [
  formatAssigneeDetail(props.node),
  formatActionCount(props.node),
])
</script>
