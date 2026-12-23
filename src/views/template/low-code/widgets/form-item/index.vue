<template>
  <a-form-item
    v-bind="$attrs"
    :label="label || undefined"
    :name="name"
    :required="required"
    :help="help || undefined"
    :extra="extra || undefined"
    :validate-status="validateStatus"
    :rules="rules as never"
  >
    <slot />
  </a-form-item>
</template>

<script setup lang="ts">
defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<{
    label?: string
    name?: string | number
    required?: boolean
    help?: string
    extra?: string
    validateStatus?: 'success' | 'warning' | 'error' | 'validating'
    rules?: unknown[]
  }>(),
  {
    label: '',
    name: undefined,
    required: false,
    help: '',
    extra: '',
    validateStatus: undefined,
    rules: undefined,
  }
)
</script>
