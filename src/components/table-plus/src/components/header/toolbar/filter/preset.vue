<template>
  <!-- 层级需高于 a-popover(1100)，否则遮罩盖不住高级筛选浮层 -->
  <a-modal
    v-model:open="open"
    centered
    :width="1040"
    :z-index="1200"
    :footer="null"
    destroy-on-hidden
  >
    <template #title>
      <div class="min-w-0 flex items-center justify-between gap-12 pr-36">
        <div class="flex items-center gap-8">
          <span class="text-md text-main font-600">筛选预设配置</span>
          <span
            v-if="presets.length > 0"
            class="rounded-4 bg-fill px-6 py-1 text-xs text-secondary font-400"
          >
            {{ presets.length }} 个预设
          </span>
        </div>
        <a-button type="primary" @click="startCreate">
          <template #icon>
            <Icon name="i-lucide:plus" :size="15" />
          </template>
          添加预设
        </a-button>
      </div>
    </template>

    <div
      class="grid h-620 max-h-[82vh] grid-cols-[232px_minmax(0,1fr)] overflow-hidden rounded-8 b-1-muted"
    >
      <!-- 左侧：预设列表菜单 -->
      <aside class="min-h-0 flex flex-col b-r-1-muted bg-secondary/35">
        <div class="flex-none b-b-1-muted px-12 py-10 text-xs text-secondary">
          预设列表
        </div>
        <div class="min-h-0 flex-1 overflow-y-auto p-6">
          <ul
            v-if="presets.length > 0 || isCreating"
            class="m-0 flex list-none flex-col gap-4 p-0"
          >
            <li
              v-if="isCreating"
              class="preset-menu-item is-active"
              role="button"
              tabindex="0"
            >
              <span class="min-w-0 flex-1 truncate text-sm">
                {{ name.trim() || '未命名预设' }}
              </span>
              <span
                class="shrink-0 rounded-4 bg-primary/14 px-5 py-1 text-11px text-primary font-500"
              >
                新建
              </span>
            </li>

            <li
              v-for="item in presets"
              :key="item.name"
              class="preset-menu-item group"
              :class="{
                'is-active': !isCreating && selectedName === item.name,
              }"
              role="button"
              tabindex="0"
              @click="selectPreset(item.name)"
              @keydown.enter="selectPreset(item.name)"
            >
              <span class="min-w-0 flex-1 truncate text-sm">
                {{ item.name }}
              </span>
              <span
                v-if="item.isDefault"
                class="shrink-0 rounded-4 bg-primary/12 px-5 py-1 text-11px text-primary font-500"
              >
                默认
              </span>
              <span
                v-if="item.isPublic"
                class="shrink-0 rounded-4 bg-success/12 px-5 py-1 text-11px text-success font-500"
              >
                公开
              </span>
              <a-popconfirm
                title="删除后不可恢复，确定删除该预设？"
                ok-text="删除"
                cancel-text="取消"
                :z-index="1300"
                @confirm="handleDelete(item.name)"
              >
                <button
                  type="button"
                  title="删除预设"
                  aria-label="删除预设"
                  class="preset-delete-btn"
                  @click.stop
                >
                  <Icon name="i-lucide:trash-2" :size="14" />
                </button>
              </a-popconfirm>
            </li>
          </ul>

          <div
            v-else
            class="h-full flex flex-col items-center justify-center gap-6 px-12 text-center text-xs text-muted"
          >
            <Icon name="i-lucide:bookmark" :size="20" class="opacity-60" />
            <span>暂无预设</span>
          </div>
        </div>
      </aside>

      <!-- 右侧：当前选中预设的配置详情 -->
      <section class="min-h-0 flex flex-col bg-container">
        <template v-if="isCreating || selectedPreset">
          <div class="min-h-0 flex flex-1 flex-col p-16">
            <div
              class="mb-14 grid flex-none grid-cols-[60px_minmax(0,1fr)] items-center gap-x-12 gap-y-10 b-b-1-muted pb-14"
            >
              <label
                :for="nameInputId"
                class="whitespace-nowrap text-sm text-secondary"
              >
                预设名称
              </label>
              <a-input
                :id="nameInputId"
                ref="nameInputRef"
                v-model:value="name"
                placeholder="请输入预设名称"
                allow-clear
                :maxlength="20"
                @press-enter="handleSubmit"
              />

              <span class="whitespace-nowrap text-sm text-secondary">
                设为默认
              </span>
              <div class="flex items-center gap-10">
                <a-switch v-model:checked="isDefault" />
                <span class="text-xs text-muted">表格初始化时自动应用</span>
              </div>

              <span class="whitespace-nowrap text-sm text-secondary">
                是否公开
              </span>
              <div class="flex items-center gap-10">
                <a-switch v-model:checked="isPublic" />
                <span class="text-xs text-muted">公开后其他成员可见并使用</span>
              </div>

              <span class="whitespace-nowrap text-sm text-secondary">
                匹配方式
              </span>
              <div class="flex items-center gap-10">
                <a-segmented v-model:value="logic" :options="LOGIC_OPTIONS" />
                <span class="text-xs text-muted">多条筛选条件的组合规则</span>
              </div>
            </div>

            <div class="mb-10 flex flex-none items-center justify-between">
              <span class="text-sm text-secondary font-500">筛选条件</span>
              <a-button
                v-if="hasImportableCurrent"
                type="link"
                size="small"
                class="px-0"
                @click="importCurrentConditions"
              >
                导入当前筛选条件
              </a-button>
            </div>

            <ConditionList
              v-model="conditions"
              :fields="fields"
              fill-height
              @press-enter="handleSubmit"
            />
          </div>

          <footer
            class="flex flex-none items-center justify-end gap-8 b-t-1-muted px-16 py-10"
          >
            <a-button
              type="primary"
              :disabled="!hasSavableCondition"
              @click="handleSubmit"
            >
              保存
            </a-button>
          </footer>
        </template>

        <div
          v-else
          class="flex-1 flex flex-col items-center justify-center p-14"
        >
          <a-empty
            description="暂无预设，点击右上角「添加预设」创建常用筛选方案"
          />
        </div>
      </section>
    </div>
  </a-modal>
