<template>
  <div>
    <a-divider>小部件</a-divider>
    <ConfigItem v-for="item in widgetItems" :key="item.key" :title="item.title">
      <a-switch
        :checked="item.checked"
        :disabled="!header.show"
        @update:checked="(checked: boolean) => onChange(checked, item.key)"
      />
    </ConfigItem>
  </div>
</template>
<script lang="ts" setup>
import { HEADER_WIDGET } from '@/constants'
import { useAppStore } from '@/store'
import { useWidget } from '@/layouts/header/hooks'
import { ConfigItem } from '../components'

const { header } = useAppStore()
const {
  showSearch,
  showTaskCenter,
  showDownloadCenter,
  showNoteBook,
  showTheme,
  showTranslate,
  showFullScreen,
  showNotice,
  showLockScreen,
  showAI,
  onChange,
} = useWidget()

const widgetItems = computed(() => [
  {
    key: HEADER_WIDGET.Search,
    title: '启用全局搜索',
    checked: showSearch.value,
  },
  {
    key: HEADER_WIDGET.TaskCenter,
    title: '启用任务中心',
    checked: showTaskCenter.value,
  },
  {
    key: HEADER_WIDGET.DownloadCenter,
    title: '启用下载中心',
    checked: showDownloadCenter.value,
  },
  {
    key: HEADER_WIDGET.NoteBook,
    title: '启用记事本',
    checked: showNoteBook.value,
  },
  { key: HEADER_WIDGET.Theme, title: '启用主题切换', checked: showTheme.value },
  {
    key: HEADER_WIDGET.Translate,
    title: '启用语言切换',
    checked: showTranslate.value,
  },
  {
    key: HEADER_WIDGET.FullScreen,
    title: '启用全屏',
    checked: showFullScreen.value,
  },
  { key: HEADER_WIDGET.Notice, title: '启用通知', checked: showNotice.value },
  {
    key: HEADER_WIDGET.LockScreen,
    title: '启用锁屏',
    checked: showLockScreen.value,
  },
  { key: HEADER_WIDGET.AI, title: '启用AI助手', checked: showAI.value },
])
</script>
