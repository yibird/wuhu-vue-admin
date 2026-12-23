<template>
  <View :full="true" class="bg-page">
    <div
      class="h-full min-h-full w-full p-16 md:p-20 overflow-x-hidden overflow-y-auto"
    >
      <section
        class="mx-auto max-w-1280 rounded-8 b-1-muted bg-container p-16 shadow-xs md:p-20"
      >
        <header
          class="mb-16 flex flex-wrap items-start justify-between gap-12 b-b-1-muted pb-14"
        >
          <div class="min-w-0">
            <h1 class="m-0 text-xl text-main font-600">Copy</h1>
            <p class="mb-0 mt-6 text-sm leading-22 text-secondary">
              通过 text
              函数返回待复制内容，支持图标/按钮模式以及前缀与后缀插槽。
            </p>
          </div>
          <a-tag color="blue">@wuhu-vue-ui/copy</a-tag>
        </header>

        <div class="grid gap-18">
          <div class="rounded-6 bg-secondary p-18">
            <p class="m-0 text-xs text-muted">默认用法</p>
            <Copy :text="getDefaultText" class="mt-8 text-sm text-main">
              需要复制的文本内容
            </Copy>
          </div>

          <div class="rounded-6 bg-secondary p-18">
            <p class="m-0 text-xs text-muted">带前缀图标</p>
            <Copy :text="getLinkText" class="mt-8 text-sm text-main">
              <template #prefix>
                <Icon name="i-lucide:link" :size="14" class="text-muted" />
              </template>
              https://github.com/yibird/wuhu-admin-vue
            </Copy>
          </div>

          <div class="rounded-6 bg-secondary p-18">
            <p class="m-0 text-xs text-muted">自定义后缀</p>
            <Copy :text="getTaskCode" class="mt-8 text-sm text-main">
              <template #prefix>任务编号：TK-20251011-001</template>
              <template #suffix>
                <a-tag :bordered="false" color="blue">复制</a-tag>
              </template>
            </Copy>
          </div>
        </div>
      </section>
    </div>
  </View>
</template>

<script setup lang="ts">
import { Copy } from '@wuhu-vue-ui/copy'
import { Icon } from '@/components'

const getDefaultText = () => '需要复制的文本内容'
const getLinkText = () => 'https://github.com/yibird/wuhu-admin-vue'
const getTaskCode = () => 'TK-20251011-001'
</script>
