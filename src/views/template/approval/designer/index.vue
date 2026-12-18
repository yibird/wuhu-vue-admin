<template>
  <View :full="true" :padding="0">
    <div class="h-full min-h-0 flex flex-col overflow-hidden bg-page">
      <header
        class="flex flex-none flex-wrap items-center gap-12 b-b-1-secondary bg-container px-14 py-10"
      >
        <a-button type="text" title="返回我的审批" @click="goBack">
          <template #icon><Icon name="i-lucide:arrow-left" /></template>
        </a-button>
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-8">
            <h1 class="m-0 truncate text-base text-main font-700">
              {{ schema.settings.name || '新建审批流' }}
            </h1>
            <a-tag
              :color="
                schema.settings.state === 'published' ? 'success' : 'default'
              "
            >
              {{ schema.settings.state === 'published' ? '已发布' : '草稿' }}
            </a-tag>
          </div>
          <p class="m-0 mt-2 text-xs text-secondary">
            基础信息、表单设计、流程设计和扩展配置会随审批流一起保存
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-8">
          <a-select
            :value="currentVersionId"
            :options="versionOptions"
            :loading="versionsLoading"
            :disabled="!versions.length"
            :placeholder="versions.length ? '选择历史版本' : '保存后生成版本'"
            class="w-210"
            :popup-match-select-width="280"
            @change="handleSelectVersion"
          >
            <template #prefix>
              <Icon name="i-lucide:history" :size="14" class="text-secondary" />
            </template>
            <template #optionRender="{ option }">
              <div class="flex flex-col gap-2 py-2">
                <div class="flex items-center justify-between gap-6">
                  <div class="flex items-center gap-6 min-w-0">
                    <span class="truncate text-13px text-main font-600">
                      {{ option.data.version }}
                    </span>
                    <a-tag
                      :color="
                        option.data.kind === 'published' ? 'success' : 'default'
                      "
                      class="m-0!"
                    >
                      {{ option.data.kind === 'published' ? '已发布' : '草稿' }}
                    </a-tag>
                  </div>
                  <span class="shrink-0 text-11px text-muted tabular-nums">
                    {{ formatVersionTime(option.data.savedAt) }}
                  </span>
                </div>
                <span
                  v-if="option.data.remark"
                  class="truncate text-11px text-secondary"
                >
                  {{ option.data.remark }}
                </span>
              </div>
            </template>
          </a-select>

          <a-button
            :loading="saveBusyMode === 'save'"
            :disabled="saveBusyMode === 'draft'"
            @click="handleSave('save')"
          >
            <template #icon><Icon name="i-lucide:save" /></template>
            保存
          </a-button>
          <a-button
            :loading="saveBusyMode === 'draft'"
            :disabled="saveBusyMode === 'save'"
            @click="handleSave('draft')"
          >
            <template #icon><Icon name="i-lucide:file-pen-line" /></template>
            保存草稿
          </a-button>
          <a-button
            type="primary"
            :loading="publishBusy"
            @click="openPublishModal"
          >
            <template #icon><Icon name="i-lucide:rocket" /></template>
            发布
          </a-button>
        </div>
      </header>

      <div class="flex-none b-b-1-secondary bg-container px-14 py-10">
        <a-steps
          :current="step"
          :items="stepItems"
          class="mx-auto max-w-900"
          size="small"
        />
      </div>

      <main
        class="min-h-0 flex-1 p-12 sm:p-16"
        :class="
          step === 1 || step === 2 ? 'overflow-hidden' : 'overflow-y-auto'
        "
      >
        <a-spin :spinning="loading" class="h-full min-h-0">
          <BasicInfoStep
            v-show="step === 0"
            :schema="schema"
            :category-id="categoryId"
            :categories="categories"
            @update:schema="schema = $event"
            @update:category-id="categoryId = $event"
          />

          <FormDesignStep
            v-show="step === 1"
            :visible="step === 1"
            :active="step === 1 && !schemaOpen && !publishOpen"
            :schema="schema"
            @update:schema="schema = $event"
            @open-schema="schemaOpen = true"
          />

          <FlowDesignStep
            v-show="step === 2"
            :schema="schema"
            :templates="templates"
            :users="users"
            @update:schema="schema = $event"
          />

          <ExtensionStep
            v-show="step === 3"
            :schema="schema"
            :users="users"
            @update:schema="schema = $event"
          />
        </a-spin>
      </main>

      <footer
        class="flex flex-none items-center justify-end gap-10 b-t-1-regular bg-container px-14 py-10"
      >
        <div class="flex items-center gap-8">
          <a-button :disabled="step === 0" @click="goPrev">上一步</a-button>
          <a-button
            v-if="step < stepItems.length - 1"
            type="primary"
            @click="goNext"
          >
            下一步
          </a-button>
          <a-button
            v-else
            type="primary"
            :loading="publishBusy"
            @click="openPublishModal"
          >
            发布审批流
          </a-button>
        </div>
      </footer>

      <SchemaModal
        v-model:open="schemaOpen"
        :schema="schema"
        @apply-form-schema="handleImportFormSchema"
      />

      <PublishModal
        v-model:open="publishOpen"
        :schema="schema"
        :categories="categories"
        :category-id="categoryId"
        :versions="versions"
        :field-count="formFieldCount"
        :rule-count="formRuleCount"
        :node-count="flowNodeCount"
        :confirm-loading="publishBusy"
        @confirm="handleConfirmPublish"
      />
    </div>
  </View>
