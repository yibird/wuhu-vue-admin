<template>
  <header
    v-if="hasHeader"
    class="flex flex-wrap items-start justify-between gap-12 b-b-1-muted px-14 py-12"
  >
    <Title>
      <template v-if="$slots.headerLeft" #headerLeft>
        <slot name="headerLeft" />
      </template>
    </Title>

    <Toolbar>
      <template v-if="$slots.headerRight" #extra>
        <slot name="headerRight" />
      </template>
    </Toolbar>
  </header>
</template>

<script lang="ts" setup>
import Title from './title.vue'
import Toolbar from './toolbar/index.vue'
import { useContext } from '../../context'

const {
  title,
  description,
  showSetting,
  showRefresh,
  showColumnSetting,
  showFilter,
  showExport,
  showFullscreen,
} = useContext()

const slots = useSlots()

const hasHeader = computed(() =>
  Boolean(
    title.value ||
    description.value ||
    showSetting.value ||
    showRefresh.value ||
    showColumnSetting.value ||
    showFilter.value ||
    showExport.value ||
    showFullscreen.value ||
    slots.headerLeft ||
    slots.headerRight
  )
)
</script>
