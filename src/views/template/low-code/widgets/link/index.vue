<template>
  <a-typography-link
    v-bind="$attrs"
    :href="safeHref"
    :target="safeHref ? target : undefined"
    :rel="safeHref && target === '_blank' ? 'noopener noreferrer' : undefined"
    @click="emits('click', $event)"
  >
    {{ text }}
  </a-typography-link>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { resolveSafeExternalUrl } from '@/utils'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    text?: string
    href?: string
    target?: string
  }>(),
  {
    text: '查看详情',
    href: '',
    target: '_blank',
  }
)

const emits = defineEmits<{
  click: [event: MouseEvent]
}>()

const safeHref = computed(() => resolveSafeExternalUrl(props.href) ?? undefined)
</script>
