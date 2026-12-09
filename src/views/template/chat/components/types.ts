// Navigation types
export type NavType = 'conversation' | 'contact' | 'contactCenter'

export type GlobalSearchTab = 'all' | 'contacts' | 'groups' | 'messages'

export interface NavItem {
  key: NavType
  label: string
  icon: string
  badge?: number
}

// Conversation types
export interface Conversation {
  id: string
  type: 'private' | 'group' | 'system'
  title: string
  avatar?: string
  lastMessage?: string
  lastMessageTime?: string
  unreadCount: number
  pinned?: boolean
  muted?: boolean
  mentioned?: boolean
  archived?: boolean
  userInfo?: UserInfo
  groupInfo?: GroupInfo
}

export interface ChatSettings {
  /**
   * @desc 按 Enter 直接发送
   */
  enterToSend: boolean
  /**
   * @desc 桌面通知
   */
  desktopNotify: boolean
  /**
   * @desc 消息提示音
   */
  messageSound: boolean
  /**
   * @desc 提示音音量,取值 0-100
   */
  soundVolume: number
  /**
   * @desc 已读回执
   */
  readReceipt: boolean
  /**
   * @desc 全局免打扰
   */
  dnd: boolean
  /**
   * @desc 紧凑消息流
   */
  compactMode: boolean
  /**
   * @desc 显示头像
   */
  showAvatar: boolean
  /**
   * @desc 显示消息时间
   */
  showTimestamp: boolean
  /**
   * @desc 自动归档静默会话的天数
   */
  autoArchiveDays: number
}

export interface UserInfo {
  id: string
  name: string
  avatar?: string
  status?: 'online' | 'offline' | 'busy' | 'away'
  title?: string
  department?: string
  company?: string
  email?: string
  phone?: string
  location?: string
  bio?: string
  remark?: string
  tags?: string[]
  joinedAt?: string
  lastActiveAt?: string
}

export interface GroupInfo {
  id: string
  name: string
  avatar?: string
  memberCount: number
  category?: GroupCategory
  memberIds?: string[]
  members?: GroupMember[]
  announcement?: GroupAnnouncement
}

export type GroupMemberRole = 'owner' | 'admin' | 'member'

export interface GroupMember extends UserInfo {
  role: GroupMemberRole
}

export interface GroupAnnouncement {
  content: string
  updatedAt: string
  updatedBy: string
}

export type GroupPanelTab = 'announcement' | 'members'

export type GroupCategory =
  | 'project'
  | 'department'
  | 'interest'
  | 'study'
  | 'other'

export interface CreateGroupPayload {
  name: string
  category: GroupCategory
  memberIds: string[]
}

export interface DirectoryUserItem {
  id: string
  type: 'user'
  name: string
  avatar?: string
  status?: UserInfo['status']
  title?: string
  department?: string
  tags?: string[]
}

export interface DirectoryGroupItem {
  id: string
  type: 'group'
  name: string
  avatar?: string
  category?: GroupCategory
  description?: string
  memberCount: number
  tags?: string[]
}

export type DirectoryItem = DirectoryUserItem | DirectoryGroupItem

// Message types
export type MessageType =
  | 'text'
  | 'image'
  | 'emoji'
  | 'voice'
  | 'file'
  | 'forward'
  | 'system'
  | 'custom'

export interface MessageFileInfo {
  /**
   * @desc 文件名
   */
  name: string
  /**
   * @desc 文件大小（字节）
   */
  size?: number
  /**
   * @desc 文件扩展名（不含点号）
   */
  ext?: string
  /**
   * @desc 本地预览或下载链接
   */
  url?: string
}

export interface ForwardRecordItem {
  /**
   * @desc 发送人名称
   */
  senderName: string
  /**
   * @desc 消息摘要内容
   */
  content: string
  /**
   * @desc 发送时间
   */
  timestamp: string
}

export interface MessageForwardInfo {
  /**
   * @desc 聊天记录标题
   */
  title: string
  /**
   * @desc 合并转发的消息条目
   */
  records: ForwardRecordItem[]
}

export type ForwardMode = 'single' | 'merged'

export interface ForwardMessagesPayload {
  /**
   * @desc 目标会话 ID 列表
   */
  targetConversationIds: string[]
  /**
   * @desc 待转发的消息列表
   */
  messages: Message[]
  /**
   * @desc 转发模式：逐条转发或合并转发
   */
  mode: ForwardMode
  /**
   * @desc 附带的补充留言
   */
  note?: string
}

export interface MessageLocateRequest {
  /**
   * @desc 目标会话 ID
   */
  conversationId: string
  /**
   * @desc 目标消息 ID
   */
  messageId: string
  /**
   * @desc 递增标识，用于重复定位同一消息时也能重新触发高亮
   */
  nonce: number
}

