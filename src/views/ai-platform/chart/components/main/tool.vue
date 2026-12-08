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
      data-agent-tool-trigger
      class="h-32 inline-flex items-center gap-6 rounded-6 b-1-transparent bg-transparent px-8 text-regular cursor-pointer transition-colors hover:(border-muted bg-hover text-main) disabled:(cursor-not-allowed text-disabled) max-sm:(w-32 justify-center px-0)"
      :class="open ? 'border-muted bg-hover text-main' : ''"
      :disabled="disabled"
    >
      <Icon
        name="i-lucide:wrench"
        :size="15"
        :class="enabledTools.length > 0 ? 'text-primary' : ''"
      />
      <span class="text-13px font-500 max-sm:hidden">工具</span>
      <span
        class="h-18 min-w-18 inline-flex items-center justify-center rounded-4 px-5 text-11px font-600 tabular-nums max-sm:hidden"
        :class="
          enabledTools.length > 0
            ? 'bg-primary/12 text-primary'
            : 'bg-muted text-secondary'
        "
      >
        {{ enabledTools.length }}
      </span>
      <Icon
        name="i-lucide:chevron-down"
        :size="14"
        class="text-muted transition-transform duration-150 max-sm:hidden"
        :class="{ 'rotate-180': open }"
      />
    </button>

    <template #content>
      <div class="w-308 bg-container">
        <div
          class="flex items-center justify-between gap-8 border-0 b-b-1-muted px-14 py-10"
        >
          <div class="flex items-center gap-6">
            <span class="text-13px text-main font-600">工具与能力</span>
            <span
              class="rounded-full bg-primary/10 px-7 py-1 text-10.5px text-primary font-600 tabular-nums"
            >
              已开启 {{ enabledTools.length }} / {{ tools.length }}
            </span>
          </div>
          <button
            type="button"
            class="h-22 rounded-6 border-0 bg-transparent px-6 text-11px text-secondary cursor-pointer transition-colors hover:(bg-hover text-main) disabled:(cursor-not-allowed opacity-50)"
            :disabled="disabled"
            @click="toggleAllTools"
          >
            {{ allEnabled ? '全部关闭' : '全部开启' }}
          </button>
        </div>

        <div class="flex flex-col gap-4 p-8">
          <label
            v-for="tool in tools"
            :key="tool.key"
            class="tool-row flex items-center justify-between gap-10 rounded-6 px-10 py-9 cursor-pointer transition-colors duration-150"
            :class="
              tool.enabled
                ? 'is-enabled bg-primary/5 hover:bg-primary/8'
                : 'bg-transparent hover:bg-hover/75'
            "
          >
            <span class="min-w-0 flex items-center gap-10">
              <span
                class="size-34 shrink-0 inline-flex items-center justify-center rounded-9 transition-colors"
                :class="
                  tool.enabled
                    ? 'bg-primary/12 text-primary'
                    : 'bg-muted text-secondary'
                "
              >
                <Icon :name="tool.icon" :size="16" />
              </span>
              <span class="min-w-0">
                <strong
                  class="block truncate text-13px text-main font-600 leading-18px"
                >
                  {{ tool.label }}
                </strong>
                <small
                  class="mt-2 block truncate text-11.5px text-secondary leading-16px"
                >
                  {{ tool.desc ?? '按需开启该能力' }}
                </small>
              </span>
            </span>

            <a-switch
              :checked="tool.enabled"
              :data-agent-tool-switch="tool.key"
              :disabled="disabled"
              size="small"
              class="shrink-0"
              @change="emits('toggle', { key: tool.key, enabled: !!$event })"
            />
          </label>
        </div>

        <div
          class="border-0 b-t-1-muted bg-[rgb(var(--w-bg-secondary)/55%)] px-14 py-8 text-11px text-muted leading-16px"
        >
          开启的能力会在 Agent 思考与生成阶段按需自动调用
        </div>
      </div>
    </template>
  </a-popover>
</template>

<script setup lang="ts">
import type { AgentTool } from '../types'

const props = withDefaults(
  defineProps<{
    tools?: AgentTool[]
    disabled?: boolean
  }>(),
  {
    tools: () => [],
    disabled: false,
  }
)

const emits = defineEmits<{
  toggle: [payload: { key: string; enabled: boolean }]
}>()

const open = shallowRef(false)
const enabledTools = computed(() => props.tools.filter((item) => item.enabled))
const allEnabled = computed(
  () =>
    props.tools.length > 0 && enabledTools.value.length === props.tools.length
)

const popoverStyles = {
  container: {
    padding: 0,
    borderRadius: '8px',
    overflow: 'hidden',
  },
}

function toggleAllTools() {
  if (props.disabled) return
  const next = !allEnabled.value
  for (const tool of props.tools) {
    if (tool.enabled !== next) {
      emits('toggle', { key: tool.key, enabled: next })
    }
  }
}
</script>

<style scoped>
.tool-row {
  border: 1px solid transparent;
}

.tool-row.is-enabled {
  border-color: rgb(var(--w-color-primary) / 18%);
}
</style>
