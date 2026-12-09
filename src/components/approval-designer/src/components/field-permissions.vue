<template>
  <div class="mt-12 rounded-7 bg-fill p-10">
    <div class="flex flex-wrap items-center justify-between gap-6">
      <strong class="text-12px text-primary">字段权限</strong>
      <div v-if="resolvedFields.length" class="flex items-center gap-4">
        <button
          v-for="preset in batchPresets"
          :key="preset.mode"
          type="button"
          class="cursor-pointer rounded-4 b-1-secondary bg-container px-6 py-2 text-10px text-secondary transition-colors hover:(border-primary/45 text-primary)"
          @click="applyBatchMode(preset.mode)"
        >
          {{ preset.label }}
        </button>
      </div>
    </div>

    <div v-if="!resolvedFields.length" class="mt-8 text-11px text-muted">
      表单暂无可配置字段
    </div>

    <div v-else class="mt-8 grid gap-6">
      <div
        v-for="item in resolvedFields"
        :key="item.perm.field"
        class="rounded-6 b-1-secondary/70 bg-container px-8 py-6"
      >
        <div
          class="grid grid-cols-[minmax(0,1fr)_88px_54px] items-center gap-6"
        >
          <div class="min-w-0 flex items-center gap-5">
            <span class="truncate text-12px text-main">
              {{ item.perm.label }}
            </span>
            <span
              v-if="item.isSubform"
              class="shrink-0 rounded-4 bg-primary/10 px-4 py-1 text-10px text-primary"
            >
              明细
            </span>
          </div>

          <a-select
            size="small"
            :value="item.perm.mode"
            :options="options"
            @change="
              (value: unknown) =>
                updateField(item.perm.field, {
                  mode: value as FieldPermissionMode,
                  ...(value !== 'editable' ? { required: false } : {}),
                })
            "
          />

          <label
            class="flex items-center justify-end gap-4 text-10px text-secondary"
            :class="{ 'opacity-45': item.perm.mode !== 'editable' }"
          >
            <span>必填</span>
            <a-switch
              size="small"
              :disabled="item.perm.mode !== 'editable'"
              :checked="item.perm.required"
              @update:checked="
                (checked: boolean) =>
                  updateField(item.perm.field, { required: checked })
              "
            />
          </label>
        </div>

        <!-- 明细子表行操作权限（泛微 OA 风格：控制节点是否允许增删行及至少填一行） -->
        <div
          v-if="item.isSubform && item.perm.mode === 'editable'"
          class="mt-6 flex flex-wrap items-center gap-10 b-t-1-secondary/60 pt-6 text-11px text-secondary"
        >
          <label class="inline-flex cursor-pointer items-center gap-4">
            <a-checkbox
              :checked="item.subform.allowAdd"
              @update:checked="
                (checked: boolean) =>
                  updateSubform(item.perm.field, { allowAdd: checked })
              "
            >
              <span class="text-11px">增行</span>
            </a-checkbox>
          </label>
          <label class="inline-flex cursor-pointer items-center gap-4">
            <a-checkbox
              :checked="item.subform.allowDelete"
              @update:checked="
                (checked: boolean) =>
                  updateSubform(item.perm.field, { allowDelete: checked })
              "
            >
              <span class="text-11px">删行</span>
            </a-checkbox>
          </label>
          <label class="inline-flex cursor-pointer items-center gap-4">
            <a-checkbox
              :checked="item.subform.requireAtLeastOne"
              @update:checked="
                (checked: boolean) =>
                  updateSubform(item.perm.field, { requireAtLeastOne: checked })
              "
            >
              <span class="text-11px">至少1行</span>
            </a-checkbox>
          </label>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type {
  ApprovalFieldPermission,
  ApprovalFormField,
  ApprovalSubformPermission,
  FieldPermissionMode,
} from '../types'

const props = withDefaults(
  defineProps<{
    fields: readonly ApprovalFieldPermission[]
    formFields?: readonly ApprovalFormField[]
    options: readonly { label: string; value: FieldPermissionMode }[]
  }>(),
  { formFields: () => [] }
)

const emits = defineEmits<{
  replace: [permissions: ApprovalFieldPermission[]]
}>()

const DEFAULT_SUBFORM_PERM: ApprovalSubformPermission = {
  allowAdd: true,
  allowDelete: true,
  requireAtLeastOne: false,
}

const batchPresets: readonly { label: string; mode: FieldPermissionMode }[] = [
  { label: '全编辑', mode: 'editable' },
  { label: '全只读', mode: 'readonly' },
  { label: '全隐藏', mode: 'hidden' },
]

/**
 * 合并最新表单字段与节点已存字段权限，确保表单新增/重命名字段后节点权限面板实时对齐
 */
const resolvedFields = computed(() => {
  const existingMap = new Map(props.fields.map((item) => [item.field, item]))

  if (props.formFields.length > 0) {
    return props.formFields
      .filter((field) => field.type !== 'divider' && field.type !== 'alert')
      .map((field) => {
        const saved = existingMap.get(field.key)
        const isSubform = field.type === 'subform'
        const perm: ApprovalFieldPermission = saved
          ? {
              ...saved,
              label: field.label,
              ...(isSubform
                ? {
                    subform: {
                      ...DEFAULT_SUBFORM_PERM,
                      ...saved.subform,
                    },
                  }
                : {}),
            }
          : {
              field: field.key,
              label: field.label,
              mode: 'readonly',
              required: field.required,
              ...(isSubform ? { subform: { ...DEFAULT_SUBFORM_PERM } } : {}),
            }
        return {
          perm,
          isSubform,
          subform: perm.subform ?? { ...DEFAULT_SUBFORM_PERM },
        }
      })
  }

  return props.fields.map((perm) => ({
    perm,
    isSubform: Boolean(perm.subform),
    subform: perm.subform ?? { ...DEFAULT_SUBFORM_PERM },
  }))
})

function emitMerged(
  updater: (item: ApprovalFieldPermission) => ApprovalFieldPermission
) {
  emits(
    'replace',
    resolvedFields.value.map((entry) => updater({ ...entry.perm }))
  )
}

function updateField(
  fieldKey: string,
  patch: Partial<ApprovalFieldPermission>
) {
  emitMerged((item) => (item.field === fieldKey ? { ...item, ...patch } : item))
}

function updateSubform(
  fieldKey: string,
  patch: Partial<ApprovalSubformPermission>
) {
  emitMerged((item) =>
    item.field === fieldKey
      ? {
          ...item,
          subform: {
            ...DEFAULT_SUBFORM_PERM,
            ...item.subform,
            ...patch,
          },
        }
      : item
  )
}

function applyBatchMode(mode: FieldPermissionMode) {
  emitMerged((item) => ({
    ...item,
    mode,
    ...(mode !== 'editable' ? { required: false } : {}),
  }))
}
</script>
