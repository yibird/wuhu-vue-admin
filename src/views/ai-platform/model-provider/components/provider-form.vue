<template>
  <a-modal
    v-model:open="open"
    title="新增供应商"
    :width="560"
    :confirm-loading="submitting"
    destroy-on-hidden
    ok-text="保存"
    cancel-text="取消"
    @ok="handleSubmit"
  >
    <a-form
      ref="formRef"
      :model="form"
      :rules="rules"
      :layout="isNarrowScreen ? 'vertical' : 'horizontal'"
      :label-col="isNarrowScreen ? undefined : { span: 5 }"
      :wrapper-col="isNarrowScreen ? undefined : { span: 18 }"
    >
      <a-form-item label="供应商" name="providerKey">
        <a-select
          v-model:value="form.providerKey"
          :filter-option="filterProviderOption"
          :options="providerPresetOptions"
          placeholder="请选择 DeepSeek、Claude、GPT 或自定义供应商"
          show-search
          class="w-full"
          @change="handleProviderChange"
        >
          <template #optionRender="{ option }">
            <div class="flex min-w-0 items-center gap-8 py-2">
              <ProviderLogo :provider-key="option.data.value" :size="24" />
              <span class="min-w-0 flex-1 truncate text-main font-500">
                {{ option.data.label }}
              </span>
              <span class="shrink-0 text-xs text-tertiary">
                {{ option.data.subtitle }}
              </span>
            </div>
          </template>
          <template #labelRender="{ value }">
            <span class="inline-flex min-w-0 items-center gap-8">
              <ProviderLogo :provider-key="value" :size="20" />
              <span class="truncate text-main">
                {{ getProviderPreset(String(value)).label }}
              </span>
              <span class="shrink-0 text-xs text-tertiary">
                {{ getProviderPreset(String(value)).subtitle }}
              </span>
            </span>
          </template>
        </a-select>
      </a-form-item>

      <template v-if="isCustomProvider">
        <a-form-item label="供应商名称" name="name">
          <a-input
            v-model:value="form.name"
            :maxlength="40"
            allow-clear
            placeholder="请输入自定义供应商名称"
          />
        </a-form-item>

        <a-form-item label="供应商 Logo" name="logoUrl">
          <div class="flex items-start gap-12">
            <ProviderLogo
              provider-key="custom"
              :logo-url="form.logoUrl"
              :name="form.name"
              :size="48"
            />
            <div class="min-w-0 flex-1 flex flex-col gap-6">
              <div class="flex flex-wrap items-center gap-8">
                <a-upload
                  :accept="LOGO_ACCEPT"
                  :before-upload="handleLogoUpload"
                  :show-upload-list="false"
                >
                  <a-button size="small">
                    <template #icon>
                      <Icon name="i-lucide:upload" :size="14" />
                    </template>
                    上传图片
                  </a-button>
                </a-upload>
                <a-button
                  v-if="hasLogo"
                  size="small"
                  type="text"
                  danger
                  @click="clearLogo"
                >
                  移除
                </a-button>
                <span class="text-xs text-tertiary">
                  可选，PNG/JPG/WebP/SVG，≤ 2MB
                </span>
              </div>

              <div
                v-if="uploadedLogoName"
                class="h-32 flex items-center gap-6 rounded-6 b-1-muted bg-page px-10 text-xs text-secondary"
              >
                <Icon name="i-lucide:image" :size="14" class="shrink-0" />
                <span class="truncate">已选择：{{ uploadedLogoName }}</span>
              </div>
              <a-input
                v-else
                v-model:value="form.logoUrl"
                allow-clear
                placeholder="或输入图片 URL（https://...）"
              />
            </div>
          </div>
        </a-form-item>
      </template>

      <a-form-item label="调用协议" name="protocol">
        <a-select
          v-model:value="form.protocol"
          :options="protocolOptions"
          placeholder="请选择调用协议"
          class="w-full"
        />
      </a-form-item>
      <a-form-item label="API Endpoint" name="endpoint">
        <a-input
          v-model:value="form.endpoint"
          :placeholder="ENDPOINT_PLACEHOLDER"
        />
      </a-form-item>
      <a-form-item label="API Key" name="apiKey">
        <a-input-password
          v-model:value="form.apiKey"
          placeholder="请输入 API Key"
        />
      </a-form-item>
      <a-form-item label="描述" name="description">
        <a-textarea
          v-model:value="form.description"
          :maxlength="120"
          :rows="3"
          show-count
          placeholder="选填,用于说明该供应商的用途"
        />
      </a-form-item>
    </a-form>
  </a-modal>
</template>

<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import { message } from 'antdv-next'
import { Icon } from '@/components/icon'
import { isValidationError } from '@/utils/is'
import ProviderLogo from './provider-logo.vue'
import {
  ALLOWED_LOGO_MIME_TYPES,
  MAX_LOGO_FILE_SIZE,
  createProviderApi,
  getProviderPreset,
  isValidLogoUrl,
  matchesProviderPreset,
  protocolOptions,
  providerPresetOptions,
} from '../data'
import type { FormInstance, UploadProps } from 'antdv-next'
import type {
  ProviderPresetKey,
  ProviderPresetOption,
  ProviderProtocol,
} from '../types'

