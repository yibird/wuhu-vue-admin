<template>
  <a-drawer v-model:open="open" title="流程代理（出差委托）" :width="540">
    <div class="flex flex-col gap-14">
      <div class="rounded-8 b-1-secondary bg-fill/45 p-12 grid gap-10">
        <strong class="text-13px text-main">新增代理规则</strong>
        <div class="grid grid-cols-2 gap-8">
          <label class="block text-12px text-secondary">
            委托人（原审批人）
            <a-input
              v-model:value="form.delegatorName"
              class="mt-4"
              placeholder="例如：王芳"
            />
          </label>
          <label class="block text-12px text-secondary">
            代理人（代审人）
            <a-input
              v-model:value="form.delegateeName"
              class="mt-4"
              placeholder="例如：李明"
            />
          </label>
        </div>

        <label class="block text-12px text-secondary">
          生效审批流范围
          <a-select
            v-model:value="form.definitionId"
            class="mt-4 w-full"
            :options="scopeOptions"
          />
        </label>

        <div class="grid grid-cols-2 gap-8">
          <label class="block text-12px text-secondary">
            生效开始日期
            <a-input
              v-model:value="form.startDate"
              class="mt-4"
              placeholder="YYYY-MM-DD"
            />
          </label>
          <label class="block text-12px text-secondary">
            生效结束日期
            <a-input
              v-model:value="form.endDate"
              class="mt-4"
              placeholder="YYYY-MM-DD"
            />
          </label>
        </div>

        <label class="block text-12px text-secondary">
          委托原因
          <a-input
            v-model:value="form.reason"
            class="mt-4"
            placeholder="如：出差 / 休假期间代理审批（可选）"
          />
        </label>

        <div class="flex justify-end">
          <a-button type="primary" :loading="submitting" @click="handleCreate">
            <template #icon><Icon name="i-lucide:plus" :size="14" /></template>
            创建代理规则
          </a-button>
        </div>
      </div>

      <div class="flex items-center justify-between">
        <strong class="text-13px text-main">
          当前代理规则（{{ delegations.length }} 条）
        </strong>
        <span class="text-11px text-secondary">
          生效期间待办自动转派给代理人并保留代理留痕
        </span>
      </div>

      <a-empty v-if="delegations.length === 0" description="暂无流程代理规则" />
      <div v-else class="grid gap-10">
        <article
          v-for="item in delegations"
          :key="item.id"
          class="rounded-8 b-1-secondary bg-container p-12"
          :class="{ 'opacity-65': !item.enabled }"
        >
          <div class="flex items-center justify-between gap-8">
            <div class="flex items-center gap-6 min-w-0">
              <strong class="text-13px text-main">
                {{ item.delegatorName }}
              </strong>
              <Icon
                name="i-lucide:arrow-right"
                :size="13"
                class="shrink-0 text-primary"
              />
              <strong class="text-13px text-primary">
                {{ item.delegateeName }}
              </strong>
              <a-tag :color="item.enabled ? 'success' : 'default'" class="m-0!">
                {{ item.enabled ? '生效中' : '已停用' }}
              </a-tag>
            </div>
            <div class="flex items-center gap-6">
              <a-switch
                size="small"
                :checked="item.enabled"
                @update:checked="
                  (checked: boolean) => emits('toggle', item.id, checked)
                "
              />
              <a-popconfirm
                title="确定删除该代理规则吗？"
                ok-text="删除"
                cancel-text="取消"
                @confirm="emits('remove', item.id)"
              >
                <a-button danger size="small" type="text">
                  <Icon name="i-lucide:trash-2" :size="14" />
                </a-button>
              </a-popconfirm>
            </div>
          </div>

          <div
            class="mt-6 flex flex-wrap items-center gap-8 text-11px text-secondary"
          >
            <span class="rounded-4 bg-fill px-6 py-2">
              范围：{{ item.definitionName }}
            </span>
            <span class="rounded-4 bg-fill px-6 py-2 tabular-nums">
              {{ item.startDate }} 至 {{ item.endDate }}
            </span>
          </div>
          <p v-if="item.reason" class="m-0 mt-6 text-12px text-regular">
            {{ item.reason }}
          </p>
        </article>
      </div>
    </div>
  </a-drawer>
</template>

<script setup lang="ts">
import dayjs from 'dayjs'
import { message } from 'antdv-next'
import { Icon } from '@/components/icon'
import type {
  ApprovalDelegationResp,
  CreateApprovalDelegationReq,
} from '@/apis'

const props = defineProps<{
  delegations: readonly ApprovalDelegationResp[]
  definitionOptions: readonly { label: string; value: string }[]
  submitting?: boolean
}>()

const emits = defineEmits<{
  create: [payload: CreateApprovalDelegationReq]
  toggle: [id: string, enabled: boolean]
  remove: [id: string]
}>()

const open = defineModel<boolean>('open', { required: true })

const scopeOptions = computed(() => [
  { label: '全部审批流', value: 'all' },
  ...props.definitionOptions,
])

const form = reactive({
  delegatorName: '',
  delegateeName: '',
  definitionId: 'all',
  startDate: dayjs().format('YYYY-MM-DD'),
  endDate: dayjs().add(7, 'day').format('YYYY-MM-DD'),
  reason: '',
})

function handleCreate() {
  const delegatorName = form.delegatorName.trim()
  const delegateeName = form.delegateeName.trim()
  if (!delegatorName || !delegateeName) {
    message.error('请填写委托人与代理人')
    return
  }
  if (delegatorName === delegateeName) {
    message.error('委托人与代理人不能为同一人')
    return
  }
  if (!form.startDate.trim() || !form.endDate.trim()) {
    message.error('请填写生效时间区间')
    return
  }
  const scope = scopeOptions.value.find(
    (opt) => opt.value === form.definitionId
  )
  emits('create', {
    delegatorName,
    delegateeName,
    definitionId: form.definitionId,
    definitionName: scope?.label ?? '全部审批流',
    startDate: form.startDate.trim(),
    endDate: form.endDate.trim(),
    reason: form.reason.trim(),
  })
  form.delegatorName = ''
  form.delegateeName = ''
  form.reason = ''
}
</script>
