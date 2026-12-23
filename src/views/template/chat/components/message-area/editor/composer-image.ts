import { mergeAttributes, Node } from '@tiptap/core'
import { VueNodeViewRenderer } from '@tiptap/vue-3'
import ComposerImageView from './composer-image-view.vue'

/**
 * 输入框内联图片节点
 *
 * 图片以原子内联节点与文字混排，支持光标选中后 Backspace 删除，
 * 也支持点击浮层按钮删除，交互对齐主流 IM 输入框。
 */
export const ComposerImage = Node.create({
  name: 'composerImage',

  inline: true,
  group: 'inline',
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      /**
       * @desc 图片地址（本地读取的 Data URL 或远程 URL）
       */
      src: {
        default: null,
      },
      /**
       * @desc 图片替代文本
       */
      alt: {
        default: null,
      },
    }
  },

  parseHTML() {
    return [{ tag: 'img[src]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['img', mergeAttributes(HTMLAttributes)]
  },

  addNodeView() {
    return VueNodeViewRenderer(ComposerImageView)
  },
})
