<template>
  <a-modal
    :open="open"
    :footer="null"
    :width="'min(1440px, 95vw)'"
    :styles="{ body: { padding: 0 } }"
    title="实时运行预览与调试台"
    @cancel="emits('close')"
  >
    <div class="flex-y-center gap-10 border-0 b-b-1-secondary px-14 py-10">
      <span class="text-xs text-muted">
        使用真实 Runtime
        引擎渲染，事件流、弹窗/表单方法调用、查询与远程物料均实时生效
      </span>

      <div class="ml-auto flex-y-center gap-8">
        <a-select
          :value="designer.activePageId.value"
          class="w-136px"
          :options="pageOptions"
          @change="onSwitchPage(String($event))"
        />
        <a-select
          :value="String(designer.previewUser.role)"
          class="w-120px"
          :options="roleOptions"
          @change="onRoleChange"
        />
        <a-select
          :value="designer.previewDevice.value"
          class="w-136px"
          :options="deviceOptions"
          @change="designer.setDevice($event as never)"
        />
        <a-button @click="refresh">
          <template #icon>
            <Icon name="i-lucide:refresh-cw" :size="12" />
          </template>
          重置并刷新
        </a-button>
        <a-button
          :type="consoleOpen ? 'primary' : 'default'"
          @click="consoleOpen = !consoleOpen"
        >
          <template #icon>
            <Icon name="i-lucide:terminal" :size="12" />
          </template>
          调试台 ({{ designer.runtime.flowLogs.length }})
        </a-button>
      </div>
    </div>

    <div
      class="grid h-[76vh] min-h-[420px] overflow-hidden"
      :class="consoleOpen ? 'grid-cols-[minmax(0,1fr)_340px]' : 'grid-cols-1'"
    >
      <div class="min-h-0 overflow-auto bg-page p-20">
        <div
          v-if="!allowed"
          class="mx-auto flex max-w-520px flex-col items-center gap-10 rounded-10 b-1-secondary bg-container p-40"
        >
          <Icon name="i-lucide:shield-x" :size="32" class="text-error" />
          <div class="text-sm text-main font-600">当前角色无权访问该页面</div>
          <div class="text-xs text-secondary">
            可在左侧「权限」或「数据与逻辑」中配置角色访问范围
          </div>
        </div>

        <a-config-provider v-else :theme="antdTheme">
          <div
            class="mx-auto overflow-hidden rounded-10 b-1-secondary bg-container shadow-card"
            :style="deviceStyle"
          >
            <SchemaRenderer
              :key="designer.activePageId.value"
              :runtime="designer.runtime"
              :components="previewComponents"
            />
          </div>
        </a-config-provider>
      </div>

      <!-- Marsview 实时运行调试控制台 -->
      <aside
        v-if="consoleOpen"
        class="min-h-0 flex flex-col border-0 b-l-1-secondary bg-container overflow-hidden"
      >
        <div
          class="flex-between-center shrink-0 border-0 b-b-1-secondary px-10 py-8"
        >
          <a-segmented
            size="small"
            :value="consoleTab"
            :options="[
              { label: '事件流轨迹', value: 'flows' },
              { label: '变量', value: 'vars' },
              { label: '接口', value: 'queries' },
            ]"
            @change="
              consoleTab = String($event) as 'flows' | 'vars' | 'queries'
            "
          />
          <button
            v-if="consoleTab === 'flows' && designer.runtime.flowLogs.length"
            class="border-0 bg-transparent p-0 text-11px text-muted cursor-pointer hover:text-error"
            type="button"
            @click="designer.runtime.clearFlowLogs()"
          >
            清空
          </button>
        </div>

        <div class="min-h-0 flex-1 overflow-auto p-10">
          <!-- 事件流轨迹 -->
          <div v-if="consoleTab === 'flows'" class="grid gap-8">
            <div
              v-for="run in designer.runtime.flowLogs"
              :key="run.id"
              class="rounded-7 b-1-secondary bg-secondary/40 p-8"
            >
              <div class="flex-between-center gap-6">
                <span
                  class="inline-flex-y-center gap-5 text-12px font-600 text-main truncate"
                >
                  <Icon
                    :name="
                      run.status === 'success'
                        ? 'i-lucide:circle-check'
                        : 'i-lucide:circle-x'
                    "
                    :size="13"
                    :class="
                      run.status === 'success' ? 'text-success' : 'text-error'
                    "
                  />
                  {{ run.source }} · {{ run.eventName }}
                </span>
                <span class="shrink-0 text-10px text-muted font-mono">
                  {{ run.duration }}ms
                </span>
              </div>
              <div class="mt-6 grid gap-4">
                <div
                  v-for="(entry, idx) in run.entries"
                  :key="`${entry.nodeId}-${idx}`"
                  class="rounded-5 bg-container px-7 py-5 text-11px b-1-secondary"
                >
                  <div class="flex-between-center gap-4">
                    <span class="font-600 text-main">
                      {{ idx + 1 }}. {{ entry.title }}
                    </span>
                    <span
                      class="text-10px"
                      :class="
                        entry.status === 'error'
                          ? 'text-error'
                          : entry.status === 'skipped'
                            ? 'text-muted'
                            : 'text-success'
                      "
                    >
                      {{ entry.branch || entry.status }}
                    </span>
                  </div>
                  <div
                    v-if="entry.detail"
                    class="mt-2 truncate font-mono text-10px text-muted"
                  >
                    {{ entry.detail }}
                  </div>
                </div>
              </div>
            </div>

            <div
              v-if="!designer.runtime.flowLogs.length"
              class="py-32 text-center text-xs text-muted"
            >
              交互触发组件事件流后，将在此实时追踪每一步执行与分支命中结果
            </div>
          </div>

          <!-- 实时变量 -->
          <div v-else-if="consoleTab === 'vars'" class="grid gap-6">
            <div
              v-for="[key, val] in variableEntries"
              :key="key"
              class="rounded-6 b-1-secondary bg-secondary/40 p-8"
            >
              <div class="text-11px font-mono font-600 text-primary">
                variables.{{ key }}
              </div>
              <pre
                class="mt-4 mb-0 max-h-100px overflow-auto font-mono text-11px text-main"
                >{{ formatValue(val) }}</pre>
            </div>
            <div
              v-if="!variableEntries.length"
              class="py-32 text-center text-xs text-muted"
            >
              当前暂无运行时变量
            </div>
          </div>

          <!-- 实时接口状态 -->
          <div v-else class="grid gap-6">
            <div
              v-for="q in designer.queries.value"
              :key="q.id"
              class="rounded-6 b-1-secondary bg-secondary/40 p-8"
            >
              <div class="flex-between-center">
                <span class="text-12px font-600 text-main">{{ q.name }}</span>
                <button
                  class="border-0 bg-transparent p-0 text-11px text-primary cursor-pointer"
                  type="button"
                  @click="designer.runtime.runQuery(q.id)"
                >
                  重新拉取
                </button>
              </div>
              <div class="mt-2 font-mono text-10px text-muted">
                queries.{{ q.id }}
              </div>
              <div
                v-if="designer.runtime.queries[q.id]?.error"
                class="mt-4 text-11px text-error"
              >
                {{ designer.runtime.queries[q.id]?.error }}
              </div>
              <pre
                v-else
                class="mt-4 mb-0 max-h-120px overflow-auto font-mono text-10px text-secondary"
                >{{ formatValue(designer.runtime.queries[q.id]?.data) }}</pre>
            </div>
          </div>
        </div>
      </aside>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, shallowRef, watch } from 'vue'
