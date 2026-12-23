<template>
  <CommandMenu
    v-model:open="open"
    :items="commandItems"
    :filter="filterMenuItem"
    :width="560"
    :max-height="360"
    :z-index="'var(--w-global-search-z-index)'"
    placeholder="请输入搜索内容"
    aria-label="全局搜索"
    data-testid="search-modal"
    @search="handleSearch"
    @select="handleSelect"
    @close="handleClose"
  >
    <template #item="{ item, active }">
      <div
        data-testid="search-modal-item"
        class="min-w-0 flex flex-1 items-center gap-10"
        :title="
          item.description ? `${item.label} · ${item.description}` : item.label
        "
      >
        <span
          class="size-32 flex shrink-0 items-center justify-center rounded-6 transition-colors duration-200"
          :class="active ? 'bg-primary text-white' : 'bg-muted text-secondary'"
        >
          <Icon
            :name="menuMap.get(String(item.key))?.icon || 'i-lucide:search'"
            :size="18"
          />
        </span>
        <span class="min-w-0 flex-1">
          <span class="block truncate text-sm font-500 leading-18px">
            <span
              v-for="(segment, segmentIndex) in highlight(
                item.label,
                searchQuery
              )"
              :key="`${segment.text}-${segmentIndex}`"
              :class="{
                'rounded-2 bg-primary px-2 font-600 text-white':
                  segment.matched,
              }"
            >
              {{ segment.text }}
            </span>
          </span>
          <span
            v-if="item.description"
            class="mt-3 block truncate text-xs text-muted leading-14px"
          >
            {{ item.description }}
          </span>
        </span>
      </div>
    </template>

    <template #empty>
      <div class="flex flex-col items-center justify-center py-24 text-center">
        <div
          class="size-44 flex items-center justify-center rounded-full bg-muted text-muted"
        >
          <Icon name="i-lucide:search-x" :size="20" />
        </div>
        <div class="mt-12 text-sm text-main font-500">没有找到匹配菜单</div>
        <div class="mt-5 text-xs text-muted">尝试缩短关键词或更换搜索内容</div>
      </div>
    </template>
  </CommandMenu>
</template>

<script lang="ts" setup>
import { CommandMenu, type CommandMenuItem } from '@wuhu-vue-ui/command-menu'
import { usePinyinSearch, useTabs } from '@/hooks'
import { isSearchableMenu } from '@/router/utils'
import { usePermissionStore } from '@/store'
import type { SearchModalEmits } from '../types'

const open = defineModel<boolean>('open', { default: false })
const emits = defineEmits<SearchModalEmits>()

const searchQuery = shallowRef('')
const { flatMenus } = usePermissionStore()
const { openTab } = useTabs()
const { preload, matchText, highlight } = usePinyinSearch({ preload: true })

const searchableMenus = computed(() => flatMenus.value.filter(isSearchableMenu))
const menuMap = computed(
  () => new Map(searchableMenus.value.map((menu) => [menu.id, menu]))
)

const commandItems = computed<CommandMenuItem[]>(() =>
  searchableMenus.value.map((menu) => ({
    key: menu.id,
    label: menu.title,
    description: menu.path,
    keywords: menu.path ? [menu.path] : undefined,
  }))
)

watch(
  open,
  (value) => {
    if (value) void preload()
    else searchQuery.value = ''
  },
  { immediate: true }
)

function filterMenuItem(item: CommandMenuItem, query: string) {
  return Boolean(
    matchText(item.label, query) ||
    (item.description && matchText(item.description, query))
  )
}

function handleSearch(value: string) {
  searchQuery.value = value
}

function handleSelect(item: CommandMenuItem) {
  const menu = menuMap.value.get(String(item.key))
  if (!menu) return
  openTab(menu.id)
}

function handleClose() {
  searchQuery.value = ''
  emits('close')
}
</script>
