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
      <img
        v-if="selectedModel?.providerLogo"
        :src="selectedModel.providerLogo"
        :alt="selectedModel.provider ?? selectedModel.name"
        class="size-15 shrink-0 object-contain"
        :class="{ 'is-mono-logo': selectedModel.providerLogoMono }"
      />
      <Icon
        v-else
        :name="getModelIcon(selectedModel)"
        :size="15"
        :class="selectedModel?.type === 'REASON' ? 'text-primary' : ''"
      />
      <span
        v-ellipsis-tooltip="selectedModel?.name"
        class="min-w-0 truncate text-13px font-500 max-sm:hidden"
      >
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
        class="shrink-0 text-muted transition-transform duration-150 max-sm:hidden"
        :class="{ 'rotate-180': open }"
      />
    </button>

    <template #content>
      <div class="model-picker w-620 max-w-[92vw] flex flex-col bg-container">
        <div class="h-345 min-h-0 flex">
          <!-- 左侧供应商导航栏 -->
          <nav
            class="provider-rail w-46 shrink-0 flex flex-col items-center border-0 b-r-1-muted bg-[rgb(var(--w-bg-secondary)/35%)] py-6"
            aria-label="模型供应商筛选"
          >
            <div
              class="provider-scroll relative min-h-0 w-full flex-1 overflow-x-hidden overflow-y-auto"
            >
              <div class="relative w-full flex flex-col items-center gap-4">
                <span
                  class="provider-indicator pointer-events-none absolute right-0 top-0 w-3 rounded-full bg-primary"
                  :style="indicatorStyle"
                  aria-hidden="true"
                />

                <button
                  :ref="(el) => setProviderBtnRef(ALL_PROVIDER, el)"
                  type="button"
                  class="provider-btn relative size-34 shrink-0 inline-flex items-center justify-center rounded-8 border-0 bg-transparent text-secondary cursor-pointer transition-colors hover:(bg-hover text-main)"
                  :class="activeProvider === ALL_PROVIDER ? 'is-active' : ''"
                  aria-label="全部模型"
                  :aria-pressed="activeProvider === ALL_PROVIDER"
                  @click="selectProvider(ALL_PROVIDER)"
                >
                  <Icon name="i-lucide:star" :size="17" />
                </button>

                <span
                  class="my-2 h-1 w-22 shrink-0 bg-muted"
                  aria-hidden="true"
                />

                <button
                  v-for="provider in providers"
                  :key="provider.id"
                  :ref="(el) => setProviderBtnRef(provider.id, el)"
                  type="button"
                  class="provider-btn relative size-34 shrink-0 inline-flex items-center justify-center rounded-8 border-0 bg-transparent text-secondary cursor-pointer transition-colors hover:(bg-hover text-main)"
                  :class="activeProvider === provider.id ? 'is-active' : ''"
                  :aria-label="provider.name"
                  :aria-pressed="activeProvider === provider.id"
                  @click="selectProvider(provider.id)"
                >
                  <img
                    v-if="provider.logo"
                    :src="provider.logo"
                    :alt="provider.name"
                    class="size-19 object-contain"
                    :class="{ 'is-mono-logo': provider.logoMono }"
                  />
                  <Icon v-else :name="provider.icon" :size="17" />
                </button>
              </div>
            </div>

            <div
              class="mt-4 w-full flex justify-center border-0 b-t-1-muted pt-4"
            >
              <button
                type="button"
                class="size-34 shrink-0 inline-flex items-center justify-center rounded-8 border-0 bg-transparent text-secondary cursor-pointer transition-colors hover:(bg-hover text-main)"
                aria-label="管理模型与供应商"
                @click="openProviderManage"
              >
                <Icon name="i-lucide:plus" :size="18" />
              </button>
            </div>
          </nav>

          <!-- 中间搜索与模型列表 -->
          <div class="min-w-0 flex-1 flex flex-col border-0 b-r-1-muted">
            <div class="border-0 b-b-1-muted px-10 py-8">
              <a-input
                ref="searchInputRef"
                v-model:value="keyword"
                allow-clear
                placeholder="搜索模型..."
                aria-label="搜索模型"
              >
                <template #prefix>
                  <Icon name="i-lucide:search" :size="14" class="text-muted" />
                </template>
              </a-input>
            </div>

            <div
              class="model-list h-296 overflow-x-hidden overflow-y-auto px-6 py-6"
              role="listbox"
              aria-label="模型列表"
              @mouseleave="hoveredModelId = ''"
            >
              <div
                v-if="filteredModels.length === 0"
                class="h-full flex flex-col items-center justify-center gap-6 text-center"
              >
                <span
                  class="size-36 inline-flex items-center justify-center rounded-10 bg-muted text-muted"
                >
                  <Icon name="i-lucide:search-x" :size="18" />
                </span>
                <span class="text-12px text-secondary">未找到匹配的模型</span>
              </div>

              <div v-else class="flex flex-col gap-2">
                <button
                  v-for="(item, index) in filteredModels"
                  :key="item.id"
                  type="button"
                  role="option"
                  :aria-selected="item.id === selectedModel?.id"
                  :data-agent-model-option="item.id"
                  class="model-row h-36 min-w-0 w-full flex items-center justify-between gap-8 rounded-7 border-0 px-8 text-left cursor-pointer transition-colors duration-120"
                  :class="
                    item.id === selectedModel?.id
                      ? 'is-selected bg-primary/8'
                      : 'bg-transparent hover:bg-hover/75'
                  "
                  @mouseenter="hoveredModelId = item.id"
                  @focus="hoveredModelId = item.id"
                  @click="selectModel(item.id)"
                >
                  <span class="min-w-0 flex-1 flex items-center gap-7">
                    <span
                      class="size-20 shrink-0 inline-flex items-center justify-center rounded-5"
                      :class="
                        item.providerLogo
                          ? 'bg-transparent'
                          : item.id === selectedModel?.id
                            ? 'bg-primary/14 text-primary'
                            : 'bg-muted/80 text-secondary'
                      "
                    >
                      <img
                        v-if="item.providerLogo"
                        :src="item.providerLogo"
                        :alt="item.provider ?? item.name"
                        class="size-16 object-contain"
                        :class="{ 'is-mono-logo': item.providerLogoMono }"
                      />
                      <Icon v-else :name="getModelIcon(item)" :size="12" />
                    </span>

                    <span
                      v-ellipsis-tooltip="item.name"
                      class="min-w-0 truncate text-13px text-main font-500 leading-18px"
                    >
                      {{ item.name }}
                    </span>

                    <Icon
                      v-if="item.id === selectedModel?.id"
                      name="i-lucide:check"
                      :size="14"
                      class="shrink-0 text-primary"
                    />

                    <span
                      v-if="item.provider"
                      v-ellipsis-tooltip="item.provider"
                      class="min-w-0 max-w-92 shrink truncate text-12px text-muted leading-16px"
                    >
                      {{ item.provider }}
                    </span>
                  </span>

                  <kbd
                    v-if="index < MAX_SHORTCUT_COUNT"
                    class="shortcut-badge shrink-0 rounded-5 bg-[rgb(var(--w-bg-secondary)/85%)] px-6 py-2 text-11px text-secondary leading-13px font-sans tabular-nums"
                  >
                    Ctrl+{{ index + 1 }}
                  </kbd>
                </button>
              </div>
            </div>
          </div>

          <!-- 右侧推理强度与模型信息栏 -->
          <aside class="w-196 shrink-0 flex flex-col max-sm:hidden">
            <div
              class="min-w-0 flex items-center gap-6 border-0 b-b-1-muted px-12 py-12"
            >
              <span class="shrink-0 text-12.5px text-secondary">Reasoning</span>
              <span
                v-if="detailModel"
                v-ellipsis-tooltip="detailModel.name"
                class="min-w-0 flex-1 truncate text-12.5px text-main font-500"
              >
                {{ detailModel.name }}
              </span>
            </div>

            <div class="flex flex-col gap-2 p-6">
              <button
                v-for="option in REASONING_OPTIONS"
                :key="option.value"
                type="button"
                class="h-34 w-full flex items-center justify-between gap-8 rounded-7 border-0 px-10 text-left text-13px cursor-pointer transition-colors"
                :class="
                  reasoning === option.value
                    ? 'bg-primary/8 text-main font-500'
                    : 'bg-transparent text-regular hover:bg-hover/75'
                "
                :aria-pressed="reasoning === option.value"
                @click="reasoning = option.value"
              >
                <span>{{ option.label }}</span>
                <Icon
                  v-if="reasoning === option.value"
                  name="i-lucide:check"
                  :size="14"
                  class="shrink-0 text-primary"
                />
              </button>
            </div>

            <div
              v-if="detailModel"
              class="mt-auto flex flex-col gap-6 border-0 b-t-1-muted px-12 py-10"
            >
              <div class="flex items-center justify-between gap-6">
                <span class="text-11.5px text-muted">类型</span>
                <span
                  class="rounded-4 px-5 py-1 text-10px font-600 leading-13px"
                  :class="
                    detailModel.type === 'REASON'
                      ? 'bg-primary/12 text-primary'
                      : 'bg-muted text-secondary'
                  "
                >
                  {{ detailModel.type }}
                </span>
              </div>

              <div
                v-if="detailModel.context"
                class="flex items-center justify-between gap-6 text-12px"
              >
                <span class="text-muted">上下文</span>
                <span class="text-main font-500 tabular-nums">
                  {{ detailModel.context }}
                </span>
              </div>

              <div
                v-if="detailModel.speed"
                class="flex items-center justify-between gap-6 text-12px"
              >
                <span class="text-muted">速度</span>
                <span class="text-main font-500">{{ detailModel.speed }}</span>
              </div>

              <p
                v-ellipsis-tooltip="detailModel.desc"
                class="mb-0 mt-2 truncate text-11.5px text-secondary leading-16px"
              >
                {{ detailModel.desc }}
              </p>
            </div>
          </aside>
        </div>

        <!-- 底部状态栏 -->
        <div
          class="flex items-center justify-between gap-8 border-0 b-t-1-muted bg-[rgb(var(--w-bg-secondary)/35%)] px-12 py-7 text-11.5px text-secondary"
        >
          <span>
            {{ activeProviderLabel }} · 共 {{ filteredModels.length }} 个模型
          </span>
          <span class="text-muted"> 推理强度：{{ activeReasoningLabel }} </span>
        </div>
      </div>
    </template>
  </a-popover>