</template>

<script lang="ts" setup>
import { useId } from 'vue'
import { message } from 'antdv-next'
import { Icon } from '@/components/icon'
import {
  createEmptyFilterCondition,
  isEffectiveFilterCondition,
  sanitizeFilterConditions,
} from '@/components/table-plus/src/filter'
import ConditionList from './condition-list.vue'
import type {
  TablePlusFilterCondition,
  TablePlusFilterFieldMeta,
  TablePlusFilterLogic,
  TablePlusFilterPreset,
} from '@/components/table-plus/src/types'

const LOGIC_OPTIONS: { label: string; value: TablePlusFilterLogic }[] = [
  { label: '满足全部条件', value: 'and' },
  { label: '满足任一条件', value: 'or' },
]

const props = defineProps<{
  /**
   * @desc 可参与筛选的字段元信息
   */
  fields: TablePlusFilterFieldMeta[]

  /**
   * @desc 已保存的筛选预设列表
   */
  presets: TablePlusFilterPreset[]

  /**
   * @desc 外部当前选中的预设名称（打开弹窗时默认定位到该预设）
   */
  activeName?: string

  /**
   * @desc 外部当前草稿筛选条件（供快速导入）
   */
  currentConditions?: TablePlusFilterCondition[]

  /**
   * @desc 外部当前草稿逻辑
   */
  currentLogic?: TablePlusFilterLogic
}>()

const emit = defineEmits<{
  /**
   * @desc 保存筛选预设，originalName 存在时表示更新或重命名原预设
   */
  save: [
    payload: {
      name: string
      logic: TablePlusFilterLogic
      conditions: TablePlusFilterCondition[]
      isDefault: boolean
      isPublic: boolean
      originalName?: string
    },
  ]

  /**
   * @desc 删除指定名称的筛选预设
   */
  remove: [name: string]
}>()

const open = defineModel<boolean>('open', { required: true })

const nameInputId = useId()
const nameInputRef = useTemplateRef<{ focus?: () => void }>('nameInputRef')
const selectedName = shallowRef<string>()
const isCreating = shallowRef(false)
const name = shallowRef('')
const logic = shallowRef<TablePlusFilterLogic>('and')
const conditions = ref<TablePlusFilterCondition[]>([
  createEmptyFilterCondition(),
])
const isDefault = shallowRef(false)
const isPublic = shallowRef(false)

const validFieldKeys = computed(
  () => new Set(props.fields.map((field) => field.key))
)

const selectedPreset = computed(() =>
  selectedName.value
    ? props.presets.find((item) => item.name === selectedName.value)
    : undefined
)

const takenNames = computed(() =>
  props.presets
    .filter(
      (item) => isCreating.value || item.name !== selectedPreset.value?.name
    )
    .map((item) => item.name)
)

