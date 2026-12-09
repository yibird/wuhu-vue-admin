<template>
  <div class="chat-text-message space-y-6 text-sm leading-relaxed">
    <template v-for="(block, blockIndex) in blocks" :key="blockIndex">
      <div
        v-if="block.type === 'code-block'"
        class="overflow-hidden rounded-8 b-1-muted text-left"
        :class="isMine ? 'bg-black/22 border-white/15' : 'bg-container'"
      >
        <div
          class="flex items-center justify-between gap-8 px-10 py-5 text-11px"
          :class="
            isMine
              ? 'bg-black/15 text-white/80'
              : 'b-b-1-muted bg-secondary/70 text-secondary'
          "
        >
          <span class="font-mono uppercase">{{ block.language }}</span>
          <button
            type="button"
            class="button h-22 gap-4 rounded-4 px-6 text-11px transition-colors"
            :class="
              isMine
                ? 'text-white/85 hover:bg-white/15'
                : 'text-secondary hover:(bg-hover text-primary)'
            "
            @click.stop="copyCode(block.code, blockIndex)"
          >
            <Icon
              :name="
                copiedBlockIndex === blockIndex
                  ? 'i-lucide:check'
                  : 'i-lucide:copy'
              "
              :size="12"
            />
            <span>{{
              copiedBlockIndex === blockIndex ? '已复制' : '复制'
            }}</span>
          </button>
        </div>
        <pre
          class="m-0 max-h-240 overflow-x-auto p-10 text-12px font-mono leading-18px"
          :class="isMine ? 'text-white/95' : 'text-main'"
        ><code>{{ block.code }}</code></pre>
      </div>

      <p v-else class="m-0 whitespace-pre-wrap break-words">
        <template v-for="(token, tokenIndex) in block.tokens" :key="tokenIndex">
          <a
            v-if="token.type === 'url'"
            :href="token.href"
            target="_blank"
            rel="noopener noreferrer"
            class="underline underline-offset-2 break-all transition-opacity hover:opacity-80"
            :class="isMine ? 'text-white' : 'text-primary'"
            @click.stop
          >
            {{ token.value }}
          </a>
          <span
            v-else-if="token.type === 'mention'"
            class="mx-1 inline-block rounded-4 px-4 py-0.5 text-13px font-500"
            :class="
              isMine ? 'bg-white/20 text-white' : 'bg-primary/12 text-primary'
            "
          >
            {{ token.value }}
          </span>
          <code
            v-else-if="token.type === 'code'"
            class="mx-1 rounded-4 px-5 py-1 text-12px font-mono"
            :class="
              isMine
                ? 'bg-black/20 text-white'
                : 'bg-container text-main b-1-muted'
            "
          >
            {{ token.value }}
          </code>
          <mark
            v-else-if="token.type === 'highlight'"
            class="rounded-3 bg-warning/45 px-1 text-main"
          >
            {{ token.value }}
          </mark>
          <template v-else>{{ token.value }}</template>
        </template>
      </p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'
import { parseTextMessageBlocks } from '../../../../model/message'

interface Props {
  /**
   * @desc 文本消息内容
   */
  content: string
  /**
   * @desc 是否为当前用户发送，用于适配链接与代码块配色
   * @default false
   */
  isMine?: boolean
  /**
   * @desc 会话内搜索高亮关键词
   * @default ''
   */
  highlightKeyword?: string
}

const props = withDefaults(defineProps<Props>(), {
  isMine: false,
  highlightKeyword: '',
})

const copiedBlockIndex = shallowRef<number | null>(null)
let copyTimer: number | undefined

const blocks = computed(() =>
  parseTextMessageBlocks(props.content, props.highlightKeyword)
)

async function copyCode(code: string, index: number) {
  if (!navigator.clipboard?.writeText) return
  try {
    await navigator.clipboard.writeText(code)
    copiedBlockIndex.value = index
    if (copyTimer) window.clearTimeout(copyTimer)
    copyTimer = window.setTimeout(() => {
      copiedBlockIndex.value = null
      copyTimer = undefined
    }, 1500)
  } catch {
    // 忽略无剪贴板权限时的异常
  }
}

onBeforeUnmount(() => {
  if (copyTimer) window.clearTimeout(copyTimer)
})
</script>
