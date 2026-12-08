<template>
  <a-drawer
    :open="open"
    title="物料中心"
    :size="760"
    :styles="{ body: { padding: 0 } }"
    @close="emits('close')"
  >
    <div class="grid h-full grid-rows-[auto_minmax(0,1fr)]">
      <div class="flex-between-center border-0 b-b-1-secondary px-14 py-10">
        <div class="flex gap-4">
          <button
            class="lc-mat-tab"
            :class="{ 'is-active': activeTab === 'presets' }"
            type="button"
            @click="activeTab = 'presets'"
          >
            快速体验物料
            <span class="lc-mat-tab__count">{{
              ONLINE_MATERIAL_PRESETS.length
            }}</span>
          </button>
          <button
            class="lc-mat-tab"
            :class="{ 'is-active': activeTab === 'list' }"
            type="button"
            @click="activeTab = 'list'"
          >
            已注册物料
            <span class="lc-mat-tab__count">{{ registryItems.length }}</span>
          </button>
          <button
            class="lc-mat-tab"
            :class="{ 'is-active': activeTab === 'register' }"
            type="button"
            @click="activeTab = 'register'"
          >
            在线注册新物料
          </button>
        </div>

        <a-segmented
          v-if="activeTab === 'list'"
          :value="filterScope"
          :options="[
            { label: '全部', value: 'all' },
            { label: '远程/在线', value: 'remote' },
            { label: '内置', value: 'builtin' },
          ]"
          @change="filterScope = String($event) as FilterScope"
        />
      </div>

      <div class="min-h-0 h-full w-full overflow-x-hidden overflow-y-auto">
        <!-- Tab 1: 快速体验预设物料 -->
        <div v-if="activeTab === 'presets'" class="grid gap-12 p-14">
          <div
            class="rounded-8 bg-primary/5 b-1-primary/20 p-10 text-xs text-secondary leading-20px"
          >
            平台支持 <strong>Global Bridge 脚本</strong>、<strong
              >标准 ESM 模块</strong
            >
            与 <strong>在线编写代码（Inline）</strong> 三种动态物料格式。内置
            Single-flight 并发去重、SRI 校验、超时清理、失败重试与渲染错误隔离。
          </div>

          <div
            v-for="preset in ONLINE_MATERIAL_PRESETS"
            :key="preset.id"
            class="lc-mat-card"
          >
            <span class="size-36 flex-center shrink-0 rounded-8 primary-tinted">
              <Icon
                :name="preset.material.icon ?? 'i-lucide:package'"
                :size="18"
              />
            </span>
            <div class="min-w-0 flex-1">
              <div class="flex-y-center gap-6">
                <span class="text-13px text-main font-600">
                  {{ preset.material.name }}
                </span>
                <span class="text-11px text-muted font-mono">
                  {{ preset.material.type }}@{{ preset.material.version }}
                </span>
                <span
                  class="rounded-4 bg-primary/10 px-5 py-1 text-10px text-primary"
                >
                  {{ preset.badge }}
                </span>
              </div>
              <div class="mt-3 text-xs text-secondary">
                {{ preset.summary }}
              </div>
              <div class="mt-2 truncate text-11px text-muted font-mono">
                {{ preset.material.bundle.url }}
              </div>
            </div>
            <div class="flex shrink-0 items-center gap-6">
              <a-button
                v-if="isRegistered(preset.material.type)"
                type="primary"
                @click="addToCanvas(preset.material.type)"
              >
                添加到画布
              </a-button>
              <a-button
                v-else
                type="primary"
                :loading="loadingType === preset.material.type"
                @click="quickRegister(preset.material)"
              >
                一键注册并加载
              </a-button>
            </div>
          </div>

          <!-- 容错演练卡片：故意使用错误地址验证失败态与重试恢复 -->
          <div class="lc-mat-card">
            <span
              class="size-36 flex-center shrink-0 rounded-8 bg-error/10 text-error"
            >
              <Icon name="i-lucide:shield-alert" :size="18" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="flex-y-center gap-6">
                <span class="text-13px text-main font-600"
                  >异常地址容错测试</span
                >
                <span
                  class="rounded-4 bg-error/10 px-5 py-1 text-10px text-error"
                >
                  加载失败演示
                </span>
              </div>
              <div class="mt-3 text-xs text-secondary">
                注册一个指向不存在 URL
                的远程物料，可验证画布安全降级、清晰错误提示与不缓存失败态。
              </div>
            </div>
            <a-button @click="fillBrokenSample"> 填入失败用例 </a-button>
          </div>
        </div>

        <!-- Tab 2: 已注册物料列表 -->
        <div v-else-if="activeTab === 'list'" class="grid gap-8 p-14">
          <div
            v-for="item in filteredItems"
            :key="item.definition.type"
            class="lc-mat-card"
          >
            <span class="size-34 flex-center shrink-0 rounded-8 primary-tinted">
              <Icon :name="item.definition.icon ?? 'i-lucide:box'" :size="17" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="flex-y-center gap-6">
                <span class="text-xs text-main font-600">
                  {{ item.definition.title }}
                </span>
                <span class="text-11px text-muted font-mono">
                  {{ item.definition.type }}
                </span>
                <span
                  v-if="item.bundle"
                  class="rounded-4 bg-warning/12 px-5 text-10px text-warning"
                >
                  {{ formatLabel(item.bundle.format) }} · v{{
                    item.bundle.version
                  }}
                </span>
                <span
                  v-else
                  class="rounded-4 bg-secondary px-5 text-10px text-muted"
                >
                  内置
                </span>
              </div>
              <div class="mt-2 truncate text-11px text-muted">
                {{
                  item.state.value.error
                    ? `错误：${item.state.value.error}`
                    : item.bundle
                      ? item.bundle.url
                      : item.definition.description
                }}
              </div>
            </div>

            <div class="flex shrink-0 items-center gap-6">
              <span
                class="rounded-4 px-6 py-2 text-11px"
                :class="statusClass(item.state.value.status)"
              >
                {{ statusLabel(item.state.value.status) }}
                <template
                  v-if="
                    item.state.value.durationMs &&
                    item.state.value.status === 'ready'
                  "
                >
                  ({{ item.state.value.durationMs }}ms)
                </template>
              </span>

              <a-button
                v-if="item.bundle"
                :loading="loadingType === item.definition.type"
                @click="
                  reloadMaterial(
                    item.definition.type,
                    item.state.value.status === 'ready'
                  )
                "
              >
                {{
                  item.state.value.status === 'error'
                    ? '重试'
                    : item.state.value.status === 'ready'
                      ? '重载'
                      : '加载'
                }}
              </a-button>

              <a-button type="text" @click="addToCanvas(item.definition.type)">
                使用
              </a-button>

              <a-button
                v-if="item.bundle"
                danger
                type="text"
                @click="unregister(item.definition.type)"
              >
                下架
              </a-button>
            </div>
          </div>
        </div>

        <!-- Tab 3: 在线注册新物料表单 -->
        <div v-else class="grid gap-12 p-14">
          <div class="flex-between-center gap-8">
            <span class="text-xs text-secondary">
              支持通过外部 URL 或直接编写 Vue 组件源码在线注册并即时拖入画布
            </span>
            <div class="flex gap-6">
              <a-button @click="fillPreset('weather-card')">
                示例: Global
              </a-button>
              <a-button @click="fillPreset('kpi-ring')"> 示例: ESM </a-button>
              <a-button @click="fillPreset('announcement-banner')">
                示例: 在线代码
              </a-button>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-8">
            <label class="lc-field">
              <span>组件类型 Type *</span>
              <a-input
                v-model:value="form.type"
                placeholder="例如 WeatherCard"
              />
            </label>
            <label class="lc-field">
              <span>物料名称 *</span>
              <a-input v-model:value="form.name" placeholder="例如 天气卡片" />
            </label>
            <label class="lc-field">
              <span>所属分类</span>
              <a-input v-model:value="form.category" placeholder="远程物料" />
            </label>
            <label class="lc-field">
              <span>版本号（变更版本将自动失效旧缓存）</span>
              <a-input v-model:value="form.version" placeholder="1.0.0" />
            </label>
            <label class="lc-field">
              <span>图标（Lucide）</span>
              <a-input
                v-model:value="form.icon"
                placeholder="i-lucide:package"
              />
            </label>
            <label class="lc-field">
              <span>加载格式</span>
              <a-select
                v-model:value="form.format"
                :options="[
                  { label: 'Global（运行时桥 / UMD）', value: 'global' },
                  { label: 'ESM（ES Module URL）', value: 'esm' },
                  { label: 'Inline（在线编写组件源码）', value: 'inline' },
                ]"
              />
            </label>
          </div>

          <template v-if="form.format !== 'inline'">
            <label class="lc-field">
              <span>Bundle URL *</span>
              <a-input
                v-model:value="form.url"
                placeholder="/materials/weather-card/1.0.0/index.js"
              />
            </label>
            <div class="grid grid-cols-2 gap-8">
              <label v-if="form.format === 'global'" class="lc-field">
                <span>Window 全局变量名（UMD 可选）</span>
                <a-input
                  v-model:value="form.globalName"
                  placeholder="留空则使用 __WUHU_LOW_CODE__.register"
                />
              </label>
              <label class="lc-field">
                <span>SRI Integrity（可选）</span>
                <a-input
                  v-model:value="form.integrity"
                  placeholder="sha384-..."
                />
              </label>
              <label class="lc-field">
                <span>依赖 CSS 样式 URL（逗号分隔）</span>
                <a-input
                  v-model:value="form.styles"
                  placeholder="https://.../style.css"
                />
              </label>
            </div>
          </template>

          <label v-else class="lc-field">
            <span>组件 ESM 源码（可使用 window.__WUHU_LOW_CODE__.vue）*</span>
            <div class="h-240px overflow-hidden rounded-6 b-1-secondary">
              <CodeEditor v-model="form.code" language="text" />
            </div>
          </label>

          <div class="grid grid-cols-2 gap-8">
            <label class="lc-field">
              <span>属性面板定义（PropField[] JSON）</span>
              <a-textarea
                v-model:value="form.props"
                :rows="4"
                class="font-mono text-11px"
              />
            </label>
            <label class="lc-field">
              <span>事件定义（EventField[] JSON）</span>
              <a-textarea
                v-model:value="form.events"
                :rows="4"
                class="font-mono text-11px"
              />
            </label>
          </div>

          <div class="flex justify-end gap-8">
            <a-button
              type="primary"
              :loading="submitting"
              @click="registerFormMaterial"
            >
              注册并立即加载
            </a-button>
          </div>
        </div>
      </div>
    </div>
  </a-drawer>
