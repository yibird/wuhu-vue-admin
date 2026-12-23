<template>
  <View full :padding="false" class="bg-page">
    <div class="box-border h-full min-h-full min-w-0 bg-page p-10 max-md:p-8">
      <div
        class="h-full min-h-0 min-w-0 flex overflow-hidden rounded-8 b-1-muted bg-container shadow-b-sm max-xl:flex-col"
      >
        <Sider
          class="page-enter page-enter--1"
          :items="chats"
          :active-id="activeChatId"
          @archive="handleArchiveChat"
          @change="handleChatChange"
          @create="handleCreateChat"
          @delete="handleDeleteChat"
          @pin="handlePinChat"
          @rename="handleRenameChat"
        />

        <Main
          class="page-enter page-enter--2"
          :attachments="draftAttachments"
          :chat="activeChat"
          :config="generationConfig"
          :messages="activeMessages"
          :model="activeModel"
          :models="models"
          :presets="presets"
          :queued-tasks="activeQueuedTasks"
          :tools="tools"
          @add-attachments="handleAddAttachments"
          @ask="handleSend"
          @clear-messages="handleClearMessages"
          @clear-queue="handleClearQueue"
          @continue-generation="handleContinueGeneration"
          @copy-code="handleCopyCode"
          @copy-message="handleCopyMessage"
          @copy-share="handleCopyShare"
          @delete-message="handleDeleteMessage"
          @delete-queue-item="handleDeleteQueueItem"
          @edit-message="handleEditMessage"
          @edit-queue-item="handleEditQueueItem"
          @enqueue="handleEnqueue"
          @feedback-message="handleFeedbackMessage"
          @optimize-prompt="handleOptimizePrompt"
          @regenerate="handleRegenerate"
          @remove-attachment="handleRemoveAttachment"
          @reorder-queue="handleReorderQueue"
          @run-queue="handleRunQueue"
          @run-queue-item="handleRunQueueItem"
          @select-model="handleSelectModel"
          @send="handleSend"
          @share-message="handleShareMessage"
          @stop="handleStop"
          @toggle-tool="handleToggleTool"
          @update-config="handleUpdateConfig"
        />
      </div>
    </div>

    <ShareModal
      v-model:open="shareModalOpen"
      :chat-title="activeChat?.title"
      :content="sharedMessage?.content"
      :platforms="sharePlatforms"
      :url="shareUrl"
      @copy="handleCopyShareLink"
      @share="handleShareToPlatform"
    />
  </View>
</template>

<script setup lang="ts">
import { Main, Sider } from './components'
import ShareModal from './components/main/share-modal.vue'
import { useAgent } from './hooks'

const {
  activeChat,
  activeChatId,
  activeMessages,
  activeModel,
  activeQueuedTasks,
  chats,
  draftAttachments,
  generationConfig,
  models,
  presets,
  shareModalOpen,
  sharePlatforms,
  shareUrl,
  sharedMessage,
  tools,
  handleAddAttachments,
  handleArchiveChat,
  handleChatChange,
  handleClearMessages,
  handleClearQueue,
  handleContinueGeneration,
  handleCopyCode,
  handleCopyMessage,
  handleCopyShare,
  handleCopyShareLink,
  handleCreateChat,
  handleDeleteChat,
  handleDeleteMessage,
  handleDeleteQueueItem,
  handleEditMessage,
  handleEditQueueItem,
  handleEnqueue,
  handleFeedbackMessage,
  handleOptimizePrompt,
  handlePinChat,
  handleRegenerate,
  handleRemoveAttachment,
  handleRenameChat,
  handleReorderQueue,
  handleRunQueue,
  handleRunQueueItem,
  handleSelectModel,
  handleSend,
  handleShareMessage,
  handleShareToPlatform,
  handleStop,
  handleToggleTool,
  handleUpdateConfig,
} = useAgent()
</script>
