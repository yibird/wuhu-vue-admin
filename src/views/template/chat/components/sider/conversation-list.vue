<template>
  <div class="h-full flex flex-col">
    <Search
      v-model="keyword"
      placeholder="搜索会话…"
      @create-group="emits('createGroup')"
      @add-contact="emits('addContact')"
      @open-global-search="emits('openGlobalSearch')"
    />
    <Tabs v-model:active-key="activeTab" :items="tabItems" />

    <div class="min-h-0 flex-1 overflow-hidden">
      <Scrollbar>
        <LayoutGroup>
          <Transition name="slide-left" mode="out-in">
            <a-listy
              v-if="filteredConversations.length"
              :key="activeTab"
              aria-label="会话列表"
              role="list"
              :items="filteredConversations"
              :row-hoverable="false"
              :styles="{ item: { padding: '0', borderBottom: 'none' } }"
              row-key="id"
            >
              <template #itemRender="conv">
                <div>
                  <a-dropdown
                    :trigger="['contextmenu']"
                    :menu="getActionMenu(conv)"
                  >
                    <button
                      type="button"
                      class="group relative block-button p-10 text-left transition-colors duration-150"
                      :class="
                        activeConversationId === conv.id
                          ? 'bg-transparent'
                          : 'hover:bg-hover'
                      "
                      :aria-current="
                        activeConversationId === conv.id ? 'true' : undefined
                      "
                      :aria-label="`打开会话${conv.title}`"
                      @click="handleSelect(conv)"
                      @contextmenu.stop
                    >
                      <Motion
                        v-if="activeConversationId === conv.id"
                        as="span"
                        layout-id="chat-conversation-active-bg"
                        class="pointer-events-none absolute inset-0 bg-primary/10"
                        :transition="activeIndicatorTransition"
                      />
                      <Motion
                        v-if="activeConversationId === conv.id"
                        as="span"
                        layout-id="chat-conversation-active-bar"
                        class="pointer-events-none absolute left-0 top-[calc(50%-15px)] h-30 w-3 rounded-r-full bg-primary"
                        :transition="activeIndicatorTransition"
                      />
                      <div class="relative z-1 flex items-start gap-10">
                        <div class="relative shrink-0">
                          <a-avatar
                            :src="conv.avatar"
                            :size="44"
                            round
                            class="transition-transform duration-200 ease-[var(--w-motion-ease-enter)] group-hover:scale-105"
                          />
                          <span
                            v-if="conv.userInfo?.status"
                            class="absolute bottom-0 right-0 size-10 rounded-full b-2-[var(--w-bg-container)]"
                            :class="{
                              'bg-success': conv.userInfo.status === 'online',
                              'bg-fill': conv.userInfo.status === 'offline',
                              'bg-error': conv.userInfo.status === 'busy',
                              'bg-warning': conv.userInfo.status === 'away',
                            }"
                          />
                        </div>

                        <div class="min-w-0 flex-1 pt-1">
                          <div class="min-w-0 flex items-center gap-6">
                            <span
                              v-if="conv.mentioned"
                              class="rounded-4 bg-error/10 px-5 py-1 text-10px text-error leading-14px"
                            >
                              @我
                            </span>
                            <span
                              class="block min-w-0 truncate text-sm"
                              :class="
                                activeConversationId === conv.id
                                  ? 'text-primary font-600'
                                  : 'text-main font-500'
                              "
                              :title="conv.title"
                            >
                              {{ conv.title }}
                            </span>
                          </div>
                          <div class="mt-5 flex-1">
                            <span
                              v-if="getConversationDraft(conv.id)"
                              class="block truncate text-sm text-secondary"
                              :title="`[草稿] ${getConversationDraft(conv.id)}`"
                            >
                              <span class="mr-4 text-error font-500"
                                >[草稿]</span
                              >
                              <span>{{ getConversationDraft(conv.id) }}</span>
                            </span>
                            <span
                              v-else
                              class="block truncate text-sm text-secondary"
                              :title="conv.lastMessage"
                            >
                              {{ conv.lastMessage }}
                            </span>
                          </div>
                        </div>

                        <div
                          class="shrink-0 flex flex-col items-end justify-between gap-6"
                        >
                          <span
                            class="whitespace-nowrap text-xs text-secondary leading-18px"
                          >
                            {{ conv.lastMessageTime }}
                          </span>
                          <div
                            class="min-h-20 flex items-center justify-end gap-5"
                          >
                            <Icon
                              v-if="conv.pinned"
                              name="i-lucide:pin"
                              :size="13"
                              class="text-primary"
                            />
                            <Icon
                              v-if="conv.muted"
                              name="i-lucide:bell-off"
                              :size="13"
                              class="text-secondary"
                            />
                            <Icon
                              v-if="conv.archived"
                              name="i-lucide:archive"
                              :size="13"
                              class="text-secondary"
                            />
                            <a-badge
                              v-if="conv.unreadCount > 0"
                              :count="conv.unreadCount"
                              :overflow-count="99"
                              :number-style="{
                                height: '18px',
                                minWidth: '18px',
                                padding: '0 5px',
                                fontSize: '11px',
                                lineHeight: '18px',
                              }"
                            />
                          </div>
                        </div>
                      </div>
                    </button>
                  </a-dropdown>
                </div>
              </template>
            </a-listy>

            <div
              v-else
              :key="`empty-${activeTab}`"
              class="py-60 flex items-center justify-center"
            >
              <div class="text-center text-regular">
                <Icon
                  name="i-lucide:inbox"
                  :size="40"
                  class="mb-10 opacity-50"
                />
                <div>暂无{{ emptyStateLabel }}</div>
              </div>
            </div>
          </Transition>
        </LayoutGroup>
      </Scrollbar>
    </div>
  </div>