export interface Message {
  id: string
  conversationId: string
  type: MessageType
  content: string
  senderId: string
  senderInfo?: UserInfo
  timestamp: string
  /**
   * @desc 日期分组标签，例如「昨天」「今天」
   */
  dateGroup?: string
  status: 'sending' | 'sent' | 'read' | 'failed'
  replyTo?: string
  replyInfo?: MessageReplyInfo
  editedAt?: string
  reactions?: MessageReaction[]
  /**
   * @desc 是否已撤回
   */
  recalled?: boolean
  /**
   * @desc 撤回前的原始文本，用于「重新编辑」
   */
  recalledContent?: string
  /**
   * @desc 文件消息元数据
   */
  fileInfo?: MessageFileInfo
  /**
   * @desc 语音消息转文字内容
   */
  voiceTranscript?: string
  /**
   * @desc 合并转发聊天记录详情
   */
  forwardInfo?: MessageForwardInfo
}

export interface GlobalSearchMessagePayload {
  conversation: Conversation
  message: Message
}

export interface MessageReaction {
  emoji: string
  count: number
  users: string[]
}

export interface MessageReplyInfo {
  senderName?: string
  content: string
}

export interface ChatSendPayload {
  type: MessageType
  content: string
  replyTo?: string
  replyInfo?: MessageReplyInfo
  editId?: string
  fileInfo?: MessageFileInfo
  voiceTranscript?: string
  forwardInfo?: MessageForwardInfo
}

// Contact types
export interface Contact extends UserInfo {
  friendGroupId?: string
}

export interface FriendGroup {
  id: string
  name: string
  icon: string
  order: number
}

export type ContactNotificationCategory = 'friend' | 'group'

export type ContactNotificationStatus = 'pending' | 'accepted' | 'rejected'

export interface ContactNotification {
  id: string
  category: ContactNotificationCategory
  title: string
  description: string
  avatar?: string
  createdAt: string
  unread: boolean
  status: ContactNotificationStatus
  target?: DirectoryItem
}

export interface NavigationEmits {
  (e: 'update:activeNav', value: NavType): void
  (e: 'navChange', value: NavType): void
  (e: 'openSettings'): void
}

export interface ConversationListEmits {
  (e: 'select', conversation: Conversation): void
  (e: 'createGroup'): void
  (e: 'addContact'): void
  (e: 'openGlobalSearch'): void
  (e: 'delete', conversation: Conversation): void
  (e: 'mute', conversation: Conversation): void
  (e: 'pin', conversation: Conversation): void
  (e: 'markUnread', conversation: Conversation): void
  (e: 'archive', conversation: Conversation): void
}

export interface MessageListEmits {
  (e: 'retry', message: Message): void
  (e: 'recall', message: Message): void
  (e: 'reEditRecalled', content: string): void
  (e: 'delete', message: Message): void
  (e: 'copy', message: Message): void
  (e: 'reply', message: Message): void
  (e: 'edit', message: Message): void
  (e: 'forward', message: Message): void
  (e: 'openForwardDetail', message: Message): void
  (e: 'enterMultiSelect', message: Message): void
  (e: 'toggleSelect', messageId: string): void
  (e: 'mentionUser', name: string): void
  (e: 'favorite', message: Message): void
  (e: 'reaction', message: Message, emoji: string): void
  (e: 'previewImage', url: string): void
  (e: 'download', message: Message): void
  (e: 'showUser', user: UserInfo): void
  (e: 'loadMore'): void
  (e: 'scrollToBottom'): void
  (e: 'unreadClear'): void
}

export interface MessageItemEmits {
  (e: 'retry'): void
  (e: 'recall'): void
  (e: 'reEditRecalled', content: string): void
  (e: 'delete'): void
  (e: 'copy'): void
  (e: 'reply'): void
  (e: 'edit'): void
  (e: 'forward'): void
  (e: 'openForwardDetail'): void
  (e: 'enterMultiSelect'): void
  (e: 'toggleSelect'): void
  (e: 'mentionUser', name: string): void
  (e: 'locateReply', messageId: string): void
  (e: 'toggleVoice'): void
  (e: 'favorite'): void
  (e: 'reaction', emoji: string): void
  (e: 'previewImage', url: string): void
  (e: 'download'): void
  (e: 'showUser', user: UserInfo): void
}

export interface SettingPanelProps {
  modelValue: ChatSettings
  showHeader?: boolean
}

export interface SettingPanelEmits {
  (e: 'update:modelValue', value: ChatSettings): void
  (e: 'previewSound'): void
}

export interface MessageEditorEmits {
  (e: 'send', message: ChatSendPayload): void
  (e: 'typing'): void
  (e: 'stopTyping'): void
  (e: 'cancelCompose'): void
  (e: 'draftChange', value: string): void
  (e: 'editLastMessage'): void
}

export interface EmojiPickerEmits {
  (e: 'select', emoji: string): void
}

export interface TabItem {
  key: string
  label?: string
}
export interface TabsProps {
  items?: TabItem[]
  activeKey?: string
  ariaLabel?: string
}

export interface TabsEmits {
  (e: 'change', item: TabItem, index: number): void
}
