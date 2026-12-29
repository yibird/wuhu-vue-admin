<template>
  <div
    class="min-h-0 flex-1 w-full h-full overflow-x-hidden overflow-y-auto"
    :class="{ 'max-xl:hidden': collapsed }"
  >
    <Transition name="fade" mode="out-in">
      <div
        v-if="!collapsed && items.length === 0"
        key="empty"
        class="min-h-220 flex flex-col items-center justify-center gap-8 px-20 py-28 text-center text-secondary"
      >
        <span
          class="size-42 flex items-center justify-center rounded-8 bg-container text-muted shadow-xs"
        >
          <Icon name="i-lucide:messages-square" :size="20" />
        </span>
        <strong class="mt-2 text-13px text-main font-600">{{
          emptyText
        }}</strong>
        <span class="text-12px text-muted">{{ emptyHint }}</span>
      </div>

      <div
        v-else-if="collapsed && items.length > 0"
        key="collapsed-list"
        class="flex flex-col items-center gap-6 px-8 pb-12 pt-4"
      >
        <button
          v-for="item in items"
          :key="item.id"
          type="button"
          class="relative size-36 flex items-center justify-center rounded-6 border-0 cursor-pointer transition-colors duration-150"
          :class="
            item.id === activeId
              ? 'bg-selected text-primary'
              : 'bg-transparent text-secondary hover:(bg-hover text-main)'
          "
          :title="item.title"
          :aria-current="item.id === activeId ? 'true' : undefined"
          @click="emits('change', item.id)"
        >
          <Icon
            :name="item.pinned ? 'i-lucide:pin' : 'i-lucide:message-square'"
            :size="16"
          />
          <span
            v-if="item.status === 'running'"
            class="absolute right-5 top-5 size-6 rounded-full bg-primary animate-pulse"
          />
        </button>
      </div>

      <div
        v-else-if="items.length > 0"
        key="expanded-list"
        class="box-border w-full flex flex-col gap-12 px-10 pb-14 pt-4 max-xl:px-12"
      >
        <section
          v-for="group in groupedItems"
          :key="group.key"
          class="min-w-0 w-full flex flex-col"
        >
          <button
            v-if="group.label"
            type="button"
            class="box-border w-full flex items-center justify-between gap-6 rounded-6 border-0 bg-transparent px-8 py-5 text-left text-13px text-secondary font-600 cursor-pointer transition-colors hover:(bg-hover/60 text-main)"
            :aria-expanded="!isGroupCollapsed(group.key)"
            @click="toggleGroup(group.key)"
          >
            <span class="inline-flex items-center gap-6">
              <Icon
                v-if="group.icon"
                :name="group.icon"
                :size="14"
                class="text-muted"
              />
              <span>{{ group.label }}</span>
              <span class="text-12px text-muted font-500 tabular-nums">
                {{ group.items.length }}
              </span>
            </span>
            <Icon
              name="i-lucide:chevron-down"
              :size="15"
              class="conversation-group-chevron text-muted"
              :class="{ 'is-collapsed': isGroupCollapsed(group.key) }"
            />
          </button>

          <div
            class="conversation-group-collapse"
            :class="{
              'is-expanded': !group.label || !isGroupCollapsed(group.key),
            }"
            :aria-hidden="Boolean(group.label) && isGroupCollapsed(group.key)"
            :inert="Boolean(group.label) && isGroupCollapsed(group.key)"
          >
            <div
              class="-mx-2 -mb-2 min-h-0 overflow-hidden px-2 pb-2"
              :class="{ 'pt-3': group.label }"
            >
              <MotionGroup
                animation="fade"
                :duration="200"
                class="min-w-0 w-full flex flex-col gap-2 max-xl:(grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-6)"
              >
                <div
                  v-for="item in group.items"
                  :key="item.id"
                  class="conversation-list-item min-w-0 w-full"
                >
                  <article
                    class="group box-border w-full min-w-0 flex items-center gap-4 overflow-hidden rounded-6 transition-colors duration-150"
                    :class="[
                      editingId === item.id
                        ? 'h-38 bg-container px-6 ring-1 ring-primary/35'
                        : 'pr-6',
                      editingId === item.id
                        ? ''
                        : item.id === activeId
                          ? 'bg-selected text-primary'
                          : 'bg-transparent text-regular hover:bg-hover',
                    ]"
                  >
                    <template v-if="editingId === item.id">
                      <a-input
                        :ref="bindRenameInput"
                        v-model:value="editingTitle"
                        size="small"
                        class="min-w-0 flex-1"
                        placeholder="请输入会话名称"
                        aria-label="重命名会话"
                        @press-enter="saveRename"
                        @keydown.esc.prevent="cancelRename"
                        @blur="handleRenameBlur"
                      />
                      <div class="shrink-0 flex items-center gap-2">
                        <button
                          type="button"
                          class="size-22 inline-flex items-center justify-center rounded-5 border-0 bg-primary text-white cursor-pointer transition-opacity hover:opacity-90 disabled:(cursor-not-allowed opacity-40)"
                          :disabled="!editingTitle.trim()"
                          title="保存"
                          aria-label="保存名称"
                          @mousedown.prevent
                          @click="saveRename"
                        >
                          <Icon name="i-lucide:check" :size="12" />
                        </button>
                        <button
                          type="button"
                          class="size-22 inline-flex items-center justify-center rounded-5 border-0 bg-muted text-secondary cursor-pointer transition-colors hover:(bg-hover text-main)"
                          title="取消"
                          aria-label="取消重命名"
                          @mousedown.prevent
                          @click="cancelRename"
                        >
                          <Icon name="i-lucide:x" :size="12" />
                        </button>
                      </div>
                    </template>

                    <template v-else>
                      <button
                        type="button"
                        class="box-border h-38 min-w-0 flex-1 flex items-center gap-6 overflow-hidden border-0 bg-transparent pl-10 pr-4 text-left outline-none cursor-pointer"
                        :title="item.title"
                        :aria-current="
                          item.id === activeId ? 'true' : undefined
                        "
                        @click="emits('change', item.id)"
                        @dblclick.stop="startRename(item)"
                      >
                        <span
                          v-if="item.status === 'running'"
                          class="size-6 shrink-0 rounded-full bg-primary animate-pulse"
                          title="运行中"
                        />
                        <span
                          v-else-if="item.status === 'paused'"
                          class="size-6 shrink-0 rounded-full bg-warning"
                          title="已暂停"
                        />

                        <span
                          class="min-w-0 flex-1 truncate text-13px leading-20"
                          :class="
                            item.id === activeId
                              ? 'text-primary font-600'
                              : 'text-main font-400'
                          "
                        >
                          {{ item.title }}
                        </span>
                      </button>

                      <div class="shrink-0 flex items-center gap-2">
                        <button
                          type="button"
                          class="size-24 inline-flex items-center justify-center rounded-5 border-0 bg-transparent p-0 cursor-pointer transition-[opacity,background-color,color] duration-150"
                          :class="[
                            item.pinned
                              ? 'opacity-100 text-primary hover:bg-primary/12'
                              : item.id === activeId
                                ? 'opacity-0 text-primary/75 group-focus-within:opacity-100 group-hover:opacity-100 hover:(bg-primary/12 text-primary)'
                                : 'opacity-0 text-muted group-focus-within:opacity-100 group-hover:opacity-100 hover:(bg-container text-main)',
                          ]"
                          :title="item.pinned ? '取消置顶' : '置顶会话'"
                          :aria-label="
                            item.pinned
                              ? `取消置顶${item.title}`
                              : `置顶${item.title}`
                          "
                          @click.stop="emits('pin', item.id)"
                        >
                          <Icon
                            :name="
                              item.pinned ? 'i-lucide:pin-off' : 'i-lucide:pin'
                            "
                            :size="13"
                          />
                        </button>

                        <a-dropdown
                          :trigger="['click']"
                          :menu="getActionMenu(item)"
                        >
                          <button
                            type="button"
                            class="size-24 inline-flex items-center justify-center rounded-5 border-0 bg-transparent p-0 cursor-pointer transition-[opacity,background-color,color] duration-150"
                            :class="
                              item.id === activeId
                                ? 'text-primary/80 opacity-85 hover:(bg-primary/12 text-primary opacity-100)'
                                : 'text-secondary opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 hover:(bg-container text-main)'
                            "
                            :aria-label="`更多${item.title}操作`"
                            title="更多操作"
                            @click.stop
                          >
                            <Icon name="i-lucide:ellipsis" :size="14" />
                          </button>
                        </a-dropdown>
                      </div>
                    </template>
                  </article>
                </div>
              </MotionGroup>
            </div>
          </div>
        </section>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { MotionGroup } from '@wuhu-vue-ui/motion-group'
