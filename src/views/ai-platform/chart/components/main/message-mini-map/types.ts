export interface MessageMiniMapItem {
  /**
   * @desc 对应的用户提问消息 ID
   */
  id: string | number

  /**
   * @desc 单行提问预览文本
   */
  preview: string

  /**
   * @desc 对应的消息容器 DOM 元素
   */
  el?: HTMLElement
}

export interface MessageMiniMapProps {
  /**
   * @desc 用户提问节点列表
   */
  messages: MessageMiniMapItem[]

  /**
   * @desc 聊天滚动容器
   */
  container: HTMLElement | null
}

export interface MessageMiniMapEmits {
  /**
   * @desc 点击某条提问跳转时触发
   */
  select: [item: MessageMiniMapItem]
}
