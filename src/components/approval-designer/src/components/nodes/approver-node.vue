<template>
  <BaseNode
    :detail-items="detailItems"
    kind-label="审批节点"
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
  multiModeText,
} from './node-formatters'
import type { ApprovalNodeViewProps } from './types'

const props = defineProps<ApprovalNodeViewProps>()

const summaryItems = computed(() => [
  formatPrimaryAssigneeMode(props.node),
  multiModeText[props.node.config.assignee.multiMode],
  formatTimeout(props.node),
])

const detailItems = computed(() => [
  formatAssigneeDetail(props.node),
  formatActionCount(props.node),
])
</script>
