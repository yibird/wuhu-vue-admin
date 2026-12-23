<template>
  <a-modal
    v-model:open="open"
    title="发布审批表单"
    :width="580"
    :confirm-loading="confirmLoading"
    ok-text="确认发布"
    cancel-text="取消"
    :destroy-on-hidden="true"
    @ok="handleSubmit"
  >
    <div class="flex flex-col gap-14 pt-4">
      <!-- 发布概览 -->
      <div
        class="grid grid-cols-3 gap-8 rounded-8 b-1-secondary bg-fill/45 px-12 py-10"
      >
        <div class="flex flex-col gap-2">
          <span class="text-11px text-secondary">表单字段</span>
          <strong class="text-15px text-main font-700 tabular-nums">
            {{ fieldCount }} 个
          </strong>
        </div>
        <div class="flex flex-col gap-2">
          <span class="text-11px text-secondary">联动规则</span>
          <strong class="text-15px text-main font-700 tabular-nums">
            {{ ruleCount }} 条
          </strong>
        </div>
        <div class="flex flex-col gap-2">
          <span class="text-11px text-secondary">审批节点</span>
          <strong class="text-15px text-main font-700 tabular-nums">
            {{ nodeCount }} 个
          </strong>
        </div>
      </div>

      <a-form layout="vertical" class="publish-form">
        <div class="grid grid-cols-1 gap-x-12 sm:grid-cols-2">
          <a-form-item label="审批表单名称" required>
            <a-input
              v-model:value="formState.name"
              :maxlength="30"
              placeholder="例如：费用报销审批"
              show-count
            />
          </a-form-item>

          <a-form-item label="所属分组" required>
            <a-select
              v-model:value="formState.categoryId"
              :options="categoryOptions"
              placeholder="请选择流程分组"
            />
          </a-form-item>
        </div>

        <div class="grid grid-cols-1 gap-x-12 sm:grid-cols-2">
          <a-form-item label="表单标签布局">
            <a-segmented
              v-model:value="formState.layout"
              block
              :options="layoutOptions"
            />
          </a-form-item>

          <a-form-item label="提交按钮文案">
            <a-input
              v-model:value="formState.submitText"
              :maxlength="16"
              placeholder="提交审批"
            />
          </a-form-item>
        </div>

        <a-form-item label="表单交互选项">
          <div
            class="flex flex-wrap items-center gap-16 rounded-8 b-1-secondary bg-fill/35 px-12 py-8"
          >
            <label
              class="inline-flex cursor-pointer items-center gap-8 text-xs text-regular"
            >
              <a-switch
                v-model:checked="formState.showSubmitButton"
                size="small"
              />
              <span>画布展示提交栏</span>
            </label>
            <label
              class="inline-flex cursor-pointer items-center gap-8 text-xs text-regular"
            >
              <a-switch
                v-model:checked="formState.showResetButton"
                size="small"
              />
              <span>允许清空重置</span>
            </label>
          </div>
        </a-form-item>

        <a-form-item label="发布版本号" required>
          <div class="flex flex-wrap items-center gap-6">
            <a-input
              v-model:value="formState.version"
              class="min-w-120 flex-1"
              :maxlength="20"
              placeholder="1.0.0"
            />
            <a-button @click="bumpVersion('patch')">补丁 +1</a-button>
            <a-button @click="bumpVersion('minor')">小版本 +1</a-button>
            <a-button @click="bumpVersion('major')">大版本 +1</a-button>
          </div>
        </a-form-item>

        <a-form-item label="表单说明">
          <a-textarea
            v-model:value="formState.description"
            :auto-size="{ minRows: 2, maxRows: 4 }"
            :maxlength="200"
            placeholder="说明该审批表单的适用场景、填写规范等"
            show-count
          />
        </a-form-item>

        <a-form-item label="本次发布说明" class="mb-0!">
          <a-textarea
            v-model:value="formState.remark"
            :auto-size="{ minRows: 2, maxRows: 4 }"
            :maxlength="120"
            placeholder="记录本次发布的变更摘要，将写入版本历史（可选）"
            show-count
          />
        </a-form-item>
      </a-form>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { message } from 'antdv-next'
import type { ApprovalCategoryResp, ApprovalDefinitionVersion } from '@/apis'
import type { ApprovalWorkflowSchema } from '@/components/approval-designer'
import { createDefaultFormConfig } from './form-designer/schema'

/**
 * 发布弹窗提交的配置载荷
 */
