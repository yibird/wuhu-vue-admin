<template>
  <aside
    class="min-h-0 flex flex-col overflow-hidden b-r-1-regular bg-container"
  >
    <div class="flex-none b-b-1-secondary p-10">
      <a-segmented v-model:value="activeTab" block :options="sidebarTabs" />
      <a-input-search
        v-if="activeTab === 'palette'"
        v-model:value="keyword"
        allow-clear
        class="mt-8"
        placeholder="搜索组件（支持中英文）"
      />
      <div
        v-else-if="activeTab === 'fields' && fields.length > 0"
        class="mt-8 flex items-center gap-6"
      >
        <a-input-search
          v-model:value="outlineKeyword"
          allow-clear
          class="min-w-0 flex-1"
          placeholder="搜索表单项"
        />
        <a-button
          v-if="hasNestedOutline"
          type="text"
          :title="allOutlineCollapsed ? '展开全部' : '折叠全部'"
          @click="toggleAllOutline"
        >
          <template #icon>
            <Icon
              :name="
                allOutlineCollapsed
                  ? 'i-lucide:chevrons-down-up'
                  : 'i-lucide:chevrons-up-down'
              "
              :size="15"
            />
          </template>
        </a-button>
      </div>
      <a-input-search
        v-else-if="activeTab === 'kits'"
        v-model:value="kitKeyword"
        allow-clear
        class="mt-8"
        placeholder="搜索业务套件（支持中英文）"
      />
    </div>

    <!-- 组件库 -->
    <div
      v-if="activeTab === 'palette'"
      class="min-h-0 flex-1 overflow-y-auto p-10"
    >
      <section v-for="group in filteredGroups" :key="group.key" class="mb-10">
        <button
          type="button"
          class="group w-full flex cursor-pointer items-center gap-7 rounded-6 border-0 bg-transparent px-8 py-8 text-left transition-colors hover:bg-hover"
          :aria-expanded="isGroupExpanded(group.key)"
          @click="toggleGroup(group.key)"
        >
          <Icon
            :name="group.icon"
            :size="16"
            class="shrink-0 text-muted transition-colors group-hover:text-main"
          />
          <span
            class="text-13px text-secondary font-600 tracking-wide transition-colors group-hover:text-main"
          >
            {{ group.label }}
          </span>
          <Icon
            name="i-lucide:chevron-down"
            :size="16"
            class="ml-auto shrink-0 text-muted transition-[color,transform] duration-200 group-hover:text-main"
            :class="{ '-rotate-90': !isGroupExpanded(group.key) }"
          />
        </button>

        <div
          class="palette-group-collapse"
          :class="{ 'is-expanded': isGroupExpanded(group.key) }"
          :aria-hidden="!isGroupExpanded(group.key)"
        >
          <div class="overflow-hidden">
            <div
              class="grid grid-cols-[repeat(auto-fill,minmax(72px,1fr))] gap-8 pb-2 pt-6"
            >
              <PaletteTile
                v-for="item in group.items"
                :key="item.id"
                :item="item"
                :focusable="isGroupExpanded(group.key)"
                @add="emits('add', $event)"
              />
            </div>
          </div>
        </div>
      </section>

      <a-empty
        v-if="filteredGroups.length === 0"
        description="没有匹配的组件"
        class="my-28"
      />
    </div>

    <!-- 表单项结构树 -->
    <div
      v-else-if="activeTab === 'fields'"
      class="min-h-0 flex-1 overflow-y-auto p-10"
    >
      <a-empty
        v-if="outlineItems.length === 0"
        description="画布暂无表单项"
        class="my-28"
      />
      <div v-else class="flex flex-col gap-3">
        <div
          v-for="entry in outlineItems"
          :key="entry.node.id"
          class="group relative h-34 flex flex-none cursor-pointer items-center gap-6 rounded-6 pr-8 text-13px transition-colors"
          :class="
            selectedId === entry.node.id
              ? 'bg-primary/10 text-primary font-600'
              : 'text-regular hover:bg-hover'
          "
          :style="{ paddingLeft: `${8 + entry.depth * 16}px` }"
          @click="emits('select', entry.node.id)"
        >
          <button
            v-if="entry.hasChildren"
            type="button"
            class="size-18 flex shrink-0 cursor-pointer items-center justify-center rounded-4 border-0 bg-transparent p-0 text-muted hover:(bg-hover text-main)"
            :title="entry.isCollapsed ? '展开子节点' : '折叠子节点'"
            @click.stop="toggleOutlineNode(entry.node.id)"
          >
            <Icon
              name="i-lucide:chevron-down"
              :size="12"
              class="transition-transform duration-150"
              :class="{ '-rotate-90': entry.isCollapsed }"
            />
          </button>
          <span v-else-if="hasNestedOutline" class="w-18 shrink-0" />

          <Icon
            :name="getWidgetIcon(entry.node.type)"
            :size="16"
            class="shrink-0"
            :class="
              selectedId === entry.node.id ? 'text-primary' : 'text-secondary'
            "
          />

          <div class="min-w-0 flex flex-1 items-center gap-3 group-hover:pr-78">
            <span class="truncate leading-18px">
              {{ entry.node.label || '未命名组件' }}
            </span>
            <span
              v-if="entry.node.validation?.required"
              class="shrink-0 text-12px text-error font-700"
              title="必填"
            >
              *
            </span>
          </div>

          <span
            v-if="entry.node.layout.span < 24"
            class="shrink-0 rounded-4 bg-fill px-4 py-1 text-10px text-muted tabular-nums group-hover:invisible"
          >
            {{ spanFractionMap[entry.node.layout.span] }}
          </span>
          <Icon
            v-if="entry.node.state?.hidden"
            name="i-lucide:eye-off"
            :size="12"
            class="shrink-0 text-muted group-hover:invisible"
            title="默认隐藏"
          />
          <span
            v-if="errorNodeIds.has(entry.node.id)"
            class="size-6 shrink-0 rounded-full bg-error"
            title="存在校验错误"
          />

          <!-- 悬浮操作按钮绝对定位叠加在行尾，避免显隐时改变行高/布局导致抖动 -->
          <div
            class="pointer-events-none absolute right-6 top-1/2 flex items-center gap-1 opacity-0 -translate-y-1/2 group-hover:(pointer-events-auto opacity-100)"
            @click.stop
          >
            <button
              type="button"
              class="toolbar-icon-button-sm"
              title="上移"
              :disabled="entry.index === 0"
              @click="emits('move', entry.node.id, -1)"
            >
              <Icon name="i-lucide:arrow-up" :size="12" />
            </button>
            <button
              type="button"
              class="toolbar-icon-button-sm"
              title="下移"
              :disabled="entry.index === entry.siblingCount - 1"
              @click="emits('move', entry.node.id, 1)"
            >
              <Icon name="i-lucide:arrow-down" :size="12" />
            </button>
            <button
              type="button"
              class="toolbar-icon-button-sm hover:text-error!"
              title="删除"
              @click="emits('remove', entry.node.id)"
            >
              <Icon name="i-lucide:trash-2" :size="12" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 可追加的业务套件 -->
    <div v-else class="min-h-0 flex-1 overflow-y-auto p-10">
      <div class="mb-10 rounded-7 primary-tinted p-10 text-12px leading-18px">
        点击任意业务套件可一键追加到当前表单（不覆盖已有字段），并自动适配公式与联动规则。
      </div>
      <a-empty
        v-if="filteredKits.length === 0"
        description="没有匹配的业务套件"
        class="my-28"
      />
      <div v-else class="flex flex-col gap-8">
        <article
          v-for="kit in filteredKits"
          :key="kit.id"
          class="group rounded-8 b-1-secondary bg-secondary/40 p-10 transition-colors hover:(border-primary/45 bg-primary/4)"
        >
          <div class="flex items-start gap-8">
            <span
              class="size-32 flex shrink-0 items-center justify-center rounded-7 bg-primary/10 text-primary"
            >
              <Icon :name="kit.icon" :size="16" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-6">
                <strong class="truncate text-14px text-main font-600">
                  {{ kit.title }}
                </strong>
                <span
                  class="shrink-0 rounded-4 bg-fill px-6 py-1 text-11px text-secondary"
                >
                  {{ kit.category }}
                </span>
              </div>
              <p class="m-0 mt-4 text-12px text-secondary leading-18px">
                {{ kit.description }}
              </p>
              <div class="mt-6 flex flex-wrap gap-4">
                <span
                  v-for="fieldLabel in kit.fieldSummary"
                  :key="fieldLabel"
                  class="rounded-4 b-1-muted bg-container px-6 py-1 text-11px text-secondary"
                >
                  {{ fieldLabel }}
                </span>
              </div>
            </div>
          </div>

          <div class="mt-8 flex items-center justify-end">
            <a-button
              type="primary"
              ghost
              size="small"
              @click="emits('append-kit', kit)"
            >
              <template #icon>
                <Icon name="i-lucide:plus" :size="13" />
              </template>
              添加到表单
            </a-button>
          </div>
        </article>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { Icon } from '@/components/icon'
