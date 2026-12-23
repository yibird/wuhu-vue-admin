<template>
  <View class="chat-page bg-page p-10">
    <div class="h-full min-h-0 flex overflow-hidden bg-container">
      <Nav
        v-model:active-key="activeKey"
        :unread-count="totalUnreadCount"
        :contact-notification-count="contactNotificationCount"
        @open-settings="openSettingsModal"
      />
      <Sider
        :active-key="activeKey"
        :conversations="conversations"
        :drafts-by-conversation="draftsByConversation"
        :contacts="contacts"
        :friend-groups="friendGroups"
        :groups="groups"
        :notifications="contactNotifications"
        :resizing="isSidebarResizing"
        :style="sidebarStyle"
        v-model:active-conversation-id="activeConversationId"
        @select="handleConversationSelect"
        @chat="handleContactQuickChat"
        @show-contact="openUserDetail"
        @open-create-group="openCreateGroupModal"
        @open-add-contact="openAddContactModal"
        @delete-conversation="handleConversationDelete"
        @mute-conversation="toggleConversationMuted"
        @pin-conversation="toggleConversationPinned"
        @mark-unread="markConversationUnread"
        @archive-conversation="toggleConversationArchived"
        @read-notifications="markContactNotificationsRead"
        @resolve-notification="resolveContactNotification"
        @open-global-search="openGlobalSearch"
        @resize-start="startSidebarResize"
      />
      <MessageArea
        :conversation="activeConversation"
        :conversations="conversations"
        :favorite-message-ids="favoriteMessageIds"
        :messages="activeMessages"
        :typing="isCurrentConversationTyping"
        :unread-count="activeUnreadCount"
        :settings="chatSettings"
        :draft="activeDraft"
        :has-more-history="hasMoreHistory"
        :loading-history="loadingHistory"
        :locate-request="locateRequest"
        @send="handleMessageSend"
        @typing="handleTyping"
        @stop-typing="handleStopTyping"
        @retry-message="handleMessageRetry"
        @recall-message="handleMessageRecall"
        @delete-message="handleMessageDelete"
        @batch-delete-messages="handleMessagesBatchDelete"
        @batch-favorite-messages="handleMessagesBatchFavorite"
        @forward-messages="handleMessagesForward"
        @copy-message="handleMessageCopy"
        @toggle-favorite="toggleMessageFavorite"
        @reaction-message="handleMessageReaction"
        @preview-image="handleImagePreview"
        @download-message="handleMessageDownload"
        @show-user="openUserDetail"
        @call="handleCall"
        @toggle-pin="toggleConversationPinned"
        @toggle-mute="toggleConversationMuted"
        @clear-messages="handleMessagesClear"
        @open-group-panel="openGroupPanel"
        @load-more-history="loadHistoryMessages"
        @draft-change="updateActiveDraft"
        @unread-clear="markConversationRead(activeConversationId)"
      />
    </div>

    <CallFloatingWindow
      v-model:open="callOpen"
      :type="callType"
      :conversation="callConversation"
    />

    <UserDetailModal
      :open="userDetailOpen"
      :user="selectedUser"
      @close="closeUserDetail"
      @chat="startPrivateChat"
    />

    <SettingsModal
      v-model:open="settingsModalOpen"
      v-model:settings="chatSettings"
      @preview-sound="previewMessageSound"
    />

    <GroupDrawer
      v-model:open="groupDrawerOpen"
      v-model:active-tab="groupPanelTab"
      :conversation="activeConversation"
      @show-user="openUserDetail"
      @update-announcement="updateGroupAnnouncement"
    />

    <CreateGroupModal
      v-model:open="createGroupModalOpen"
      :contacts="contacts"
      @submit="createGroup"
    />

    <AddContactOrGroupModal
      v-model:open="addContactModalOpen"
      :contacts="contacts"
      :groups="groups"
      :candidates="directoryCandidates"
      @add-user="addDirectoryUser"
      @add-group="addDirectoryGroup"
    />

    <GlobalSearchModal
      v-model:open="globalSearchOpen"
      :contacts="contacts"
      :groups="groups"
      :conversations="conversations"
      :messages-by-conversation="messagesByConversation"
      @select-contact="handleGlobalContactSelect"
      @select-group="handleGlobalGroupSelect"
      @select-message="selectGlobalMessage"
    />

    <ImageGalleryModal
      v-model:open="imagePreviewOpen"
      :images="activeConversationImages"
      :initial-url="previewImageUrl"
    />
  </View>
</template>

<script setup lang="ts">
import {
  AddContactOrGroupModal,
  CallFloatingWindow,
  CreateGroupModal,
  GlobalSearchModal,
  GroupDrawer,
  MessageArea,
  Nav,
  SettingsModal,
  Sider,
  UserDetailModal,
} from './components'
import ImageGalleryModal from './components/message-area/components/image-gallery-modal.vue'
import { useChat, useChatPanels } from './hooks'

const {
  activeKey,
  activeConversationId,
  activeConversation,
  activeDraft,
  activeConversationImages,
  activeUnreadCount,
  draftsByConversation,
  hasMoreHistory,
  loadingHistory,
  locateRequest,
  isSidebarResizing,
  sidebarStyle,
  imagePreviewOpen,
  previewImageUrl,
  callOpen,
  callType,
  callConversation,
  chatSettings,
  conversations,
  contacts,
  friendGroups,
  groups,
  directoryCandidates,
  messagesByConversation,
  favoriteMessageIds,
  contactNotifications,
  activeMessages,
  totalUnreadCount,
  contactNotificationCount,
  isCurrentConversationTyping,
  startSidebarResize,
  handleConversationSelect,
  handleGlobalMessageSelect: selectGlobalMessage,
  handleContactChat,
  handleMessageSend,
  handleTyping,
  handleStopTyping,
  handleMessageRetry,
  handleMessageRecall,
  handleMessageDelete,
  handleMessagesBatchDelete,
  handleMessagesBatchFavorite,
  handleMessagesForward,
  handleMessageCopy,
  toggleMessageFavorite,
  handleMessageReaction,
  handleImagePreview,
  handleMessageDownload,
  handleCall,
  loadHistoryMessages,
  updateActiveDraft,
  toggleConversationPinned,
  toggleConversationMuted,
  markConversationRead,
  markConversationUnread,
  toggleConversationArchived,
  handleConversationDelete,
  handleMessagesClear,
  updateGroupAnnouncement,
  createGroup,
  addDirectoryUser,
  addDirectoryGroup,
  markContactNotificationsRead,
  resolveContactNotification,
  previewMessageSound,
} = useChat()

const {
  addContactModalOpen,
  createGroupModalOpen,
  globalSearchOpen,
  groupDrawerOpen,
  groupPanelTab,
  selectedUser,
  settingsModalOpen,
  userDetailOpen,
  closeUserDetail,
  handleContactQuickChat,
  handleGlobalContactSelect,
  handleGlobalGroupSelect,
  openAddContactModal,
  openCreateGroupModal,
  openGlobalSearch,
  openGroupPanel,
  openSettingsModal,
  openUserDetail,
  startPrivateChat,
} = useChatPanels({
  activeKey,
  activeConversation,
  contacts,
  conversations,
  selectConversation: handleConversationSelect,
  startContactChat: handleContactChat,
})
</script>
