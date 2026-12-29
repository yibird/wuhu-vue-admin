<template>
  <a-layout-footer
    v-if="footer.show"
    class="p-0!"
    :class="
      footer.fixed
        ? 'sticky bottom-0 z-10 border-0 b-t-1-muted bg-container'
        : ''
    "
  >
    <div
      v-if="copyright.show"
      class="py-8 flex flex-wrap items-center justify-center text-xs text-regular"
    >
      <a
        v-if="safeIcpUrl"
        :href="safeIcpUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="mx-6 hover:text-theme"
      >
        {{ copyright.icpNo }}
      </a>
      <span v-else-if="copyright.icpNo" class="mx-6">{{
        copyright.icpNo
      }}</span>
      <span>Copyright © {{ copyright.date }}</span>
      <a
        v-if="safeCompanyUrl"
        :href="safeCompanyUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="mx-6 hover:text-theme"
      >
        {{ copyright.companyName }}
      </a>
      <span v-else-if="copyright.companyName" class="mx-6">
        {{ copyright.companyName }}
      </span>
    </div>
  </a-layout-footer>
</template>
<script lang="ts" setup>
import { useAppStore } from '@/store'
import { resolveSafeExternalUrl } from '@/utils/url'

const { footer, copyright } = useAppStore()
const safeIcpUrl = computed(() =>
  resolveSafeExternalUrl(copyright.value.icpUrl)
)
const safeCompanyUrl = computed(() =>
  resolveSafeExternalUrl(copyright.value.companyUrl)
)
</script>