import { Icon } from '@/components/icon'
import { SchemaRenderer } from './runtime'
import { useDesignerContext } from '../hooks'
import { DEVICE_PRESETS } from '../types'

const props = defineProps<{ open: boolean }>()
const emits = defineEmits<{ close: [] }>()

const designer = useDesignerContext()
const consoleOpen = shallowRef(false)
const consoleTab = shallowRef<'flows' | 'vars' | 'queries'>('flows')

const previewComponents = computed(() => {
  if (!props.open) return []
  designer.activeDoc.value.structureVersion.value
  return designer.activeDoc.value.toTree()
})

const variableEntries = computed(() =>
  Object.entries(designer.runtime.variables)
)

const pageOptions = computed(() =>
  designer.pagesMeta.value.map((page) => ({
    label: page.name,
    value: page.id,
    disabled: !designer.runtime.canAccessPage(page.id),
  }))
)

const roleOptions = computed(() => {
  const roles = designer.permissions.value.roles ?? []
  const options = roles.map((role) => ({
    label: role.name,
    value: role.id,
  }))
  if (!options.some((item) => item.value === 'admin')) {
    options.unshift({ label: '管理员', value: 'admin' })
  }
  return options
})

const deviceOptions = computed(() =>
  DEVICE_PRESETS.map((preset) => ({
    label:
      preset.value === 'custom'
        ? '自定义'
        : `${preset.label} ${preset.width}×${preset.height}`,
    value: preset.value,
  }))
)

