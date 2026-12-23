<template>
  <div class="rounded-7 bg-fill p-10">
    <strong class="text-12px text-primary">流转与批示策略</strong>

    <div class="mt-8 grid gap-8">
      <!-- 退回策略（勾选退回动作时生效） -->
      <div v-if="actions.includes('rollback')" class="grid grid-cols-2 gap-8">
        <label class="block text-12px text-secondary">
          退回目标
          <a-select
            size="small"
            class="mt-5 w-full"
            :options="rollbackTargetOptions"
            :value="routing.rollbackTarget"
            @change="
              (v: unknown) =>
                patchPolicy({ rollbackTarget: v as ApprovalRollbackTarget })
            "
          />
        </label>
        <label class="block text-12px text-secondary">
          退回重提流转
          <a-select
            size="small"
            class="mt-5 w-full"
            :options="rollbackResubmitOptions"
            :value="routing.rollbackResubmitMode"
            @change="
              (v: unknown) =>
                patchPolicy({
                  rollbackResubmitMode: v as ApprovalRollbackResubmitMode,
                })
            "
          />
        </label>
      </div>

      <!-- 加签细分模式（勾选加签动作时生效） -->
      <div v-if="actions.includes('addSigner')">
        <span class="block text-12px text-secondary">允许加签方式</span>
        <a-checkbox-group
          class="mt-6 flex flex-wrap gap-8 text-12px"
          :options="addSignModeOptions"
          :value="routing.addSignModes"
          @change="
            (values: unknown) =>
              patchPolicy({ addSignModes: values as ApprovalAddSignMode[] })
          "
        />
      </div>

      <!-- 撤回策略 -->
      <label class="block text-12px text-secondary">
        节点提交后撤回规则
        <a-select
          size="small"
          class="mt-5 w-full"
          :options="revokePolicyOptions"
          :value="routing.revokePolicy"
          @change="
            (v: unknown) =>
              patchPolicy({ revokePolicy: v as ApprovalRevokePolicy })
          "
        />
      </label>

      <!-- 批示意见约束 -->
      <div class="grid gap-6 b-t-1-secondary/60 pt-8">
        <div class="flex items-center justify-between gap-8">
          <span class="text-12px text-secondary">同意时必填审批意见</span>
          <a-switch
            size="small"
            :checked="routing.commentRequiredOnApprove"
            @update:checked="
              (checked: boolean) =>
                patchPolicy({ commentRequiredOnApprove: checked })
            "
          />
        </div>
        <div class="flex items-center justify-between gap-8">
          <span class="text-12px text-secondary">拒绝 / 退回时必填意见</span>
          <a-switch
            size="small"
            :checked="routing.commentRequiredOnReject"
            @update:checked="
              (checked: boolean) =>
                patchPolicy({ commentRequiredOnReject: checked })
            "
          />
        </div>
      </div>

      <!-- 常用批示语 -->
      <div class="b-t-1-secondary/60 pt-8">
        <span class="block text-12px text-secondary">常用批示语</span>
        <div class="mt-6 flex flex-wrap gap-5">
          <a-tag
            v-for="(item, idx) in routing.quickComments"
            :key="`${item}-${idx}`"
            closable
            class="m-0!"
            @close="removeQuickComment(idx)"
          >
            {{ item }}
          </a-tag>
        </div>
        <div class="mt-6 flex items-center gap-6">
          <a-input
            v-model:value="newComment"
            size="small"
            placeholder="新增批示语后回车"
            @press-enter="addQuickComment"
          />
          <a-button size="small" @click="addQuickComment">添加</a-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type {
  ApprovalActionKey,
  ApprovalAddSignMode,
  ApprovalNodeRoutingPolicy,
  ApprovalRevokePolicy,
  ApprovalRollbackResubmitMode,
  ApprovalRollbackTarget,
} from '../types'

const props = defineProps<{
  routing: ApprovalNodeRoutingPolicy
  actions: readonly ApprovalActionKey[]
}>()

const emits = defineEmits<{
  update: [routing: ApprovalNodeRoutingPolicy]
}>()

const newComment = shallowRef('')

const rollbackTargetOptions: {
  label: string
  value: ApprovalRollbackTarget
}[] = [
  { label: '退回上一节点', value: 'previous' },
  { label: '退回发起节点', value: 'start' },
  { label: '退回任意历史节点', value: 'any' },
]

const rollbackResubmitOptions: {
  label: string
  value: ApprovalRollbackResubmitMode
}[] = [
  { label: '逐级重新审批', value: 'stepByStep' },
  { label: '直达当前退回节点', value: 'directToRejector' },
]

const addSignModeOptions: { label: string; value: ApprovalAddSignMode }[] = [
  { label: '前加签', value: 'before' },
  { label: '后加签', value: 'after' },
  { label: '意见征询', value: 'consult' },
]

const revokePolicyOptions: { label: string; value: ApprovalRevokePolicy }[] = [
  { label: '下一节点未查看可撤回', value: 'beforeRead' },
  { label: '下一节点未提交可撤回', value: 'beforeSubmit' },
  { label: '提交后禁止撤回', value: 'none' },
]

function patchPolicy(patch: Partial<ApprovalNodeRoutingPolicy>) {
  emits('update', {
    ...props.routing,
    ...patch,
  })
}

function addQuickComment() {
  const text = newComment.value.trim()
  if (!text) return
  if (props.routing.quickComments.includes(text)) {
    newComment.value = ''
    return
  }
  patchPolicy({ quickComments: [...props.routing.quickComments, text] })
  newComment.value = ''
}

function removeQuickComment(index: number) {
  patchPolicy({
    quickComments: props.routing.quickComments.filter(
      (_, idx) => idx !== index
    ),
  })
}
</script>
