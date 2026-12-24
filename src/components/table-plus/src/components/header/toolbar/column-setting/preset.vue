<template>
  <!-- 层级需高于 a-popover(1100),否则遮罩盖不住列设置浮层 -->
  <a-modal
    v-model:open="open"
    centered
    :width="1040"
    :z-index="1200"
    :footer="null"
    destroy-on-hidden
  >
    <template #title>
      <div class="flex items-center gap-8">
        <span class="text-md text-main font-600">预设配置</span>
        <span
          v-if="presets.length > 0"
          class="rounded-4 bg-fill px-6 py-1 text-xs text-secondary font-400"
        >
          {{ presets.length }} 个预设
        </span>
      </div>
    </template>

    <div class="mb-12 flex items-center justify-end">
      <a-button type="primary" @click="startCreate">
        <template #icon>
          <Icon name="i-lucide:plus" :size="15" />
        </template>
        添加预设
      </a-button>
    </div>

    <div
      class="grid h-600 max-h-[78vh] grid-cols-[232px_minmax(0,1fr)] overflow-hidden rounded-8 b-1-muted"
    >
      <PresetSidebar
        :items="presets"
        :selected-name="selectedName"
        :is-creating="isCreating"
        :draft-name="name"
        @select="selectPreset"
        @delete="handleDelete"
        @reorder="emit('reorder', $event)"
      />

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
            </div>

            <ColumnPicker
              :key="pickerKey"
              v-model="selectedKeys"
              :columns="columns"
              fill-height
            />
          </div>

          <footer
            class="flex flex-none items-center justify-end gap-8 b-t-1-muted px-16 py-10"
          >
            <a-button
              type="primary"
              :disabled="selectedKeys.length === 0"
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
            description="暂无预设，点击右上角「添加预设」创建常用列方案"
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
import ColumnPicker from '../column-picker.vue'
import PresetSidebar from '../preset-sidebar.vue'
import type {
  TablePlusColumnMeta,
  TablePlusColumnPreset,
} from '@/components/table-plus/src/types'

const props = defineProps<{
  /**
   * @desc 表格的全部列
   */
  columns: TablePlusColumnMeta[]

  /**
   * @desc 已保存的预设列表
   */
  presets: TablePlusColumnPreset[]

  /**
   * @desc 外部当前选中的预设名称（打开弹窗时默认定位到该预设）
   */
  activeName?: string
}>()

const emit = defineEmits<{
  /**
   * @desc 保存预设，originalName 存在时表示更新或重命名原预设
   */
  save: [
    payload: {
      name: string
      keys: string[]
      isDefault: boolean
      isPublic: boolean
      originalName?: string
    },
  ]

  /**
   * @desc 删除指定名称的预设
   */
  remove: [name: string]

  /**
   * @desc 调整预设排序
   */
  reorder: [names: string[]]
}>()

const open = defineModel<boolean>('open', { required: true })

const nameInputId = useId()
const nameInputRef = useTemplateRef<{ focus?: () => void }>('nameInputRef')
const selectedName = shallowRef<string>()
const isCreating = shallowRef(false)
const name = shallowRef('')
const selectedKeys = ref<string[]>([])
const isDefault = shallowRef(false)
const isPublic = shallowRef(false)

const selectedPreset = computed(() =>
  selectedName.value
    ? props.presets.find((item) => item.name === selectedName.value)
    : undefined
)

const pickerKey = computed(() =>
  isCreating.value ? '__new__' : (selectedName.value ?? '__empty__')
)

const takenNames = computed(() =>
  props.presets
    .filter(
      (item) => isCreating.value || item.name !== selectedPreset.value?.name
    )
    .map((item) => item.name)
)

function loadPresetForm(preset?: TablePlusColumnPreset) {
  const known = new Set(props.columns.map((column) => column.key))
  name.value = preset?.name ?? ''
  isDefault.value = preset?.isDefault ?? false
  isPublic.value = preset?.isPublic ?? false
  selectedKeys.value = preset ? preset.keys.filter((key) => known.has(key)) : []
}

function selectPreset(presetName: string) {
  if (!isCreating.value && selectedName.value === presetName) return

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
  if (!selectedKeys.value.length) {
    message.warning('请至少选择一列')
    return
  }
  if (takenNames.value.includes(presetName)) {
    message.warning(`预设「${presetName}」已存在`)
    return
  }

  const originalName = isCreating.value ? undefined : selectedPreset.value?.name
  emit('save', {
    name: presetName,
    keys: [...selectedKeys.value],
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
