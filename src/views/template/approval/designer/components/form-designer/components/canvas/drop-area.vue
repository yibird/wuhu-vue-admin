<template>
  <div ref="surfaceRef">
    <slot />
  </div>
</template>

<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { useDroppable } from '@dnd-kit/vue'
import { rootCollisionDetector } from '../../dnd'
import type { FormDndDropData } from '../../dnd'

const surfaceRef = useTemplateRef<HTMLElement>('surfaceRef')

useDroppable<FormDndDropData>({
  id: 'form-canvas-root',
  type: 'canvas-root',
  element: surfaceRef,
  collisionDetector: () => rootCollisionDetector,
  data: { kind: 'root' },
})
</script>
