<template>
  <a-button
    v-bind="restAttrs"
    :type="type as never"
    :danger="danger"
    :size="size as never"
    :block="block"
    :loading="loading"
    :disabled="disabled"
    :html-type="htmlType as never"
    @click="emits('click', $event)"
  >
    <Icon v-if="icon" :name="icon" :size="14" class="mr-6" />
    {{ text }}
  </a-button>
</template>

<script setup lang="ts">
import { computed, useAttrs } from 'vue'
import { Icon } from '@/components/icon'

defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<{
    text?: string
    icon?: string
    type?: string
    danger?: boolean
    size?: string
    block?: boolean
    loading?: boolean
    disabled?: boolean
    htmlType?: string
  }>(),
  {
    text: '按钮',
    icon: '',
    type: 'default',
    danger: false,
    size: 'middle',
    block: false,
    loading: false,
    disabled: false,
    htmlType: 'button',
  }
)

const emits = defineEmits<{
  click: [event: MouseEvent]
}>()

const attrs = useAttrs()
const restAttrs = computed(() => {
  const { onClick: _ignored, ...rest } = attrs
  return rest
})
</script>