</template>

<script setup lang="ts">
import { message } from 'antdv-next'
import { computed, reactive, shallowRef } from 'vue'
import { CodeEditor } from '@/components/code-editor'
import { Icon } from '@/components/icon'
import {
  INLINE_MATERIAL_TEMPLATE,
  ONLINE_MATERIAL_PRESETS,
} from '../core/materials'
import { saveMaterials } from '../core/persistence'
import { componentRegistry, registryVersion } from '../core/registry'
import type { MaterialStatus } from '../core/registry'
import { useDesignerContext } from '../hooks'
import type {
  BundleFormat,
  EventField,
  MaterialSchema,
  PropField,
} from '../core/schema/types'

type DrawerTab = 'presets' | 'list' | 'register'
type FilterScope = 'all' | 'remote' | 'builtin'

defineProps<{ open: boolean }>()
const emits = defineEmits<{ close: [] }>()

const designer = useDesignerContext()
const activeTab = shallowRef<DrawerTab>('presets')
const filterScope = shallowRef<FilterScope>('all')
const loadingType = shallowRef<string | null>(null)
const submitting = shallowRef(false)

const form = reactive({
  type: '',
  name: '',
  category: '远程物料',
  version: '1.0.0',
  icon: 'i-lucide:package',
  format: 'global' as BundleFormat,
  url: '',
  globalName: '',
  integrity: '',
  styles: '',
  code: INLINE_MATERIAL_TEMPLATE,
  props:
    '[\n  { "key": "title", "label": "标题", "type": "text", "defaultValue": "自定义物料" }\n]',
  events: '[]',
})

