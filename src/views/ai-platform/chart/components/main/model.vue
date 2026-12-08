<template>
  <a-popover
    v-model:open="open"
    :arrow="false"
    placement="topLeft"
    :trigger="['click']"
    :styles="popoverStyles"
  >
    <button
      type="button"
      data-agent-model-trigger
      class="h-32 max-w-220 inline-flex items-center gap-6 rounded-6 b-1-transparent bg-transparent px-8 text-regular cursor-pointer transition-colors hover:(border-muted bg-hover text-main) max-sm:(w-32 justify-center px-0)"
      :class="[
        !selectedModel ? 'cursor-not-allowed text-disabled' : '',
        open ? 'border-muted bg-hover text-main' : '',
      ]"
      :disabled="disabled || !selectedModel"
    >
      <Icon
        :name="
          selectedModel?.type === 'REASON'
            ? 'i-lucide:brain-circuit'
            : 'i-lucide:sparkles'
        "
        :size="15"
        :class="selectedModel?.type === 'REASON' ? 'text-primary' : ''"
      />
      <span class="truncate text-13px font-500 max-sm:hidden">
        {{ selectedModel?.name ?? '选择模型' }}
      </span>
      <span
        v-if="selectedModel"
        class="shrink-0 rounded-4 px-5 py-1 text-10px font-500 max-sm:hidden"
        :class="
          selectedModel.type === 'REASON'
            ? 'bg-primary/12 text-primary'
            : 'bg-muted text-secondary'
        "
      >
        {{ selectedModel.type }}
      </span>
      <Icon
        name="i-lucide:chevron-down"
        :size="14"
        class="text-muted transition-transform duration-150 max-sm:hidden"
        :class="{ 'rotate-180': open }"
      />
    </button>

    <template #content>
      <div class="w-324 bg-container">
        <div class="border-0 b-b-1-muted p-10">
          <a-input
            v-model:value="keyword"
            allow-clear
            placeholder="搜索模型名称或能力"
            aria-label="搜索模型"
          >
            <template #prefix>
              <Icon name="i-lucide:search" :size="14" class="text-muted" />
            </template>
          </a-input>
        </div>

        <div class="max-h-312 overflow-x-hidden overflow-y-auto p-8">
          <div
            v-if="filteredModels.length === 0"
            class="flex flex-col items-center justify-center gap-6 py-28 text-center"
          >
            <span
              class="size-36 inline-flex items-center justify-center rounded-10 bg-muted text-muted"
            >
              <Icon name="i-lucide:search-x" :size="18" />
            </span>
            <span class="text-12px text-secondary">未找到匹配的模型</span>
          </div>

          <div v-else class="flex flex-col gap-4">
            <button
              v-for="item in filteredModels"
              :key="item.id"
              type="button"
              :data-agent-model-option="item.id"
              class="model-option group w-full flex items-start gap-10 rounded-6 p-10 text-left cursor-pointer transition-colors duration-150"
              :class="
                item.id === selectedModel?.id
                  ? 'is-selected bg-primary/7'
                  : 'bg-transparent hover:bg-hover/75'
              "
              @click="selectModel(item.id)"
            >
              <span
                class="mt-1 size-34 shrink-0 inline-flex items-center justify-center rounded-9 transition-colors"
                :class="
                  item.id === selectedModel?.id
                    ? 'bg-primary text-white shadow-xs'
                    : item.type === 'REASON'
                      ? 'bg-primary/10 text-primary'
                      : 'bg-muted text-secondary group-hover:text-main'
                "
              >
                <Icon
                  :name="
                    item.type === 'REASON'
                      ? 'i-lucide:brain-circuit'
                      : 'i-lucide:sparkles'
                  "
                  :size="16"
                />
              </span>

              <span class="min-w-0 flex-1 flex flex-col gap-3">
                <span class="flex items-center justify-between gap-6">
                  <span class="min-w-0 flex items-center gap-6">
                    <strong
                      class="truncate text-13px text-main font-600 leading-18px"
                    >
                      {{ item.name }}
                    </strong>
                    <span
                      class="shrink-0 rounded-5 px-5 py-1 text-10px font-600 leading-13px"
                      :class="
                        item.type === 'REASON'
                          ? 'bg-primary/12 text-primary'
                          : 'bg-muted text-secondary'
                      "
                    >
                      {{ item.type }}
                    </span>
                  </span>

                  <span
                    v-if="item.id === selectedModel?.id"
                    class="size-18 shrink-0 inline-flex items-center justify-center rounded-full bg-primary/14 text-primary"
                  >
                    <Icon name="i-lucide:check" :size="12" />
                  </span>
                </span>

                <small class="truncate text-12px text-secondary leading-17px">
                  {{ item.desc }}
                </small>

                <span
                  v-if="item.context || item.speed"
                  class="mt-2 flex flex-wrap items-center gap-5"
                >
                  <span
                    v-if="item.context"
                    class="inline-flex items-center gap-3 rounded-6 b-1-muted bg-container px-6 py-2 text-10.5px text-secondary leading-13px tabular-nums"
                  >
                    <Icon
                      name="i-lucide:layers"
                      :size="10"
                      class="text-muted"
                    />
                    {{ item.context }} 上下文
                  </span>
                  <span
                    v-if="item.speed"
                    class="inline-flex items-center gap-3 rounded-6 b-1-muted bg-container px-6 py-2 text-10.5px text-secondary leading-13px"
                  >
                    <Icon name="i-lucide:zap" :size="10" class="text-muted" />
                    速度{{ item.speed }}
                  </span>
                </span>
              </span>
            </button>
          </div>
        </div>
      </div>
    </template>
  </a-popover>
</template>

<script setup lang="ts">
import type { AgentModel } from '../types'

const props = withDefaults(
  defineProps<{
    model?: AgentModel
    models?: AgentModel[]
    disabled?: boolean
  }>(),
  {
    models: () => [],
    disabled: false,
  }
)

const emits = defineEmits<{
  select: [id: string]
}>()

const open = shallowRef(false)
const keyword = shallowRef('')

const popoverStyles = {
  container: {
    padding: 0,
    borderRadius: '8px',
    overflow: 'hidden',
  },
}

const selectedModel = computed(() => props.model ?? props.models[0])
const filteredModels = computed(() => {
  const value = keyword.value.trim().toLowerCase()
  if (!value) return props.models
  return props.models.filter((item) =>
    [item.name, item.desc, item.type]
      .filter(Boolean)
      .some((text) => text.toLowerCase().includes(value))
  )
})

function selectModel(id: string) {
  if (!props.models.some((item) => item.id === id)) return

  emits('select', id)
  keyword.value = ''
  open.value = false
}
</script>

<style scoped>
.model-option {
  border: 1px solid transparent;
}

.model-option.is-selected {
  border-color: rgb(var(--w-color-primary) / 28%);
}
</style>