</template>

<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import { useRouter } from 'vue-router'
import type { ComponentPublicInstance } from 'vue'
import type { AgentModel, AgentReasoningEffort } from '../types'

const ALL_PROVIDER = '__all__'
const MAX_SHORTCUT_COUNT = 9
const INDICATOR_HEIGHT = 20

const REASONING_OPTIONS: readonly {
  label: string
  value: AgentReasoningEffort
}[] = [
  { label: 'Default', value: 'default' },
  { label: 'Low', value: 'low' },
  { label: 'High', value: 'high' },
  { label: 'Max', value: 'max' },
]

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

const reasoning = defineModel<AgentReasoningEffort>('reasoning', {
  default: 'default',
})

const router = useRouter()
const open = shallowRef(false)
const keyword = shallowRef('')
const activeProvider = shallowRef(ALL_PROVIDER)
const hoveredModelId = shallowRef('')
const searchInputRef = useTemplateRef<{ focus?: () => void }>('searchInputRef')
const providerBtnRefs = new Map<string, HTMLElement>()
const indicatorOffset = shallowRef(0)
const indicatorReady = shallowRef(false)
const indicatorAnimate = shallowRef(false)

const indicatorStyle = computed(() => ({
  height: `${INDICATOR_HEIGHT}px`,
  opacity: indicatorReady.value ? 1 : 0,
  top: `${indicatorOffset.value}px`,
  transition: indicatorAnimate.value
    ? 'top 200ms var(--w-motion-ease, cubic-bezier(0.22, 1, 0.36, 1)), opacity 150ms ease'
    : 'opacity 150ms ease',
}))