interface ProviderFormState {
  providerKey?: ProviderPresetKey
  name: string
  logoUrl: string
  protocol: ProviderProtocol
  endpoint: string
  apiKey: string
  description: string
}

const open = defineModel<boolean>('open', { required: true })

/** API Endpoint 输入框的占位示例 */
const ENDPOINT_PLACEHOLDER = 'https://api.example.com/v1'
const LOGO_ACCEPT =
  '.png,.jpg,.jpeg,.webp,.gif,.svg,image/png,image/jpeg,image/webp,image/gif,image/svg+xml'

const emits = defineEmits<{
  success: []
}>()

/**
 * 窄屏(移动端)下弹窗会被压缩到接近满屏宽,
 * 此时改用垂直布局,避免横向标签把输入框挤得过窄
 */
const isNarrowScreen = useMediaQuery('(max-width: 768px)')

const formRef = useTemplateRef<FormInstance>('formRef')
const submitting = shallowRef(false)
const uploadedLogoName = shallowRef('')

function createDefaultForm(): ProviderFormState {
  return {
    providerKey: undefined,
    name: '',
    logoUrl: '',
    protocol: 'openai-compatible',
    endpoint: '',
    apiKey: '',
    description: '',
  }
}

const form = reactive<ProviderFormState>(createDefaultForm())
const isCustomProvider = computed(() => form.providerKey === 'custom')
const hasLogo = computed(() => Boolean(form.logoUrl.trim()))

const rules = computed(() => ({
  providerKey: [{ required: true, message: '请选择供应商' }],
  name: isCustomProvider.value
    ? [
        { required: true, whitespace: true, message: '请输入供应商名称' },
        { min: 2, max: 40, message: '名称长度为 2-40 个字符' },
      ]
    : [],
  logoUrl: [
    {
      validator: (_rule: unknown, value: string) =>
        !value || isValidLogoUrl(value)
          ? Promise.resolve()
          : Promise.reject(new Error('请输入合法的 http(s) 图片地址')),
    },
  ],
  protocol: [{ required: true, message: '请选择调用协议' }],
  endpoint: [
    { required: true, whitespace: true, message: '请输入 API Endpoint' },
    { pattern: /^https?:\/\/.+/, message: '请输入合法的 http(s) 地址' },
  ],
  apiKey: [{ required: true, whitespace: true, message: '请输入 API Key' }],
}))

watch(open, (visible) => {
  if (!visible) return
  Object.assign(form, createDefaultForm())
  uploadedLogoName.value = ''
  formRef.value?.clearValidate()
})

function filterProviderOption(input: string, option?: ProviderPresetOption) {
  return option ? matchesProviderPreset(option, input) : false
}

function handleProviderChange(value: unknown) {
  const key = String(value) as ProviderPresetKey
  const preset = getProviderPreset(key)
  form.protocol = preset.protocol
  form.endpoint = preset.endpoint
  form.name = key === 'custom' ? '' : preset.label
  clearLogo()
  formRef.value?.clearValidate(['name', 'logoUrl', 'protocol', 'endpoint'])
}

function clearLogo() {
  form.logoUrl = ''
  uploadedLogoName.value = ''
  formRef.value?.clearValidate(['logoUrl'])
}

const handleLogoUpload: UploadProps['beforeUpload'] = (file) => {
  if (
    !ALLOWED_LOGO_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_LOGO_MIME_TYPES)[number]
    )
  ) {
    message.warning('仅支持 PNG、JPG、WebP、GIF、SVG 格式的图片')
    return false
  }
  if (file.size > MAX_LOGO_FILE_SIZE) {
    message.warning('Logo 图片不能超过 2MB')
    return false
  }

  const reader = new FileReader()
  reader.onload = () => {
    if (typeof reader.result !== 'string') return
    form.logoUrl = reader.result
    uploadedLogoName.value = file.name
    formRef.value?.clearValidate(['logoUrl'])
  }
  reader.onerror = () => {
    message.error('图片读取失败，请重试')
  }
  reader.readAsDataURL(file)
  return false
}

async function handleSubmit() {
  try {
    await formRef.value?.validate()
  } catch (error: unknown) {
    if (isValidationError(error)) return
    throw error
  }

  if (!form.providerKey) return

  submitting.value = true
  try {
    const preset = getProviderPreset(form.providerKey)
    await createProviderApi({
      providerKey: form.providerKey,
      name: isCustomProvider.value ? form.name.trim() : preset.label,
      logoUrl:
        isCustomProvider.value && form.logoUrl.trim()
          ? form.logoUrl.trim()
          : undefined,
      protocol: form.protocol,
      endpoint: form.endpoint.trim(),
      apiKey: form.apiKey,
      description: form.description.trim(),
    })
    message.success('供应商已添加')
    open.value = false
    emits('success')
  } finally {
    submitting.value = false
  }
}
</script>