import type { MenuProps } from 'antdv-next'
import { renderIcon } from '@/utils'
import { isObject } from '@/utils/is'
import type { ChatItem, ListEmits, ListProps } from '../types'

const props = withDefaults(defineProps<ListProps>(), {
  items: () => [],
  activeId: '',
  collapsed: false,
  emptyText: '暂无会话记录',
  emptyHint: '点击上方按钮开始新会话',
})

const emits = defineEmits<ListEmits>()

type ChatActionKey = 'archive' | 'delete' | 'pin' | 'rename'

interface ChatGroup {
  key: string
  label?: string
  icon?: string
  items: ChatItem[]
}

const collapsedGroups = shallowRef<Record<string, boolean>>({})
const editingId = shallowRef('')
const editingTitle = shallowRef('')
let renameInputRef: { focus?: () => void; select?: () => void } | null = null
let focusFrame = 0

function bindRenameInput(el: unknown) {
  renameInputRef = isObject(el)
    ? (el as { focus?: () => void; select?: () => void })
    : null
}

function startRename(item: ChatItem) {
  editingId.value = item.id
  editingTitle.value = item.title
  nextTick(() => {
    window.cancelAnimationFrame(focusFrame)
    focusFrame = window.requestAnimationFrame(() => {
      renameInputRef?.focus?.()
      renameInputRef?.select?.()
    })
  })
}