const registryItems = computed(() => {
  registryVersion.value
  return componentRegistry.list()
})

const filteredItems = computed(() => {
  if (filterScope.value === 'remote') {
    return registryItems.value.filter((item) => Boolean(item.bundle))
  }
  if (filterScope.value === 'builtin') {
    return registryItems.value.filter((item) => !item.bundle)
  }
  return registryItems.value
})

function isRegistered(type: string) {
  registryVersion.value
  return componentRegistry.has(type)
}

function formatLabel(format: BundleFormat) {
  if (format === 'esm') return 'ESM'
  if (format === 'inline') return '在线代码'
  return 'Global'
}

function statusLabel(status: MaterialStatus) {
  if (status === 'ready') return '已就绪'
  if (status === 'loading') return '加载中'
  if (status === 'error') return '加载失败'
  return '未加载'
}

function statusClass(status: MaterialStatus) {
  if (status === 'ready') return 'bg-success/10 text-success'
  if (status === 'loading') return 'bg-warning/10 text-warning'
  if (status === 'error') return 'bg-error/10 text-error'
  return 'bg-secondary text-muted'
}

function persistRemoteMaterials() {
  saveMaterials(componentRegistry.listRemoteMaterials())
  designer.markDirty()
}

async function quickRegister(material: MaterialSchema) {
  loadingType.value = material.type
  try {
    componentRegistry.registerMaterial(material)
    persistRemoteMaterials()
    await componentRegistry.resolveComponent(material.type)
    message.success(`物料「${material.name}」已注册并加载成功`)
  } catch (error) {
    message.error(
      `物料已注册但加载失败：${error instanceof Error ? error.message : '未知错误'}`
    )
  } finally {
    loadingType.value = null
  }
}

