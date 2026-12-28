import type { TiptapEditorToolId } from '@wuhu-vue-ui/tiptap-editor'

export interface EditorProps {
  /**
   * @desc 占位符文本
   * @default '请输入内容...'
   */
  placeholder?: string
  /**
   * @desc 编辑器最小高度
   * @default 420
   */
  minHeight?: number | string
  /**
   * @desc 编辑器最大高度
   * @default 'none'
   */
  maxHeight?: number | string
  /**
   * @desc 是否禁用编辑器
   * @default false
   */
  disabled?: boolean
  /**
   * @desc 是否显示工具栏中的下拉控件（段落样式、字体、字号）
   * @default true
   */
  showSelectControls?: boolean
  /**
   * @desc 自定义工具栏项，默认启用全部内置工具
   */
  tools?: readonly TiptapEditorToolId[]
  /**
   * @desc 图片允许的最大字节数
   * @default 2 * 1024 * 1024
   */
  maxImageSize?: number
  /**
   * @desc 上传图片并返回可长期访问的 URL；未提供时使用 Base64
   */
  uploadImage?: (file: File) => Promise<string>
}

export interface EditorEmits {
  /**
   * @desc 图片上传失败时触发
   */
  imageUploadError: [error: Error, file: File]
  /**
   * @desc 图片上传成功时触发
   */
  imageUploadSuccess: [url: string, file: File]
}

export interface EditorExpose {
  /**
   * @desc 聚焦编辑器
   */
  focus: () => void
  /**
   * @desc 清空编辑器内容
   */
  clear: () => void
  /**
   * @desc 获取 HTML 内容
   */
  getHTML: () => string
  /**
   * @desc 获取纯文本内容
   */
  getText: () => string
  /**
   * @desc 设置 HTML 内容
   */
  setHTML: (value: string) => void
  /**
   * @desc 插入 HTML 内容
   */
  insertHTML: (value: string) => void
}
