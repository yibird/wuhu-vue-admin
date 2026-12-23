<template>
  <ConfigPanel
    :description="description"
    :icon="meta.icon"
    :title="panelTitle"
    @reset="reset"
    @save="save"
  >
    <a-form
      :label-col="{ flex: '136px' }"
      :model="form"
      :wrapper-col="{ flex: '1 1 0' }"
      layout="horizontal"
    >
      <div class="grid grid-cols-1 gap-x-16 md:grid-cols-2">
        <template v-if="meta.hasCredentials">
          <a-form-item label="区域" name="region">
            <a-input
              v-model:value="form.region"
              allow-clear
              :placeholder="meta.regionPlaceholder"
            />
          </a-form-item>
          <a-form-item label="Bucket" name="bucket">
            <a-input v-model:value="form.bucket" allow-clear />
          </a-form-item>
          <a-form-item :label="meta.accessKeyLabel" name="accessKeyId">
            <a-input v-model:value="form.accessKeyId" allow-clear />
          </a-form-item>
          <a-form-item :label="meta.secretKeyLabel" name="accessKeySecret">
            <a-input-password
              v-model:value="form.accessKeySecret"
              allow-clear
            />
          </a-form-item>
        </template>
        <a-form-item
          v-else
          extra="相对项目根目录，需保证进程对该目录有读写权限。"
          label="存储根目录"
          name="rootPath"
        >
          <a-input
            v-model:value="form.rootPath"
            allow-clear
            placeholder="storage/uploads"
          />
        </a-form-item>

        <a-form-item label="公开访问域名" name="publicDomain">
          <a-input
            v-model:value="form.publicDomain"
            allow-clear
            placeholder="https://cdn.example.com"
          />
        </a-form-item>
        <a-form-item label="文件路径前缀" name="pathPrefix">
          <a-input v-model:value="form.pathPrefix" allow-clear />
        </a-form-item>
      </div>

      <a-form-item
        v-if="meta.hasCredentials"
        extra="留空时按服务商默认地址拼接，自定义 Endpoint 需带协议头。"
        label="Endpoint"
        name="endpoint"
      >
        <a-input
          v-model:value="form.endpoint"
          allow-clear
          :placeholder="meta.endpointPlaceholder"
        />
      </a-form-item>
    </a-form>
  </ConfigPanel>
</template>

<script setup lang="ts">
import { STORAGE_PROVIDERS } from '../constants'
import { useSystemConfig } from '../hooks'
import ConfigPanel from './config-panel.vue'

interface OssConfigForm {
  region: string
  bucket: string
  accessKeyId: string
  accessKeySecret: string
  rootPath: string
  publicDomain: string
  pathPrefix: string
  endpoint: string
}

const props = defineProps<{
  /**
   * @desc 当前存储服务商标识,由菜单传入
   */
  provider: string
}>()

const meta = computed(
  () =>
    STORAGE_PROVIDERS.find((item) => item.key === props.provider) ??
    STORAGE_PROVIDERS[0]
)

const panelTitle = computed(() =>
  meta.value.hasCredentials ? `${meta.value.label}对象存储` : meta.value.label
)

const description = computed(() =>
  meta.value.hasCredentials
    ? `配置 ${meta.value.label} 的 Bucket、访问密钥与加速域名。`
    : '配置文件在服务器本地磁盘的存放目录与访问地址。'
)

const { form, save, reset } = useSystemConfig<OssConfigForm>({
  key: `storage:${props.provider}`,
  label: panelTitle.value,
  defaults: {
    region: '',
    bucket: '',
    accessKeyId: '',
    accessKeySecret: '',
    rootPath: 'storage/uploads',
    publicDomain: '',
    pathPrefix: 'uploads/',
    endpoint: '',
  },
})
</script>
