<template>
  <aside
    class="min-h-0 grid grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-8 b-1-secondary bg-container shadow-xs"
  >
    <header class="border-b border-regular px-12 py-10">
      <h2 class="m-0 text-14px font-700 text-primary">审批组件</h2>
      <p class="m-0 mt-3 text-12px text-secondary">
        参考钉钉审批节点能力，点击插入到当前节点后
      </p>
    </header>

    <div class="min-h-0 grid grid-rows-[auto_minmax(0,1fr)] overflow-hidden">
      <div class="px-12 py-10">
        <a-segmented
          v-model:value="activePaletteTab"
          :options="paletteTabOptions"
          block
        />
      </div>

      <div
        v-if="activePaletteTab === 'components'"
        class="min-h-0 p-12 w-full h-full overflow-x-hidden overflow-y-auto"
      >
        <div class="grid grid-cols-3 gap-8">
          <a-tooltip
            v-for="item in palette"
            :key="item.type"
            :title="item.description"
          >
            <button
              type="button"
              class="group aspect-square w-full flex flex-col cursor-pointer items-center justify-center gap-7 rounded-8 b-1-secondary bg-container px-6 text-center transition-[border-color,background-color,transform] duration-150 hover:(border-primary/50 bg-primary/5) active:scale-98 disabled:(cursor-not-allowed opacity-50)"
              :disabled="readonly"
              @click="emits('add', item)"
            >
              <span
                class="size-34 flex shrink-0 items-center justify-center rounded-9 text-white"
                :style="{ backgroundColor: item.accent }"
              >
                <Icon :name="item.icon" :size="18" />
              </span>
              <span
                class="max-w-full truncate text-12px text-main font-500 leading-16px group-hover:text-primary"
              >
                {{ item.title }}
              </span>
            </button>
          </a-tooltip>
        </div>
      </div>

      <div
        v-else
        class="min-h-0 p-12 w-full h-full overflow-x-hidden overflow-y-auto"
      >
        <div class="grid grid-cols-3 gap-8">
          <a-tooltip
            v-for="template in templates"
            :key="template.id"
            :title="template.description"
          >
            <button
              type="button"
              class="group aspect-square w-full flex flex-col cursor-pointer items-center justify-center gap-7 rounded-8 b-1-secondary bg-container px-6 text-center transition-[border-color,background-color,transform] duration-150 hover:(border-primary/50 bg-primary/5) active:scale-98 disabled:(cursor-not-allowed opacity-50)"
              :disabled="readonly"
              @click="emits('applyTemplate', template.id)"
            >
              <span
                class="size-34 flex shrink-0 items-center justify-center rounded-9 bg-primary/10 text-primary"
              >
                <Icon :name="template.icon" :size="18" />
              </span>
              <span
                class="max-w-full truncate text-12px text-main font-500 leading-16px group-hover:text-primary"
              >
                {{ template.title }}
              </span>
            </button>
          </a-tooltip>
        </div>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import type { ApprovalPaletteItem, ApprovalTemplateItem } from '../types'

withDefaults(
  defineProps<{
    palette: readonly ApprovalPaletteItem[]
    templates: readonly ApprovalTemplateItem[]
    readonly?: boolean
  }>(),
  { readonly: false }
)

const emits = defineEmits<{
  add: [item: ApprovalPaletteItem]
  applyTemplate: [id: string]
}>()

const activePaletteTab = shallowRef<'components' | 'templates'>('components')
const paletteTabOptions = [
  { label: '审批组件', value: 'components' },
  { label: '流程模板', value: 'templates' },
]
</script>
