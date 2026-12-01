<template>
  <!-- 层级需高于 a-popover(1100),否则遮罩盖不住列设置浮层 -->
  <a-modal
    v-model:open="open"
    :title="preset ? '编辑预设' : '添加预设'"
    :width="720"
    :z-index="1200"
    ok-text="保存"
    cancel-text="取消"
    destroy-on-hidden
    :ok-button-props="{ disabled: selectedKeys.length === 0 }"
    @ok="handleSubmit"
  >
    <div class="grid gap-16">
      <div>
        <div class="mb-6 text-sm text-main">预设名称</div>
        <a-input
          v-model:value="name"
          placeholder="请输入预设名称"
          allow-clear
          :maxlength="20"
          @press-enter="handleSubmit"
        />
      </div>
      <div class="flex items-center justify-between gap-12">
        <div>
          <div class="text-sm text-main">设为默认预设</div>
          <div class="mt-4 text-xs text-secondary">
            表格初始化时自动应用该预设
          </div>
        </div>
        <a-switch v-model:checked="isDefault" />
      </div>
      <ColumnPicker v-model="selectedKeys" :columns="columns" />
    </div>
  </a-modal>
</template>

<script lang="ts" setup>
import { message } from 'antdv-next'
import ColumnPicker from '../column-picker.vue'
import type {
  TablePlusColumnMeta,
  TablePlusColumnPreset,
} from '@/components/table-plus/src/types'

const props = defineProps<{
  /**
   * 表格的全部列
   */
  columns: TablePlusColumnMeta[]

  /**
   * 正在编辑的预设,为空表示新建
   */
  preset?: TablePlusColumnPreset

  /**
   * 已被其它预设占用的名称,用于重名校验
   */
  takenNames: string[]
}>()

const emit = defineEmits<{
  /**
   * 确认保存预设,originalName 存在时表示重命名或覆盖原预设
   */
  submit: [
    payload: {
      name: string
      keys: string[]
      isDefault: boolean
      originalName?: string
    },
  ]
}>()

const open = defineModel<boolean>('open', { required: true })

const name = ref('')
const selectedKeys = ref<string[]>([])
const isDefault = ref(false)

watch(
  open,
  (value) => {
    if (!value) return

    const known = new Set(props.columns.map((column) => column.key))
    name.value = props.preset?.name ?? ''
    isDefault.value = props.preset?.isDefault ?? false
    // 新建时不预选任何列,由用户自行挑选;编辑时回填原预设的列
    selectedKeys.value = props.preset
      ? props.preset.keys.filter((key) => known.has(key))
      : []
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
  if (props.takenNames.includes(presetName)) {
    message.warning(`预设「${presetName}」已存在`)
    return
  }

  emit('submit', {
    name: presetName,
    keys: [...selectedKeys.value],
    isDefault: isDefault.value,
    originalName: props.preset?.name,
  })
  open.value = false
}
</script>
