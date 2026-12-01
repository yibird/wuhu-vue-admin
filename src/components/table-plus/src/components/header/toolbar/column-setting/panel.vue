<template>
  <div class="min-w-300">
    <div class="b-b-1-muted p-12">
      <div class="flex items-center justify-between gap-6">
        <a-select
          v-model:value="activeName"
          placeholder="选择预设"
          allow-clear
          show-search
          option-filter-prop="label"
          :options="presetOptions"
          class="min-w-0 flex-1"
          @change="applyPreset"
          @dropdown-visible-change="selectOpen = $event"
        />
        <div class="preset-action">
          <button
            title="添加预设"
            aria-label="添加预设"
            class="preset-action-button preset-action-button--primary"
            @click="openCreatePreset"
          >
            <Icon name="i-lucide:plus" :size="16" />
          </button>
          <button
            title="编辑当前预设"
            aria-label="编辑当前预设"
            :disabled="!activeName"
            class="preset-action-button"
            @click="openEditPreset"
          >
            <Icon name="i-lucide:pencil" :size="16" />
          </button>
          <a-popconfirm
            title="删除后不可恢复，确定删除该预设？"
            ok-text="删除"
            cancel-text="取消"
            :disabled="!activeName"
            @open-change="confirmOpen = $event"
            @confirm="onRemovePreset"
          >
            <button
              title="删除当前预设"
              aria-label="删除当前预设"
              :disabled="!activeName"
              class="preset-action-button preset-action-button--danger"
            >
              <Icon name="i-lucide:trash-2" :size="16" />
            </button>
          </a-popconfirm>
        </div>
      </div>
    </div>
    <ColumnList
      :items="columnItems"
      @toggle="toggleColumn"
      @reorder="reorderColumns"
    />
    <Preset
      v-model:open="presetOpen"
      :columns="columnMetas"
      :preset="editingPreset"
      :taken-names="otherPresetNames"
      @submit="onSavePreset"
    />
  </div>
</template>

<script lang="ts" setup>
import { message } from 'antdv-next'
import { Icon } from '@/components/icon'
import { useContext } from '@/components/table-plus/src/context'
import { useColumnPresets } from '@/components/table-plus/src/hooks/use-column-presets'
import ColumnList from './column-list.vue'
import Preset from './preset.vue'
import type { TablePlusColumnPreset } from '@/components/table-plus/src/types'

const {
  id,
  columnItems,
  columnMetas,
  toggleColumn,
  reorderColumns,
  applyColumnPreset,
} = useContext()

const { presets, activeName, activePreset, savePreset, removePreset } =
  useColumnPresets({
    id,
    columnKeys: computed(() => columnItems.value.map((item) => item.key)),
  })

const editingPreset = ref<TablePlusColumnPreset>()
const presetOpen = ref(false)
const confirmOpen = ref(false)
const selectOpen = ref(false)

/**
 * 面板内是否有浮层(预设下拉、预设弹窗、删除确认)处于打开状态
 *
 * 这些浮层都渲染在 body 上,点击它们会被外层浮层判定为外部点击,
 * 需要由父级据此拦截关闭,否则操作完浮层面板会一起消失。
 */
const overlayOpen = defineModel<boolean>('overlayOpen', { required: true })

watch([presetOpen, confirmOpen, selectOpen], ([preset, confirm, select]) => {
  overlayOpen.value = preset || confirm || select
})

const otherPresetNames = computed(() =>
  presets.value
    .filter((preset) => preset.name !== editingPreset.value?.name)
    .map((preset) => preset.name)
)

const presetOptions = computed(() =>
  presets.value.map((preset) => ({
    label: preset.name,
    value: preset.name,
  }))
)

function openCreatePreset() {
  editingPreset.value = undefined
  presetOpen.value = true
}

function openEditPreset() {
  if (!activePreset.value) return

  editingPreset.value = activePreset.value
  presetOpen.value = true
}

/**
 * 保存预设并立即应用,originalName 存在时覆盖原预设
 *
 * @param payload 预设名称、列 key 顺序、是否默认与原始名称
 */
function onSavePreset(payload: {
  name: string
  keys: string[]
  isDefault: boolean
  originalName?: string
}) {
  const preset = savePreset(
    { name: payload.name, keys: payload.keys, isDefault: payload.isDefault },
    payload.originalName
  )

  applyColumnPreset(preset.keys)
  message.success(
    payload.originalName
      ? `预设「${preset.name}」已更新`
      : `预设「${preset.name}」已保存`
  )
}

function applyPreset(name?: string) {
  if (!name) return

  const preset = presets.value.find((item) => item.name === name)
  if (!preset) return

  applyColumnPreset(preset.keys)
  message.success(`已应用预设「${name}」`)
}

function onRemovePreset() {
  const name = activeName.value
  if (!name) return
  removePreset(name)
  message.success(`预设「${name}」已删除`)
}
</script>
<style scoped lang="less">
.preset-action {
  display: flex;
  align-items: center;
  justify-content: center;

  &-button {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    color: rgb(var(--w-text-secondary));
    cursor: pointer;
    user-select: none;
    background: transparent;
    border: 0;
    border-radius: 6px;
    transition:
      color 0.2s,
      background-color 0.2s;

    &:hover:not(:disabled) {
      color: rgb(var(--w-text-main));
      background: rgb(var(--w-bg-hover));
    }

    &:focus-visible {
      outline: none;
      box-shadow: 0 0 0 2px rgb(var(--w-color-primary) / 24%);
    }

    &:disabled {
      color: rgb(var(--w-text-disabled));
      cursor: not-allowed;
    }

    &--primary {
      color: rgb(var(--w-color-primary));

      &:hover:not(:disabled) {
        color: rgb(var(--w-color-primary));
        background: rgb(var(--w-color-primary) / 8%);
      }
    }

    &--danger {
      &:hover:not(:disabled) {
        color: rgb(var(--w-color-error));
        background: rgb(var(--w-color-error) / 8%);
      }
    }
  }
}
</style>
