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
            : 'grid grid-cols-[260px_minmax(0,1fr)_316px] gap-8'
        "
      >
        <aside
          v-show="!fullscreen"
          class="min-h-0 overflow-hidden rounded-8 b-1-secondary bg-container"
        >
          <SidebarPanel />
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

    <DataDrawer :open="dataOpen" @close="dataOpen = false" />
    <MaterialCenterDrawer
      :open="materialsOpen"
      @close="materialsOpen = false"
    />
    <SourceModal :open="sourceOpen" @close="sourceOpen = false" />
    <PreviewModal :open="previewOpen" @close="previewOpen = false" />
    <VersionModal :open="versionOpen" @close="versionOpen = false" />
    <PublishModal :open="publishOpen" @close="publishOpen = false" />
  </View>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import {
  CanvasStage,
  DataDrawer,
  DesignerHeader,
  InspectorPanel,
  MaterialCenterDrawer,
  PreviewModal,
  PublishModal,
  SidebarPanel,
  SourceModal,
  VersionModal,
} from './components'
import { provideDesigner, useDesigner, useDesignerShortcuts } from './hooks'
import { setupLowCodePlatform } from './core/setup'

setupLowCodePlatform()

const designer = useDesigner()
provideDesigner(designer)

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