</template>

<script setup lang="ts">
import { LayoutGroup, Motion } from 'motion-v'
import { Icon } from '@/components'
import { Scrollbar } from '@wuhu-vue-ui/scrollbar'
import Search from './search.vue'
import Tabs from './tabs.vue'
import type { MenuProps } from 'antdv-next'
import type { Conversation, ConversationListEmits } from '../types'

interface Props {
  conversations?: Conversation[]
  activeConversationId?: string
  draftsByConversation?: Record<string, string>
  loading?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  conversations: () => [],
  activeConversationId: '',
  draftsByConversation: () => ({}),
  loading: false,
})

function getConversationDraft(conversationId: string) {
  if (conversationId === props.activeConversationId) return ''
  return props.draftsByConversation[conversationId]?.trim() ?? ''
}

const emits = defineEmits<ConversationListEmits>()

const tabItems = [
  { key: 'all', label: '全部' },
  { key: 'pinned', label: '置顶' },
  { key: 'unread', label: '未读' },
  { key: 'mentioned', label: '@我' },
  { key: 'muted', label: '静音' },
  { key: 'archived', label: '归档' },
]
const activeTab = shallowRef('all')
const keyword = shallowRef('')

/** 选中态共享布局动画：背景块与左侧指示条在会话间平滑移动 */
const activeIndicatorTransition = {
  type: 'spring' as const,
  stiffness: 360,
  damping: 32,
}

const filteredConversations = computed(() => {
  let list = props.conversations

  if (activeTab.value !== 'archived') {
    list = list.filter((c) => !c.archived)
  }

  switch (activeTab.value) {
    case 'pinned':
      list = list.filter((c) => c.pinned)
      break
    case 'unread':
      list = list.filter((c) => c.unreadCount > 0)
      break
    case 'mentioned':
      list = list.filter((c) => c.mentioned)
      break
    case 'muted':
      list = list.filter((c) => c.muted)
      break
    case 'archived':
      list = list.filter((c) => c.archived)
      break
  }

  const normalizedKeyword = keyword.value.trim().toLowerCase()
  if (normalizedKeyword) {
    list = list.filter(
      (item) =>
        item.title.toLowerCase().includes(normalizedKeyword) ||
        item.lastMessage?.toLowerCase().includes(normalizedKeyword)
    )
  }

  return list.toSorted((a, b) => Number(b.pinned) - Number(a.pinned))
})

const emptyStateLabel = computed(() => {
  const labels: Record<string, string> = {
    all: '会话',
    pinned: '置顶',
    unread: '未读',
    mentioned: '@我',
    muted: '静音',
    archived: '归档',
  }
  return labels[activeTab.value] ?? '会话'
})

function handleSelect(conv: Conversation) {
  emits('select', conv)
}

function renderMenuIcon(name: string) {
  return () => h(Icon, { name, size: 15 })
}

function getActionMenu(conversation: Conversation) {
  const items: MenuProps['items'] = [
    {
      key: 'pin',
      label: conversation.pinned ? '取消置顶' : '置顶会话',
      icon: renderMenuIcon(
        conversation.pinned ? 'i-lucide:pin-off' : 'i-lucide:pin'
      ),
    },
    {
      key: 'mute',
      label: conversation.muted ? '取消免打扰' : '消息免打扰',
      icon: renderMenuIcon(
        conversation.muted ? 'i-lucide:bell' : 'i-lucide:bell-off'
      ),
    },
    {
      key: 'markUnread',
      label: '标为未读',
      icon: renderMenuIcon('i-lucide:badge'),
    },
    {
      key: 'archive',
      label: conversation.archived ? '移出归档' : '归档会话',
      icon: renderMenuIcon(
        conversation.archived ? 'i-lucide:archive-restore' : 'i-lucide:archive'
      ),
    },
    {
      type: 'divider',
    },
    {
      key: 'delete',
      label: '删除会话',
      danger: true,
      icon: renderMenuIcon('i-lucide:trash-2'),
    },
  ]

  return {
    items,
    onClick: ({ key }: { key: string }) => handleAction(conversation, key),
  }
}

function handleAction(conversation: Conversation, key: string) {
  switch (key) {
    case 'pin':
      emits('pin', conversation)
      break
    case 'mute':
      emits('mute', conversation)
      break
    case 'markUnread':
      emits('markUnread', conversation)
      break
    case 'archive':
      emits('archive', conversation)
      break
    case 'delete':
      emits('delete', conversation)
      break
  }
}
</script>
