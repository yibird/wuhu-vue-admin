<template>
  <div class="h-full min-h-0 flex flex-col overflow-hidden">
    <div
      class="shrink-0 flex-between-center border-0 b-b-1-secondary px-10 py-8"
    >
      <span class="text-12px text-main font-600">源码与页面样式</span>
      <a-button size="small" @click="emits('open-source')">
        <template #icon
          ><Icon name="i-lucide:maximize-2" :size="12"
        /></template>
        完整 JSON
      </a-button>
    </div>

    <div class="min-h-0 flex-1 w-full overflow-hidden">
      <Scrollbar class="h-full" :classes="{ wrap: 'overflow-x-hidden!' }">
        <div class="flex flex-col gap-12 p-10 w-full min-w-0 box-border">
          <!-- 页面自定义 CSS -->
          <section class="flex flex-col gap-6 min-w-0 w-full">
            <div class="flex-between-center gap-6">
              <span class="text-12px text-main font-600">页面自定义 CSS</span>
              <span class="shrink-0 text-10px text-muted">实时生效</span>
            </div>
            <a-textarea
              :value="designer.activePageMeta.value.customCss ?? ''"
              :rows="7"
              class="w-full font-mono text-11px"
              placeholder="/* 为当前页面编写自定义样式，例如 */&#10;.hero-card { border-radius: 16px; }"
              @change="onCustomCssChange"
            />
          </section>

          <!-- 当前页 Schema 摘要 -->
          <section
            class="flex flex-col gap-6 min-w-0 w-full border-0 b-t-1-secondary pt-10"
          >
            <div class="flex-between-center gap-6">
              <span class="text-12px text-main font-600">当前页 JSON 预览</span>
              <button
                class="shrink-0 border-0 bg-transparent p-0 text-11px text-primary cursor-pointer"
                type="button"
                @click="copyPageJson"
              >
                复制 JSON
              </button>
            </div>
            <pre
              class="m-0 max-h-320px w-full max-w-full box-border overflow-auto rounded-6 b-1-secondary bg-secondary p-8 text-10px text-secondary font-mono leading-relaxed"
              >{{ pageJsonPreview }}</pre>
          </section>
        </div>
      </Scrollbar>
    </div>
  </div>
</template>

<script setup lang="ts">
import { message } from 'antdv-next'
import { computed } from 'vue'
import { Icon } from '@/components'
import { Scrollbar } from '@wuhu-vue-ui/scrollbar'
import { useDesignerContext } from '../../hooks'

const emits = defineEmits<{
  'open-source': []
}>()

const designer = useDesignerContext()

const pageJsonPreview = computed(() => {
  designer.activeDoc.value.structureVersion.value
  const page = {
    id: designer.activePageMeta.value.id,
    name: designer.activePageMeta.value.name,
    path: designer.activePageMeta.value.path,
    components: designer.activeDoc.value.toTree(),
  }
  return JSON.stringify(page, null, 2)
})

function onCustomCssChange(event: Event) {
  const css = (event.target as HTMLTextAreaElement).value
  designer.updatePageMeta(designer.activePageMeta.value.id, {
    customCss: css || undefined,
  })
}

async function copyPageJson() {
  await navigator.clipboard.writeText(pageJsonPreview.value)
  message.success('当前页面 Schema JSON 已复制')
}
</script>