</template>

<script setup lang="ts">
import { message } from 'antdv-next'
import dayjs from 'dayjs'
import { cloneDeep } from 'es-toolkit/object/cloneDeep'
import { storeToRefs } from 'pinia'
import { useRoute, useRouter } from 'vue-router'
import { Icon } from '@/components/icon'
import {
  collectNodes,
  createEmptyApprovalSchema,
  validateApprovalWorkflow,
} from '@/components/approval-designer'
import type {
  ApprovalFormSchema,
  ApprovalUserRef,
  ApprovalWorkflowSchema,
} from '@/components/approval-designer'
import {
  collectAllNodes,
  createDefaultFormConfig,
  extractApprovalFormFields,
  validateFormSchema,
} from './components/form-designer/schema'
import {
  createApprovalDefinitionApi,
  getApprovalCategoryListApi,
  getApprovalDefinitionRecordApi,
  getApprovalDefinitionVersionsApi,
  getDeptPageListApi,
  getUserPageListApi,
  publishApprovalDefinitionApi,
  updateApprovalDefinitionApi,
} from '@/apis'
import { useRequest } from '@/hooks'
import { useAuthStore, tabsStore } from '@/store'
import {
  BasicInfoStep,
  ExtensionStep,
  FlowDesignStep,
  FormDesignStep,
  PublishModal,
  SchemaModal,
} from './components'
import type { PublishApprovalPayload } from './components'
import { approvalDesignerTemplates } from './data'
import type { ApprovalDefinitionResp, ApprovalDefinitionVersion } from '@/apis'

const route = useRoute()
const router = useRouter()
const { userInfo } = useAuthStore()
const { tabs, activeKey } = storeToRefs(tabsStore())

const step = shallowRef(0)
const definition = shallowRef<ApprovalDefinitionResp>()
const schema = shallowRef<ApprovalWorkflowSchema>(createEmptyApprovalSchema())
const editingId = shallowRef<string>()
const categoryId = shallowRef<string>()
const loading = shallowRef(false)
const saveBusyMode = shallowRef<'save' | 'draft' | null>(null)
const publishBusy = shallowRef(false)
const schemaOpen = shallowRef(false)
const publishOpen = shallowRef(false)
const versions = shallowRef<ApprovalDefinitionVersion[]>([])
const versionsLoading = shallowRef(false)
const currentVersionId = shallowRef<string>()
const templates = approvalDesignerTemplates

const stepItems = [
  { title: '基础信息', content: '名称与分组' },
  { title: '表单设计', content: '业务字段' },
  { title: '流程设计', content: '节点与规则' },
  { title: '扩展设计', content: '权限与自动化' },
]

const definitionId = computed(() => {
  const id = route.query.id
  return typeof id === 'string' ? id : ''
})
const isCreate = computed(
  () => !definitionId.value || route.query.mode === 'create'
)

const { data: userData } = useRequest(() =>
  getUserPageListApi({ current: 1, pageSize: 300 })
)
const { data: categoryData } = useRequest(() => getApprovalCategoryListApi())
const { data: deptData } = useRequest(() =>
  getDeptPageListApi({ current: 1, pageSize: 500, type: 1 })
)

const deptNameMap = computed(
  () =>
    new Map(
      (deptData.value?.data?.list ?? []).map((item) => [item.id, item.name])
    )
)

const users = computed<ApprovalUserRef[]>(() =>
  (userData.value?.data?.list ?? [])
    .filter((item) => !item.deleted)
    .map((item) => ({
      id: item.id,
      name: item.realname || item.nickname || item.username,
      dept: deptNameMap.value.get(item.deptId ?? '') ?? '总部',
    }))
)

const categories = computed(() => categoryData.value?.data ?? [])

const basicErrors = computed(() => {
  const errors: string[] = []
  if (!schema.value.settings.name.trim()) errors.push('请输入审批流名称')
  if (!categoryId.value) errors.push('请选择流程分组')
  return errors
})

