<template>
  <NodeViewWrapper
    as="span"
    class="composer-image-chip"
    :class="{ 'is-selected': selected }"
    @dblclick.stop.prevent="handleDblClick"
  >
    <a-image
      :src="node.attrs.src"
      :alt="node.attrs.alt ?? '待发送图片'"
      :preview="{
        open: previewOpen,
        onOpenChange: handlePreviewOpenChange,
        afterOpenChange: handleAfterOpenChange,
        cover: false,
      }"
      class="composer-image-thumb"
      @click.stop
    />
    <button
      type="button"
      class="composer-image-remove"
      title="移除图片"
      aria-label="移除图片"
      @mousedown.prevent
      @click.stop="deleteNode"
    >
      <Icon name="i-lucide:x" :size="12" />
    </button>
  </NodeViewWrapper>
</template>

<script setup lang="ts">
import { NodeViewWrapper } from '@tiptap/vue-3'
import type { NodeViewProps } from '@tiptap/vue-3'
import { Icon } from '@/components/icon'

const props = defineProps<NodeViewProps>()

/**
 * 预览开合交给外部控制：单击只做选中，双击才打开预览
 */
const previewOpen = shallowRef(false)

/** 双击会先被浏览器判定成文本选择，导致节点选中态丢失，这里主动补回来 */
function selectNode() {
  const pos = props.getPos()
  if (typeof pos === 'number') props.editor.commands.setNodeSelection(pos)
}

function handleDblClick() {
  previewOpen.value = true
  selectNode()
}

/** 弹层关闭动画结束后再把节点选中态补回来，否则会被弹层的焦点回收覆盖 */
function handleAfterOpenChange(open: boolean) {
  if (!open) selectNode()
}

function handlePreviewOpenChange(open: boolean) {
  // a-image 的单击也会回调 open=true，这里忽略，只有关闭时才同步状态
  if (open) return
  previewOpen.value = false
}
</script>

<style scoped>
/**
 * 缩略图按原图比例显示，只做上限约束；
 * 边框常驻但默认透明，选中时显色，避免选中态导致布局跳动。
 * 不留内边距，选中时边框紧贴图片，不出现「空隙」
 */
.composer-image-chip {
  position: relative;
  display: inline-block;
  max-width: 100%;
  margin: 2px 4px 0;
  line-height: 0;

  /* 底部对齐：图片与同行文字的基线齐平，文字落在图片下沿，而不是飘在图片中间 */
  vertical-align: bottom;
  background-color: transparent;
  border: 2px solid transparent;
  border-radius: 10px;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease;
}

.composer-image-chip.is-selected {
  background-color: rgb(var(--w-color-primary) / 8%);
  border-color: rgb(var(--w-color-primary));
}

/* 图片本身不透明，底色只能盖在图片上才看得见；用叠加层而不是内边距，避免出现空隙 */
.composer-image-chip.is-selected::after {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  content: '';
  background-color: rgb(var(--w-color-primary) / 14%);
  border-radius: 8px;
}

.composer-image-chip :deep(.ant-image) {
  display: block;
  line-height: 0;
}

.composer-image-chip :deep(.ant-image-img) {
  display: block;
  width: auto;
  max-width: 100%;
  height: auto;
  max-height: 140px;
  cursor: zoom-in;
  user-select: none;
  border-radius: 8px;
  -webkit-user-drag: none;
}

.composer-image-remove {
  position: absolute;
  top: 4px;
  right: 4px;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  padding: 0;
  color: #fff;
  cursor: pointer;
  background-color: rgb(0 0 0 / 45%);
  border: 0;
  border-radius: 999px;
  opacity: 0;
  transition:
    opacity 0.15s ease,
    background-color 0.15s ease;
}

.composer-image-chip:hover .composer-image-remove,
.composer-image-chip.is-selected .composer-image-remove,
.composer-image-remove:focus-visible {
  opacity: 1;
}

.composer-image-remove:hover {
  background-color: rgb(0 0 0 / 70%);
}
</style>