const popoverStyles = {
  container: {
    padding: 0,
    borderRadius: '12px',
    overflow: 'hidden',
  },
}

const providers = computed(() => {
  const seen = new Map<
    string,
    {
      id: string
      name: string
      icon: string
      logo?: string
      logoMono?: boolean
    }
  >()
  for (const item of props.models) {
    const id = item.providerId ?? item.provider
    if (!id || seen.has(id)) continue
    seen.set(id, {
      id,
      name: item.provider ?? id,
      icon: item.providerIcon ?? getModelIcon(item),
      logo: item.providerLogo,
      logoMono: item.providerLogoMono,
    })
  }
  return [...seen.values()]
})

const selectedModel = computed(() => props.model ?? props.models[0])

const filteredModels = computed(() => {
  const value = keyword.value.trim().toLowerCase()
  return props.models.filter((item) => {
    const itemProviderId = item.providerId ?? item.provider
    if (
      activeProvider.value !== ALL_PROVIDER &&
      itemProviderId !== activeProvider.value
    ) {
      return false
    }
    if (!value) return true
    return [item.name, item.desc, item.type, item.provider]
      .filter(Boolean)
      .some((text) => text!.toLowerCase().includes(value))
  })
})

const detailModel = computed(() => {
  if (hoveredModelId.value) {
    const hovered = props.models.find(
      (item) => item.id === hoveredModelId.value
    )
    if (hovered) return hovered
  }
  return selectedModel.value
})