const formErrors = computed(() =>
  validateFormSchema(schema.value.formSchema)
    .filter((issue) => issue.level === 'error')
    .map((issue) => issue.title)
)

const flowValidation = computed(() =>
  validateApprovalWorkflow(schema.value, collectNodes(schema.value.nodes))
)

const flowErrors = computed(() =>
  flowValidation.value.issues.filter((issue) => issue.level === 'error')
)

const formFieldCount = computed(
  () => collectAllNodes(schema.value.formSchema?.fields ?? []).length
)
const formRuleCount = computed(
  () => schema.value.formSchema?.rules?.length ?? 0
)
const flowNodeCount = computed(() => collectNodes(schema.value.nodes).length)

const versionOptions = computed(() =>
  versions.value.map((item) => ({
    label: `${item.version} · ${item.kind === 'published' ? '已发布' : '草稿'}`,
    value: item.id,
    version: item.version,
    kind: item.kind,
    savedAt: item.savedAt,
    remark: item.remark,
  }))
)

function formatVersionTime(iso: string) {
  const parsed = dayjs(iso)
  return parsed.isValid() ? parsed.format('MM-DD HH:mm') : ''
}

async function loadVersions(id: string) {
  versionsLoading.value = true
  try {
    const response = await getApprovalDefinitionVersionsApi(id)
    versions.value = response.data ?? []
    currentVersionId.value = versions.value[0]?.id
  } catch {
    versions.value = []
    currentVersionId.value = undefined
  } finally {
    versionsLoading.value = false
  }
}

function handleSelectVersion(value: unknown) {
  const targetId = typeof value === 'string' ? value : ''
  const target = versions.value.find((item) => item.id === targetId)
  if (!target) return
  currentVersionId.value = target.id
  categoryId.value = target.categoryId || categoryId.value
  schema.value = cloneDeep(target.schema)
  updateTabTitle(target.schema.settings.name || '未命名审批流')
  message.success(`已切换到版本 ${target.version}，保存后将生成新版本`)
}

watch(
  categories,
  (value) => {
    if (!categoryId.value && value.length) {
      categoryId.value = value[0].id
    }
  },
  { immediate: true }
)

/** 选中的分组变化后同步到 schema.settings.group(画布页脚展示用) */
watch(
  [categories, categoryId],
  ([value, currentId]) => {
    const category = value.find((item) => item.id === currentId)
    if (!category || schema.value.settings.group === category.name) return

    schema.value = {
      ...schema.value,
      settings: { ...schema.value.settings, group: category.name },
    }
  },
  { immediate: true }
)

function handleImportFormSchema(nextFormSchema: ApprovalFormSchema) {
  schema.value = {
    ...schema.value,
    formSchema: nextFormSchema,
    formFields: extractApprovalFormFields(nextFormSchema),
  }
}

async function loadDefinition() {
  if (isCreate.value) {
    editingId.value = undefined
    definition.value = undefined
    versions.value = []
    currentVersionId.value = undefined
    const empty = createEmptyApprovalSchema()
    schema.value = {
      ...empty,
      settings: {
        ...empty.settings,
        group: categories.value[0]?.name ?? '默认分组',
      },
    }
    return
  }

  loading.value = true
  try {
    const response = await getApprovalDefinitionRecordApi({
      id: definitionId.value,
    })
    definition.value = response.data
    editingId.value = response.data.id
    categoryId.value = response.data.categoryId
    schema.value = cloneDeep(response.data.schema) as ApprovalWorkflowSchema
    await loadVersions(response.data.id)
  } catch {
    message.error('审批流加载失败')
  } finally {
    loading.value = false
  }
}

function validateStep(index: number) {
  const errors =
    index === 0
      ? basicErrors.value
      : index === 1
        ? formErrors.value
        : index === 2
          ? flowErrors.value.map((issue) => issue.title)
          : []
  if (errors.length) {
    message.error(errors[0])
    return false
  }
  return true
}

function goNext() {
  if (!validateStep(step.value)) return
  step.value = Math.min(stepItems.length - 1, step.value + 1)
}

function goPrev() {
  step.value = Math.max(0, step.value - 1)
}

function goBack() {
  router.push('/template/approval/my')
}

function updateTabTitle(title: string) {
  const tab = tabs.value.find((item) => item.key === activeKey?.value)
  if (tab) tab.title = title
}