function fillPreset(presetId: string) {
  const found = ONLINE_MATERIAL_PRESETS.find((p) => p.id === presetId)
  if (!found) return
  const m = found.material
  form.type = m.type
  form.name = m.name
  form.category = m.category ?? '远程物料'
  form.version = m.version
  form.icon = m.icon ?? 'i-lucide:package'
  form.format = m.bundle.format
  form.url = m.bundle.url
  form.globalName = m.bundle.globalName ?? ''
  form.integrity = m.bundle.integrity ?? ''
  form.styles = (m.bundle.styles ?? []).join(', ')
  form.code = m.bundle.code ?? INLINE_MATERIAL_TEMPLATE
  form.props = JSON.stringify(m.definition.props, null, 2)
  form.events = JSON.stringify(m.definition.events, null, 2)
}

function fillBrokenSample() {
  form.type = 'BrokenWidget'
  form.name = '故障测试物料'
  form.category = '远程物料'
  form.version = '1.0.0'
  form.icon = 'i-lucide:bug'
  form.format = 'esm'
  form.url = '/materials/not-exist/404.mjs'
  form.props = '[{ "key": "title", "label": "标题", "type": "text" }]'
  form.events = '[]'
  activeTab.value = 'register'
}

function buildMaterialFromForm(): MaterialSchema | undefined {
  const type = form.type.trim()
  const name = form.name.trim()
  if (!type || !name) {
    message.warning('请填写组件类型与物料名称')
    return undefined
  }
  if (form.format !== 'inline' && !form.url.trim()) {
    message.warning('请填写 Bundle URL')
    return undefined
  }
  if (form.format === 'inline' && !form.code.trim()) {
    message.warning('请填写组件 ESM 源码')
    return undefined
  }

  let parsedProps: PropField[] = []
  let parsedEvents: EventField[] = []
  try {
    parsedProps = JSON.parse(form.props || '[]') as PropField[]
    parsedEvents = JSON.parse(form.events || '[]') as EventField[]
  } catch {
    message.error('属性或事件定义 JSON 格式有误')
    return undefined
  }

  const defaultProps: Record<string, unknown> = {}
  for (const field of parsedProps) {
    if (field.defaultValue !== undefined) {
      defaultProps[field.key] = field.defaultValue
    }
  }

  return {
    id: `material-${type}`,
    type,
    name,
    version: form.version.trim() || '1.0.0',
    description: `${name}（在线注册物料）`,
    icon: form.icon.trim() || 'i-lucide:package',
    category: form.category.trim() || '远程物料',
    definition: {
      type,
      title: name,
      description: `${name}（在线注册物料）`,
      category: form.category.trim() || '远程物料',
      icon: form.icon.trim() || 'i-lucide:package',
      kind: 'remote',
      version: form.version.trim() || '1.0.0',
      props: Array.isArray(parsedProps) ? parsedProps : [],
      events: Array.isArray(parsedEvents) ? parsedEvents : [],
      defaultProps,
      defaultStyle: { width: '100%' },
    },
    bundle: {
      url: form.format === 'inline' ? `inline://${type}` : form.url.trim(),
      format: form.format,
      version: form.version.trim() || '1.0.0',
      globalName: form.globalName.trim() || undefined,
      code: form.format === 'inline' ? form.code : undefined,
      integrity: form.integrity.trim() || undefined,
      styles: form.styles
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    },
  }
}

