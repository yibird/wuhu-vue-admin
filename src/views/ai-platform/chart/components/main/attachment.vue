<template>
  <a-popover
    v-model:open="open"
    :arrow="false"
    placement="topLeft"
    :trigger="['click']"
    :styles="popoverStyles"
  >
    <button
      type="button"
      data-agent-attachment-trigger
      class="size-32 inline-flex items-center justify-center rounded-6 b-1-transparent bg-transparent text-regular cursor-pointer transition-colors hover:(border-muted bg-hover text-main) disabled:(cursor-not-allowed text-disabled)"
      :class="open ? 'border-muted bg-hover text-main' : ''"
      title="添加附件"
      aria-label="添加附件"
      :disabled="disabled"
    >
      <Icon name="i-lucide:paperclip" :size="18" />
    </button>

    <template #content>
      <div class="w-152 flex flex-col gap-2 bg-container p-6">
        <button
          type="button"
          class="h-34 w-full flex items-center gap-9 rounded-7 border-0 bg-transparent px-10 text-left text-13px text-main cursor-pointer transition-colors hover:bg-hover"
          @click="openFilePicker"
        >
          <Icon
            name="i-lucide:file"
            :size="16"
            class="shrink-0 text-secondary"
          />
          <span>文件...</span>
        </button>

        <button
          type="button"
          class="h-34 w-full flex items-center gap-9 rounded-7 border-0 bg-transparent px-10 text-left text-13px text-main cursor-pointer transition-colors hover:bg-hover"
          @click="openFolderPicker"
        >
          <Icon
            name="i-lucide:folder"
            :size="16"
            class="shrink-0 text-secondary"
          />
          <span>文件夹...</span>
        </button>
      </div>
    </template>
  </a-popover>

  <input
    ref="fileInput"
    class="hidden"
    multiple
    type="file"
    @change="handleFileChange"
  />
  <input
    ref="folderInput"
    class="hidden"
    directory
    multiple
    type="file"
    webkitdirectory
    @change="handleFileChange"
  />
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    disabled?: boolean
  }>(),
  {
    disabled: false,
  }
)

const emits = defineEmits<{
  select: [files: File[]]
}>()

const open = shallowRef(false)
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const folderInput = useTemplateRef<HTMLInputElement>('folderInput')

const popoverStyles = {
  container: {
    padding: 0,
    borderRadius: '10px',
    overflow: 'hidden',
  },
}

function openFilePicker() {
  open.value = false
  fileInput.value?.click()
}

function openFolderPicker() {
  open.value = false
  folderInput.value?.click()
}

function handleFileChange(event: Event) {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) return

  const files = Array.from(target.files ?? [])
  if (files.length) {
    emits('select', files)
  }
  target.value = ''
}
</script>