async function persist(
  next: ApprovalWorkflowSchema,
  options?: { recordVersion?: boolean; versionRemark?: string }
) {
  const currentCategoryId =
    categoryId.value ?? definition.value?.categoryId ?? categories.value[0]?.id
  if (!currentCategoryId) {
    throw new Error('请先在「流程分组」中创建分组')
  }
  const currentCategory = categories.value.find(
    (item) => item.id === currentCategoryId
  )
  const payload = {
    name: next.settings.name.trim() || '未命名审批流',
    categoryId: currentCategoryId,
    icon: definition.value?.icon || 'i-lucide:workflow',
    description: next.settings.description,
    schema: {
      ...next,
      settings: {
        ...next.settings,
        group: currentCategory?.name ?? next.settings.group,
      },
    },
    ownerId: userInfo.value?.id ?? '1',
    ownerName: userInfo.value?.name ?? '管理员',
    recordVersion: options?.recordVersion ?? true,
    versionRemark: options?.versionRemark,
  }

  if (editingId.value) {
    await updateApprovalDefinitionApi({ id: editingId.value, ...payload })
    return { id: editingId.value, settings: payload.schema.settings }
  }

  const response = await createApprovalDefinitionApi<string>(payload)
  editingId.value = response.data
  return { id: response.data, settings: payload.schema.settings }
}

function applyPersisted(
  result: { id: string; settings: ApprovalWorkflowSchema['settings'] },
  state = schema.value.settings.state
) {
  schema.value = {
    ...schema.value,
    settings: {
      ...result.settings,
      id: result.id,
      state,
    },
  }
  updateTabTitle(result.settings.name)
}

async function handleSave(mode: 'save' | 'draft') {
  if (basicErrors.value.length) {
    step.value = 0
    message.error(basicErrors.value[0])
    return
  }
  if (saveBusyMode.value) return

  const isDraft = mode === 'draft'
  const nextSchema: ApprovalWorkflowSchema = isDraft
    ? {
        ...schema.value,
        settings: { ...schema.value.settings, state: 'draft' },
      }
    : schema.value

  saveBusyMode.value = mode
  try {
    const result = await persist(nextSchema, {
      versionRemark: isDraft ? '保存草稿' : '保存版本',
    })
    applyPersisted(result, isDraft ? 'draft' : schema.value.settings.state)
    await loadVersions(result.id)
    const latest = versions.value[0]
    if (isDraft) {
      message.success(
        latest ? `已保存草稿（版本 ${latest.version}）` : '草稿已保存'
      )
    } else {
      message.success(
        latest ? `已保存（版本 ${latest.version}）` : '审批流已保存'
      )
    }
  } catch (error) {
    message.error(
      error instanceof Error ? error.message : '保存失败，请稍后重试'
    )
  } finally {
    saveBusyMode.value = null
  }
}

function openPublishModal() {
  if (formErrors.value.length) {
    step.value = 1
    message.error(formErrors.value[0])
    return
  }
  if (flowErrors.value.length) {
    step.value = 2
    message.error(flowErrors.value[0]?.title ?? '流程设计存在阻塞问题')
    return
  }
  publishOpen.value = true
}

async function handleConfirmPublish(payload: PublishApprovalPayload) {
  if (publishBusy.value) return

  const targetCategory = categories.value.find(
    (item) => item.id === payload.categoryId
  )
  categoryId.value = payload.categoryId

  const nextFormSchema: ApprovalFormSchema = {
    ...schema.value.formSchema,
    config: {
      ...createDefaultFormConfig(),
      ...schema.value.formSchema?.config,
      layout: payload.layout,
      submitText: payload.submitText,
      showSubmitButton: payload.showSubmitButton,
      showResetButton: payload.showResetButton,
    },
  }

  const nextSchema: ApprovalWorkflowSchema = {
    ...schema.value,
    settings: {
      ...schema.value.settings,
      name: payload.name,
      group: targetCategory?.name ?? schema.value.settings.group,
      description: payload.description,
      version: payload.version,
    },
    formSchema: nextFormSchema,
    formFields: extractApprovalFormFields(nextFormSchema),
  }

  publishBusy.value = true
  try {
    schema.value = nextSchema
    const result = await persist(nextSchema, { recordVersion: false })
    await publishApprovalDefinitionApi({
      id: result.id,
      version: payload.version,
      remark: payload.remark || undefined,
      operatorName: userInfo.value?.name ?? '管理员',
    })
    applyPersisted(
      {
        ...result,
        settings: { ...result.settings, version: payload.version },
      },
      'published'
    )
    await loadVersions(result.id)
    publishOpen.value = false
    message.success(`审批表单已发布（版本 ${payload.version}）`)
  } catch (error) {
    message.error(
      error instanceof Error ? error.message : '发布失败，请稍后重试'
    )
  } finally {
    publishBusy.value = false
  }
}

onMounted(() => void loadDefinition())
watch(definitionId, () => void loadDefinition())
</script>

<style scoped>
:deep(.ant-spin-container) {
  height: 100%;
}
</style>