async function registerFormMaterial() {
  const material = buildMaterialFromForm()
  if (!material) return
  submitting.value = true
  try {
    componentRegistry.registerMaterial(material)
    persistRemoteMaterials()
    await componentRegistry.resolveComponent(material.type, {
      forceReload: true,
    })
    message.success(`物料「${material.name}」注册并加载成功`)
  } catch (error) {
    message.error(
      `物料已注册，但加载失败：${error instanceof Error ? error.message : '未知错误'}`
    )
  } finally {
    submitting.value = false
    activeTab.value = 'list'
  }
}

async function reloadMaterial(type: string, forceReload: boolean) {
  loadingType.value = type
  try {
    await componentRegistry.resolveComponent(type, { forceReload })
    message.success(`${type} 加载成功`)
  } catch (error) {
    message.error(
      `加载失败：${error instanceof Error ? error.message : '未知错误'}`
    )
  } finally {
    loadingType.value = null
  }
}

function addToCanvas(type: string) {
  designer.addNode(type)
  message.success(`已将 ${type} 添加到画布`)
  emits('close')
}

function unregister(type: string) {
  componentRegistry.unregister(type)
  persistRemoteMaterials()
  message.success(`已下架物料 ${type}`)
}
</script>

<style scoped lang="less">
.lc-mat-tab {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  padding: 5px 10px;
  font-size: 12px;
  font-weight: 500;
  color: rgb(var(--w-text-secondary));
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 6px;
  transition: all 140ms ease;

  &:hover {
    color: rgb(var(--w-color-primary));
  }

  &.is-active {
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-color-primary) / 8%);
  }

  &__count {
    font-size: 10px;
    color: rgb(var(--w-text-muted));
  }
}

.lc-mat-card {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 12px;
  background: rgb(var(--w-bg-container));
  border: 1px solid rgb(var(--w-border-secondary));
  border-radius: 8px;
}

.lc-field {
  display: grid;
  gap: 4px;

  & > span:first-child {
    font-size: 11px;
    color: rgb(var(--w-text-secondary));
  }
}
</style>
