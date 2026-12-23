<template>
  <div class="full flex items-center justify-center overflow-auto bg-page">
    <Exception :type="type" :title="title" :description="description">
      <a-button type="primary" @click="openHomeTab">返回首页</a-button>
    </Exception>
  </div>
</template>

<script setup lang="ts">
import { Exception, type ExceptionType } from '@wuhu-vue-ui/exception'
import { useTabs } from '@/hooks'

withDefaults(
  defineProps<{
    /**
     * @desc 异常类型
     * @default 'notFound'
     */
    type?: ExceptionType
    /**
     * @desc 自定义标题
     */
    title?: string
    /**
     * @desc 自定义描述
     */
    description?: string
  }>(),
  {
    type: 'notFound',
  }
)

const { openHomeTab } = useTabs()
</script>