import type {
  ApprovalFormFieldType,
  FormGridSpan,
  FormNodeSchema,
} from '@/components/approval-designer'
import { getWidgetDefinition, PALETTE_GROUPS } from '../registry'
import type { PaletteItem } from '../registry'
import { FORM_BUSINESS_KITS } from '../kits'
import type { FormBusinessKit } from '../kits'
import PaletteTile from './palette-tile.vue'

const props = defineProps<{
  /**
   * @desc 当前表单节点树（用于表单项展示）
   */
  fields: readonly FormNodeSchema[]
  /**
   * @desc 当前选中节点 ID
   */
  selectedId: string | null
  /**
   * @desc 含校验错误的节点 ID 集合
   */
  errorNodeIds: ReadonlySet<string>
}>()

const emits = defineEmits<{
  add: [item: PaletteItem]
  select: [id: string]
  move: [id: string, offset: -1 | 1]
  remove: [id: string]
  'append-kit': [kit: FormBusinessKit]
}>()

const activeTab = shallowRef<'palette' | 'fields' | 'kits'>('palette')
const keyword = shallowRef('')
const outlineKeyword = shallowRef('')
const kitKeyword = shallowRef('')
const collapsedGroups = shallowRef<Set<string>>(new Set())
const collapsedOutlineIds = shallowRef<Set<string>>(new Set())

