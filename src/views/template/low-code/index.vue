<template>
  <View :full="true" :padding="0" class="overflow-hidden bg-page">
    <div class="h-full min-h-0 flex flex-col">
      <DesignerHeader
        @open-ai="openAi"
        @open-data="dataOpen = true"
        @open-materials="materialsOpen = true"
        @open-source="sourceOpen = true"
        @open-preview="previewOpen = true"
        @open-versions="versionOpen = true"
        @open-publish="publishOpen = true"
      />

      <div
        class="min-h-0 flex-1 overflow-hidden p-8"
        :class="
          fullscreen
            ? 'grid grid-cols-1'
            : 'grid grid-cols-[auto_minmax(0,1fr)_324px] gap-8'
        "
      >
        <aside
          v-show="!fullscreen"
          class="min-h-0 overflow-hidden rounded-8 b-1-secondary bg-container"
        >
          <SidebarPanel
            @open-source="sourceOpen = true"
            @open-materials="materialsOpen = true"
          />
        </aside>

        <CanvasStage
          class="min-h-0 rounded-8 b-1-secondary bg-container"
          :space-pressed="spacePressed"
          :fullscreen="fullscreen"
          @toggle-fullscreen="fullscreen = !fullscreen"
          @open-ai="openAi"
        />

        <aside
          v-show="!fullscreen"
          class="min-h-0 overflow-hidden rounded-8 b-1-secondary bg-container"
        >
          <InspectorPanel v-model:mode="inspectorMode" />
        </aside>
      </div>
    </div>

    <Data :open="dataOpen" @close="dataOpen = false" />
    <MaterialCenter :open="materialsOpen" @close="materialsOpen = false" />
    <Source :open="sourceOpen" @close="sourceOpen = false" />
    <Preview :open="previewOpen" @close="previewOpen = false" />
    <Version :open="versionOpen" @close="versionOpen = false" />
    <Publish :open="publishOpen" @close="publishOpen = false" />
    <DragGhost />
  </View>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import {
  CanvasStage,
  Data,
  DesignerHeader,
  InspectorPanel,
  MaterialCenter,
  Preview,
  Publish,
  SidebarPanel,
  Source,
  Version,
} from './components'
import DragGhost from './components/canvas/drag-ghost.vue'
import { provideDesigner, useDesigner, useDesignerShortcuts } from './hooks'
import { usePageCustomCss } from './hooks/usePageCustomCss'
import { setupLowCodePlatform } from './core/setup'
import { setupWidgets } from './config'

setupWidgets()
setupLowCodePlatform()

const designer = useDesigner()
provideDesigner(designer)
usePageCustomCss(() => designer.activePageMeta.value.customCss, 'designer')

const fullscreen = shallowRef(false)
const inspectorMode = shallowRef<'settings' | 'ai'>('settings')
const dataOpen = shallowRef(false)
const materialsOpen = shallowRef(false)
const sourceOpen = shallowRef(false)
const previewOpen = shallowRef(false)
const versionOpen = shallowRef(false)
const publishOpen = shallowRef(false)

const overlayOpen = computed(
  () =>
    dataOpen.value ||
    materialsOpen.value ||
    sourceOpen.value ||
    previewOpen.value ||
    versionOpen.value ||
    publishOpen.value
)

function openAi() {
  fullscreen.value = false
  inspectorMode.value = 'ai'
}

const { spacePressed } = useDesignerShortcuts({
  designer,
  disabled: () => overlayOpen.value,
})

onMounted(() => {
  designer.runtime.refreshAutoQueries()
})

onBeforeUnmount(() => {
  designer.saveDraftNow()
  designer.runtime.dispose()
})
</script>
