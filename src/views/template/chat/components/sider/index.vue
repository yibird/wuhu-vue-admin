<template>
  <aside
    class="relative min-w-240 max-w-450 h-full shrink-0 b-r-1-muted bg-container max-lg:(min-w-260 min-w-260)"
    :class="{ 'is-resizing': resizing }"
  >
    <Transition name="fade-slide-right" mode="out-in">
      <ConversationList
        v-if="activeKey === 'conversation'"
        key="conversation"
        :conversations="conversations"
        :active-conversation-id="activeConversationId"
        :drafts-by-conversation="draftsByConversation"
        @select="handleConversationSelect"
        @create-group="emits('open-create-group')"
        @add-contact="emits('open-add-contact')"
        @open-global-search="emits('open-global-search')"
        @delete="(conversation) => emits('delete-conversation', conversation)"
        @mute="(conversation) => emits('mute-conversation', conversation)"
        @pin="(conversation) => emits('pin-conversation', conversation)"
        @mark-unread="(conversation) => emits('mark-unread', conversation)"
        @archive="(conversation) => emits('archive-conversation', conversation)"
      />
      <ContactList
        v-else-if="activeKey === 'contact'"
        key="contact"
        :contacts="contacts"
        @select="(contact) => emits('show-contact', contact)"
        @chat="handleContactChat"
        @create-group="emits('open-create-group')"
        @add-contact="emits('open-add-contact')"
        @open-global-search="emits('open-global-search')"
      />
      <ContactCenter
        v-else-if="activeKey === 'contactCenter'"
        key="contact-center"
        :contacts="contacts"
        :friend-groups="friendGroups"
        :groups="groups"
        :notifications="notifications"
        @select="handleConversationSelect"
        @chat="handleContactChat"
        @show-contact="(contact) => emits('show-contact', contact)"
        @create-group="emits('open-create-group')"
        @add-contact="emits('open-add-contact')"
        @open-global-search="emits('open-global-search')"
        @read-notifications="
          (category) => emits('read-notifications', category)
        "
        @resolve-notification="
          (notification, accepted) =>
            emits('resolve-notification', notification, accepted)
        "
      />
    </Transition>
    <button
      type="button"
      class="chat-sidebar-resize-handle max-lg:hidden"
      :class="{ 'is-active': resizing }"
      aria-label="调整侧边栏宽度"
      title="拖拽调整侧边栏宽度"
      @pointerdown="$emit('resize-start', $event)"
    />
  </aside>
</template>

<script lang="ts" setup>
import ConversationList from './conversation-list.vue'
import ContactList from './contact-list.vue'
import ContactCenter from './contact-center.vue'
import type {
  Contact,
  ContactNotification,
  ContactNotificationCategory,
  Conversation,
  FriendGroup,
  NavType,
} from '../types'

withDefaults(
  defineProps<{
    activeKey?: NavType
    conversations?: Conversation[]
    draftsByConversation?: Record<string, string>
    contacts?: Contact[]
    friendGroups?: FriendGroup[]
    groups?: Conversation[]
    notifications?: ContactNotification[]
    resizing?: boolean
  }>(),
  {
    activeKey: 'conversation',
    conversations: () => [],
    draftsByConversation: () => ({}),
    contacts: () => [],
    friendGroups: () => [],
    groups: () => [],
    notifications: () => [],
    resizing: false,
  }
)

const emits = defineEmits<{
  select: [conversation: Conversation]
  chat: [contact: Contact]
  'show-contact': [contact: Contact]
  'open-create-group': []
  'open-add-contact': []
  'open-global-search': []
  'delete-conversation': [conversation: Conversation]
  'mute-conversation': [conversation: Conversation]
  'pin-conversation': [conversation: Conversation]
  'mark-unread': [conversation: Conversation]
  'archive-conversation': [conversation: Conversation]
  'read-notifications': [category: ContactNotificationCategory]
  'resolve-notification': [notification: ContactNotification, accepted: boolean]
  'resize-start': [event: PointerEvent]
}>()

const activeConversationId = defineModel<string>('activeConversationId', {
  default: '',
})
function handleConversationSelect(conversation: Conversation) {
  activeConversationId.value = conversation.id
  emits('select', conversation)
}

function handleContactChat(contact: Contact) {
  emits('chat', contact)
}
</script>

<style scoped>
.chat-sidebar-resize-handle {
  position: absolute;
  top: 0;
  right: -4px;
  z-index: 5;
  width: 8px;
  height: 100%;
  padding: 0;
  cursor: col-resize;
  background: transparent;
  border: 0;
}

.chat-sidebar-resize-handle::before {
  position: absolute;
  top: 0;
  right: 3px;
  width: 2px;
  height: 100%;
  content: '';
  background: transparent;
  transition:
    background-color 200ms var(--w-motion-ease),
    box-shadow 200ms var(--w-motion-ease);
}

.chat-sidebar-resize-handle:hover::before,
.chat-sidebar-resize-handle.is-active::before,
.chat-sidebar.is-resizing .chat-sidebar-resize-handle::before {
  background: rgb(var(--w-color-primary));
  box-shadow: 0 0 0 3px rgb(var(--w-color-primary) / 12%);
}

:global(body.chat-sidebar-resizing),
:global(body.chat-sidebar-resizing *) {
  cursor: col-resize !important;
  user-select: none !important;
}
</style>
