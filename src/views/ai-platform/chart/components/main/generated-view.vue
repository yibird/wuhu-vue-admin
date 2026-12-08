<template>
  <div
    v-if="pending"
    class="gen-ui-frame overflow-hidden rounded-14 bg-[rgb(var(--w-bg-secondary)/45%)] p-16"
  >
    <div class="flex items-center gap-8 text-12px text-primary font-500">
      <Icon
        name="i-lucide:sparkles"
        :size="14"
        class="animate-pulse shrink-0"
      />
      <span>正在构建生成式交互视图...</span>
    </div>
    <div class="mt-12 grid grid-cols-3 gap-10 max-sm:grid-cols-1">
      <div class="h-56 animate-pulse rounded-10 bg-muted/85" />
      <div class="h-56 animate-pulse rounded-10 bg-muted/75" />
      <div class="h-56 animate-pulse rounded-10 bg-muted/65" />
    </div>
    <div class="mt-10 h-160 w-full animate-pulse rounded-10 bg-muted/70" />
  </div>

  <div
    v-else-if="result.spec"
    class="gen-ui-frame overflow-hidden rounded-14 bg-[rgb(var(--w-bg-secondary)/32%)]"
  >
    <div class="flex items-center gap-6 border-0 b-b-1-muted px-12 py-8">
      <span
        class="size-18 inline-flex items-center justify-center rounded-5 bg-primary/12 text-primary"
      >
        <Icon name="i-lucide:layout-dashboard" :size="11" />
      </span>
      <span class="text-12px text-secondary font-500">生成式交互视图</span>
    </div>

    <div class="p-12">
      <JSONUIProvider
        :key="raw"
        :registry="registry"
        :initial-state="result.spec.state"
        :handlers="handlers"
      >
        <Renderer :spec="result.spec" :registry="registry" />
      </JSONUIProvider>
    </div>
  </div>

  <div v-else class="rounded-12 b-1-secondary bg-container overflow-hidden">
    <div class="px-12 py-7 text-12px text-error">
      {{ result.error || '视图内容为空' }}
    </div>
    <pre
      class="m-0 max-h-240 overflow-auto bg-[rgb(15_23_42)] p-12 text-12px text-white leading-20px"
    ><code>{{ raw }}</code></pre>
  </div>
</template>

<script lang="ts" setup>
import { JSONUIProvider, Renderer } from '@json-render/vue'
import { registry } from '../../json-render/registry'
import { parseRenderSpec } from '../../json-render/spec'

const props = defineProps<{
  raw: string
  pending?: boolean
}>()

const emits = defineEmits<{
  (e: 'ask', prompt: string): void
}>()

const result = computed(() => parseRenderSpec(props.raw))

const handlers = {
  ask: (params: Record<string, unknown>) => {
    const prompt = typeof params.prompt === 'string' ? params.prompt.trim() : ''
    if (prompt) emits('ask', prompt)
  },
}
</script>

<style scoped>
.gen-ui-frame {
  border: 1px solid rgb(var(--w-border-muted) / 90%);
}
</style>