const spanFractionMap: Record<FormGridSpan, string> = {
  6: '1/4',
  8: '1/3',
  12: '1/2',
  16: '2/3',
  18: '3/4',
  24: '24',
}

function isGroupExpanded(key: string) {
  if (keyword.value.trim()) return true
  return !collapsedGroups.value.has(key)
}

function toggleGroup(key: string) {
  const next = new Set(collapsedGroups.value)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  collapsedGroups.value = next
}

function toggleOutlineNode(id: string) {
  const next = new Set(collapsedOutlineIds.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  collapsedOutlineIds.value = next
}

const sidebarTabs = [
  { label: '组件', value: 'palette' },
  { label: '表单项', value: 'fields' },
  { label: '套件', value: 'kits' },
]

const filteredKits = computed(() => {
  const query = kitKeyword.value.trim().toLowerCase()
  if (!query) return FORM_BUSINESS_KITS
  return FORM_BUSINESS_KITS.filter(
    (kit) =>
      kit.title.toLowerCase().includes(query) ||
      kit.description.toLowerCase().includes(query) ||
      kit.category.toLowerCase().includes(query) ||
      kit.keywords.toLowerCase().includes(query)
  )
})

const filteredGroups = computed(() => {
  const query = keyword.value.trim().toLowerCase()
  if (!query) return PALETTE_GROUPS
  return PALETTE_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) =>
        item.label.toLowerCase().includes(query) ||
        item.keywords.toLowerCase().includes(query)
    ),
  })).filter((group) => group.items.length > 0)
})

interface OutlineEntry {
  node: FormNodeSchema
  depth: number
  index: number
  siblingCount: number
  hasChildren: boolean
  isCollapsed: boolean
}

const outlineItems = computed<OutlineEntry[]>(() => {
  const query = outlineKeyword.value.trim().toLowerCase()
  const result: OutlineEntry[] = []

  const matchesNode = (node: FormNodeSchema): boolean => {
    if (!query) return true
    if (node.label.toLowerCase().includes(query)) return true
    if (node.name?.toLowerCase().includes(query)) return true
    if (getWidgetDefinition(node.type).label.toLowerCase().includes(query)) {
      return true
    }
    return Boolean(node.children?.some(matchesNode))
  }

  const walk = (nodes: readonly FormNodeSchema[], depth: number) => {
    nodes.forEach((node, index) => {
      if (!matchesNode(node)) return
      const hasChildren = Boolean(node.children?.length)
      const isCollapsed = !query && collapsedOutlineIds.value.has(node.id)
      result.push({
        node,
        depth,
        index,
        siblingCount: nodes.length,
        hasChildren,
        isCollapsed,
      })
      if (hasChildren && !isCollapsed && node.children) {
        walk(node.children, depth + 1)
      }
    })
  }
  walk(props.fields, 0)
  return result
})

function getWidgetIcon(type: ApprovalFormFieldType) {
  return getWidgetDefinition(type).icon
}

const collapsibleOutlineIds = computed(() =>
  props.fields
    .filter((node) => Boolean(node.children?.length))
    .map((node) => node.id)
)

// 仅当大纲中存在可折叠容器时，叶子节点才预留折叠按钮占位以保持对齐
const hasNestedOutline = computed(() => collapsibleOutlineIds.value.length > 0)

const allOutlineCollapsed = computed(
  () =>
    collapsibleOutlineIds.value.length > 0 &&
    collapsibleOutlineIds.value.every((id) => collapsedOutlineIds.value.has(id))
)

function toggleAllOutline() {
  collapsedOutlineIds.value = allOutlineCollapsed.value
    ? new Set()
    : new Set(collapsibleOutlineIds.value)
}
</script>

<style scoped>
.palette-group-collapse {
  display: grid;
  grid-template-rows: 0fr;
  pointer-events: none;
  opacity: 0;
  transition:
    grid-template-rows 0.22s cubic-bezier(0.25, 0.8, 0.25, 1),
    opacity 0.18s ease;
}

.palette-group-collapse.is-expanded {
  grid-template-rows: 1fr;
  pointer-events: auto;
  opacity: 1;
}
</style>