function cancelRename() {
  editingId.value = ''
  editingTitle.value = ''
}

function saveRename() {
  const id = editingId.value
  const nextTitle = editingTitle.value.trim()
  cancelRename()
  if (id && nextTitle) {
    emits('rename', id, nextTitle)
  }
}

function handleRenameBlur() {
  if (!editingId.value) return
  saveRename()
}

watch(
  () => [props.collapsed, props.items],
  () => {
    if (
      props.collapsed ||
      (editingId.value &&
        !props.items.some((item) => item.id === editingId.value))
    ) {
      cancelRename()
    }
  }
)

onBeforeUnmount(() => {
  window.cancelAnimationFrame(focusFrame)
})

const groupedItems = computed<ChatGroup[]>(() => {
  const pinned = props.items.filter((item) => item.pinned && !item.archived)
  const regular = props.items.filter((item) => !item.pinned || item.archived)

  if (pinned.length > 0 && regular.length > 0) {
    return [
      { key: 'pinned', label: '置顶', icon: 'i-lucide:pin', items: pinned },
      {
        key: 'recent',
        label: '近期对话',
        icon: 'i-lucide:clock-3',
        items: regular,
      },
    ]
  }

  return [{ key: 'default', items: props.items }]
})

function isGroupCollapsed(key: string) {
  return Boolean(collapsedGroups.value[key])
}

function toggleGroup(key: string) {
  collapsedGroups.value = {
    ...collapsedGroups.value,
    [key]: !collapsedGroups.value[key],
  }
}

function getActionMenu(item: ChatItem) {
  const items: MenuProps['items'] = [
    {
      key: 'pin',
      label: item.pinned ? '取消置顶' : '置顶会话',
      icon: renderIcon(item.pinned ? 'i-lucide:pin-off' : 'i-lucide:pin'),
    },
    {
      key: 'rename',
      label: '重命名',
      icon: renderIcon('i-lucide:pencil'),
    },
    {
      key: 'archive',
      label: item.archived ? '恢复会话' : '归档会话',
      icon: renderIcon(
        item.archived ? 'i-lucide:archive-restore' : 'i-lucide:archive'
      ),
    },
    { type: 'divider' },
    {
      key: 'delete',
      label: '删除',
      danger: true,
      icon: renderIcon('i-lucide:trash-2'),
    },
  ]

  return {
    items,
    onClick: ({ key }: { key: string | number }) => {
      const action = String(key)
      if (action === 'rename') {
        startRename(item)
        return
      }
      if (action === 'archive' || action === 'delete' || action === 'pin') {
        handleAction(action, item.id)
      }
    },
  }
}

function handleAction(action: Exclude<ChatActionKey, 'rename'>, id: string) {
  ;(emits as (e: Exclude<ChatActionKey, 'rename'>, id: string) => void)(
    action,
    id
  )
}
</script>

<style scoped>
.conversation-group-chevron {
  rotate: 0deg;
  transition: rotate 0.22s cubic-bezier(0.25, 0.8, 0.25, 1);
}

.conversation-group-chevron.is-collapsed {
  rotate: -90deg;
}

.conversation-group-collapse {
  display: grid;
  visibility: hidden;
  grid-template-rows: 0fr;
  opacity: 0;
  transition:
    grid-template-rows 0.22s cubic-bezier(0.25, 0.8, 0.25, 1),
    opacity 0.18s ease,
    visibility 0.22s;
}

.conversation-group-collapse.is-expanded {
  visibility: visible;
  grid-template-rows: 1fr;
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  .conversation-group-chevron,
  .conversation-group-collapse {
    transition: none;
  }
}
</style>
