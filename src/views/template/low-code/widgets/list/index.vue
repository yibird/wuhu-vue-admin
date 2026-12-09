<template>
  <div
    class="w-full overflow-hidden rounded-8 bg-container"
    :class="{ 'b-1-secondary': bordered }"
  >
    <div
      v-if="header"
      class="border-0 b-b-1-secondary px-14 py-10 text-13px text-main font-600"
    >
      {{ header }}
    </div>
    <div
      v-for="(item, idx) in items"
      :key="`${item.title}-${idx}`"
      class="flex cursor-pointer items-center justify-between gap-12 border-0 b-b-1-secondary px-14 py-10 transition-colors last:b-b-0 hover:bg-hover"
      @click="emits('itemClick', { item, index: idx })"
    >
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-8">
          <span class="truncate text-13px text-main font-500">
            {{ item.title }}
          </span>
          <a-tag v-if="item.tag" color="processing">{{ item.tag }}</a-tag>
        </div>
        <div v-if="item.description" class="mt-2 truncate text-12px text-muted">
          {{ item.description }}
        </div>
      </div>
      <span v-if="item.extra" class="shrink-0 text-12px text-secondary">
        {{ item.extra }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ inheritAttrs: false })

export interface ListWidgetItem {
  title: string
  description?: string
  extra?: string
  tag?: string
}

withDefaults(
  defineProps<{
    header?: string
    bordered?: boolean
    items?: ListWidgetItem[]
  }>(),
  {
    header: '',
    bordered: true,
    items: () => [],
  }
)

const emits = defineEmits<{
  itemClick: [payload: { item: ListWidgetItem; index: number }]
}>()
</script>