function isSavableCondition(item: TablePlusFilterCondition): boolean {
  if (isEffectiveFilterCondition(item)) return true
  return Boolean(item.pinned && item.field && item.operator)
}

const hasSavableCondition = computed(() =>
  conditions.value.some(isSavableCondition)
)

const hasImportableCurrent = computed(() =>
  Boolean(props.currentConditions?.some((item) => Boolean(item.field)))
)

function loadPresetForm(preset?: TablePlusFilterPreset) {
  name.value = preset?.name ?? ''
  logic.value = preset?.logic ?? 'and'
  isDefault.value = preset?.isDefault ?? false
  isPublic.value = preset?.isPublic ?? false

  const sanitized = preset
    ? sanitizeFilterConditions(preset.conditions, validFieldKeys.value)
    : []
  conditions.value =
    sanitized.length > 0 ? sanitized : [createEmptyFilterCondition()]
}

function selectPreset(presetName: string) {
  const target = props.presets.find((item) => item.name === presetName)
  if (!target) return

  isCreating.value = false
  selectedName.value = target.name
  loadPresetForm(target)
}

function startCreate() {
  isCreating.value = true
  selectedName.value = undefined
  loadPresetForm(undefined)
  nextTick(() => {
    nameInputRef.value?.focus?.()
  })
}

function importCurrentConditions() {
  if (!props.currentConditions?.length) return
  const sanitized = sanitizeFilterConditions(
    props.currentConditions,
    validFieldKeys.value
  )
  if (!sanitized.length) return

  conditions.value = sanitized
  if (props.currentLogic) {
    logic.value = props.currentLogic
  }
  message.success('已导入当前筛选条件')
}

watch(
  open,
  (isOpen) => {
    if (!isOpen) return

    const preferred =
      (props.activeName &&
        props.presets.find((item) => item.name === props.activeName)) ||
      props.presets[0]

    if (preferred) {
      isCreating.value = false
      selectedName.value = preferred.name
      loadPresetForm(preferred)
    } else {
      isCreating.value = false
      selectedName.value = undefined
      loadPresetForm(undefined)
    }
  },
  { immediate: true }
)

function handleSubmit() {
  const presetName = name.value.trim()
  if (!presetName) {
    message.warning('请输入预设名称')
    return
  }

  const sanitized = sanitizeFilterConditions(
    conditions.value.filter(isSavableCondition),
    validFieldKeys.value
  )
  if (!sanitized.length) {
    message.warning('请至少配置一条有效的筛选条件')
    return
  }
  if (takenNames.value.includes(presetName)) {
    message.warning(`预设「${presetName}」已存在`)
    return
  }

  const originalName = isCreating.value ? undefined : selectedPreset.value?.name
  emit('save', {
    name: presetName,
    logic: logic.value,
    conditions: sanitized,
    isDefault: isDefault.value,
    isPublic: isPublic.value,
    originalName,
  })
  isCreating.value = false
  selectedName.value = presetName
}

function handleDelete(presetName: string) {
  const remaining = props.presets.filter((item) => item.name !== presetName)
  emit('remove', presetName)

  if (!isCreating.value && selectedName.value === presetName) {
    const fallback = remaining[0]
    if (fallback) {
      selectedName.value = fallback.name
      loadPresetForm(fallback)
    } else {
      selectedName.value = undefined
      loadPresetForm(undefined)
    }
  }
}
</script>

<style scoped lang="less">
.preset-menu-item {
  display: flex;
  gap: 6px;
  align-items: center;
  min-height: 36px;
  padding: 6px 8px 6px 10px;
  color: rgb(var(--w-text-regular));
  cursor: pointer;
  user-select: none;
  border-radius: 6px;
  transition:
    color 0.15s,
    background-color 0.15s;

  &:hover {
    color: rgb(var(--w-text-main));
    background-color: rgb(var(--w-bg-hover));
  }

  &.is-active {
    font-weight: 500;
    color: rgb(var(--w-color-primary));
    background-color: rgb(var(--w-color-primary) / 10%);
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px rgb(var(--w-color-primary) / 24%);
  }
}

.preset-delete-btn {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  color: rgb(var(--w-text-secondary));
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 4px;
  opacity: 0;
  transition:
    opacity 0.15s,
    color 0.15s,
    background-color 0.15s;

  .preset-menu-item:hover &,
  .preset-menu-item.is-active &,
  &:focus-visible {
    opacity: 1;
  }

  &:hover {
    color: rgb(var(--w-color-error));
    background-color: rgb(var(--w-color-error) / 10%);
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px rgb(var(--w-color-error) / 24%);
  }
}
</style>
