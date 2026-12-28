<template>
  <View class="full-flex bg-page p-10">
    <FileViewer
      data-testid="document-viewer"
      :src="DOCUMENT_URL"
      name="compressed.tracemonkey-pldi-09.pdf"
      locale="zh-CN"
      :theme="themeMode"
      width="100%"
      height="100%"
      class="full min-h-0 min-w-0"
    />
  </View>
</template>

<script setup lang="ts">
import { useTheme } from '@/theme'

const DOCUMENT_URL =
  'https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf'

const FileViewer = defineAsyncComponent(async () => {
  const { FileViewer } = await import('@wuhu-vue-ui/file-viewer')
  return FileViewer
})

const { themeMode } = useTheme()
</script>
