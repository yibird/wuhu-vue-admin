<template>
  <div>
    <a-divider>版权</a-divider>
    <ConfigItem title="启用版权">
      <a-switch v-model:checked="copyright.show" :disabled="!footer.show" />
    </ConfigItem>
    <ConfigItem
      v-for="field in copyrightFields"
      :key="field.key"
      :title="field.title"
    >
      <a-input
        v-model:value="copyright[field.key]"
        :disabled="isFieldsDisabled"
        :placeholder="field.placeholder"
        class="max-w-200"
      />
    </ConfigItem>
  </div>
</template>
<script lang="ts" setup>
import { useAppStore } from '@/store'
import { ConfigItem } from '../components'

const copyrightFields = [
  { key: 'companyName', title: '公司名称', placeholder: '请输入公司名称' },
  { key: 'companyUrl', title: '公司主页', placeholder: '请输入公司主页' },
  { key: 'date', title: '日期', placeholder: '请输入日期' },
  { key: 'icpNo', title: 'ICP 备案号', placeholder: '请输入ICP备案号' },
  { key: 'icpUrl', title: 'ICP 网站链接', placeholder: '请输入ICP网站链接' },
] as const

const { footer, copyright } = useAppStore()
const isFieldsDisabled = computed(
  () => !footer.value.show || !copyright.value.show
)
</script>