const activeProviderLabel = computed(() => {
  if (activeProvider.value === ALL_PROVIDER) return '全部供应商'
  return (
    providers.value.find((item) => item.id === activeProvider.value)?.name ??
    '全部供应商'
  )
})

const activeReasoningLabel = computed(
  () =>
    REASONING_OPTIONS.find((item) => item.value === reasoning.value)?.label ??
    'Default'
)

function setProviderBtnRef(
  id: string,
  el: Element | ComponentPublicInstance | null
) {
  if (el instanceof HTMLElement) {
    providerBtnRefs.set(id, el)
  } else {
    providerBtnRefs.delete(id)
  }
}

function syncIndicator(shouldAnimate: boolean) {
  const target = providerBtnRefs.get(activeProvider.value)
  if (!target) {
    indicatorReady.value = false
    return
  }
  indicatorAnimate.value = shouldAnimate
  indicatorOffset.value = Math.round(
    target.offsetTop + (target.offsetHeight - INDICATOR_HEIGHT) / 2
  )
  indicatorReady.value = true
}

watch(open, (isOpen) => {
  if (!isOpen) {
    hoveredModelId.value = ''
    indicatorReady.value = false
    return
  }
  nextTick(() => {
    syncIndicator(false)
    searchInputRef.value?.focus?.()
  })
})

watch([activeProvider, providers], () => {
  if (!open.value) return
  nextTick(() => {
    syncIndicator(true)
  })
})

useEventListener(window, 'keydown', (event: KeyboardEvent) => {
  if (!open.value) return
  if (event.key === 'Escape') {
    open.value = false
    return
  }
  if (!(event.ctrlKey || event.metaKey)) return
  const index = Number(event.key) - 1
  if (!Number.isInteger(index) || index < 0 || index >= MAX_SHORTCUT_COUNT) {
    return
  }
  const target = filteredModels.value[index]
  if (!target) return
  event.preventDefault()
  selectModel(target.id)
})

function getModelIcon(item?: AgentModel) {
  if (item?.providerIcon) return item.providerIcon
  return item?.type === 'REASON'
    ? 'i-lucide:brain-circuit'
    : 'i-lucide:sparkles'
}

function selectProvider(providerId: string) {
  activeProvider.value = providerId
  hoveredModelId.value = ''
}

function selectModel(id: string) {
  if (!props.models.some((item) => item.id === id)) return

  emits('select', id)
  keyword.value = ''
  hoveredModelId.value = ''
  open.value = false
}

function openProviderManage() {
  open.value = false
  void router.push('/ai-platform/model-provider')
}
</script>

<style scoped>
.model-picker {
  box-shadow: 0 12px 32px rgb(0 0 0 / 8%);
}

.provider-scroll {
  scrollbar-width: none;
}

.provider-scroll::-webkit-scrollbar {
  display: none;
}

.provider-btn.is-active {
  color: rgb(var(--w-color-primary));
  background: rgb(var(--w-color-primary) / 10%);
}

:global([data-theme='dark']) .is-mono-logo {
  filter: invert(1);
}

.model-list {
  scrollbar-color: rgb(var(--w-text-muted) / 35%) transparent;
  scrollbar-width: thin;
}

.model-row:hover .shortcut-badge,
.model-row.is-selected .shortcut-badge {
  background: rgb(var(--w-bg-container));
}
</style>