export interface PublishApprovalPayload {
  /**
   * @desc 审批表单名称
   */
  name: string
  /**
   * @desc 所属分组 id
   */
  categoryId: string
  /**
   * @desc 表单说明
   */
  description: string
  /**
   * @desc 发布版本号
   */
  version: string
  /**
   * @desc 本次发布变更说明
   */
  remark: string
  /**
   * @desc 表单标签布局方式
   */
  layout: 'horizontal' | 'vertical'
  /**
   * @desc 提交按钮文案
   */
  submitText: string
  /**
   * @desc 是否展示提交按钮栏
   */
  showSubmitButton: boolean
  /**
   * @desc 是否展示重置按钮
   */
  showResetButton: boolean
}

const props = defineProps<{
  /**
   * @desc 当前审批流 Schema
   */
  schema: ApprovalWorkflowSchema
  /**
   * @desc 可选审批分组列表
   */
  categories: readonly ApprovalCategoryResp[]
  /**
   * @desc 当前选中的分组 id
   */
  categoryId?: string
  /**
   * @desc 历史版本列表（用于推荐下一个语义版本号）
   */
  versions: readonly ApprovalDefinitionVersion[]
  /**
   * @desc 表单字段总数
   */
  fieldCount: number
  /**
   * @desc 联动规则总数
   */
  ruleCount: number
  /**
   * @desc 审批节点总数
   */
  nodeCount: number
  /**
   * @desc 发布提交加载态
   */
  confirmLoading?: boolean
}>()

const emits = defineEmits<{
  confirm: [payload: PublishApprovalPayload]
}>()

const open = defineModel<boolean>('open', { required: true })

const layoutOptions = [
  { label: '水平排列', value: 'horizontal' },
  { label: '垂直排列', value: 'vertical' },
]

const categoryOptions = computed(() =>
  props.categories.map((item) => ({
    label: item.name,
    value: item.id,
  }))
)

const formState = reactive<PublishApprovalPayload>({
  name: '',
  categoryId: '',
  description: '',
  version: '1.0.0',
  remark: '',
  layout: 'horizontal',
  submitText: '提交审批',
  showSubmitButton: false,
  showResetButton: false,
})

function parseSemver(value: string): [number, number, number] | null {
  const match = value.trim().match(/^v?(\d+)\.(\d+)\.(\d+)$/i)
  if (!match) return null
  return [Number(match[1]), Number(match[2]), Number(match[3])]
}

function suggestNextVersion(): string {
  const latestPublished = props.versions.find(
    (item) => item.kind === 'published' && parseSemver(item.version)
  )
  if (latestPublished) {
    const parsed = parseSemver(latestPublished.version)!
    return `${parsed[0]}.${parsed[1]}.${parsed[2] + 1}`
  }
  const currentSemver = parseSemver(props.schema.settings.version || '')
  return currentSemver ? currentSemver.join('.') : '1.0.0'
}

function bumpVersion(type: 'major' | 'minor' | 'patch') {
  const parts = parseSemver(formState.version) ?? [1, 0, 0]
  if (type === 'major') {
    parts[0] += 1
    parts[1] = 0
    parts[2] = 0
  } else if (type === 'minor') {
    parts[1] += 1
    parts[2] = 0
  } else {
    parts[2] += 1
  }
  formState.version = parts.join('.')
}

watch(open, (visible) => {
  if (!visible) return
  const formConfig = {
    ...createDefaultFormConfig(),
    ...props.schema.formSchema?.config,
  }
  formState.name = props.schema.settings.name || ''
  formState.categoryId = props.categoryId ?? props.categories[0]?.id ?? ''
  formState.description = props.schema.settings.description || ''
  formState.version = suggestNextVersion()
  formState.remark = ''
  formState.layout = formConfig.layout
  formState.submitText = formConfig.submitText || '提交审批'
  formState.showSubmitButton = Boolean(formConfig.showSubmitButton)
  formState.showResetButton = Boolean(formConfig.showResetButton)
})

function handleSubmit() {
  const name = formState.name.trim()
  if (!name) {
    message.error('请输入审批表单名称')
    return
  }
  if (!formState.categoryId) {
    message.error('请选择所属分组')
    return
  }
  const version = formState.version.trim()
  if (!version) {
    message.error('请输入发布版本号')
    return
  }
  emits('confirm', {
    ...formState,
    name,
    version,
    description: formState.description.trim(),
    remark: formState.remark.trim(),
    submitText: formState.submitText.trim() || '提交审批',
  })
}
</script>

<style scoped>
.publish-form :deep(.ant-form-item) {
  margin-bottom: 12px;
}
</style>