const allowed = computed(() =>
  designer.runtime.canAccessPage(designer.activePageId.value)
)

const antdTheme = computed(() => {
  const color = designer.theme.value.primaryColor
  const radius = designer.theme.value.borderRadius
  return {
    token: {
      ...(color && /^#[0-9a-fA-F]{6}$/.test(color)
        ? { colorPrimary: color }
        : {}),
      ...(typeof radius === 'number' ? { borderRadius: radius } : {}),
    },
  }
})

const deviceStyle = computed(() => {
  const size = designer.deviceSize.value
  return {
    width: `${size.width}px`,
    minHeight: `${Math.min(size.height, 860)}px`,
  }
})

let runToken = 0
let queriesLoaded = false

async function runPreviewInit(forceRefreshQueries: boolean) {
  const token = ++runToken
  designer.runtime.resetNodeOverrides()
  if (!props.open || !allowed.value) return
  await nextTick()
  if (token !== runToken || !props.open || !allowed.value) return
  if (forceRefreshQueries || !queriesLoaded) {
    await designer.runtime.refreshAutoQueries()
    if (token !== runToken || !props.open || !allowed.value) return
    queriesLoaded = true
  }
  await designer.runtime.runPageOnLoad()
}

watch(
  [() => props.open, () => designer.activePageId.value, allowed],
  ([isOpen, pageId, isAllowed], prev) => {
    const [wasOpen, prevPageId, wasAllowed] = prev ?? [false, '', false]
    if (!isOpen) {
      runToken += 1
      queriesLoaded = false
      if (wasOpen) {
        designer.runtime.resetNodeOverrides()
      }
      return
    }
    if (!isAllowed) {
      runToken += 1
      designer.runtime.resetNodeOverrides()
      return
    }
    if (!wasOpen || !wasAllowed || pageId !== prevPageId) {
      void runPreviewInit(!wasOpen || !queriesLoaded)
    }
  },
  { immediate: true }
)

function onRoleChange(value: unknown) {
  designer.previewUser.role = String(value)
}

function onSwitchPage(pageId: string) {
  designer.setActivePage(pageId)
}

async function refresh() {
  await runPreviewInit(true)
}

onBeforeUnmount(() => {
  runToken += 1
  queriesLoaded = false
  designer.runtime.resetNodeOverrides()
})

function formatValue(val: unknown) {
  if (val === undefined) return 'undefined'
  try {
    return JSON.stringify(val, null, 2).slice(0, 1200)
  } catch {
    return String(val)
  }
}
</script>
