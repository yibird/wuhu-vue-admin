<template>
  <ConfigPanel
    :description="`通过 ${meta.label} 群机器人推送系统通知与告警。`"
    :icon="meta.icon"
    :title="`${meta.label}通知`"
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
        <a-form-item label="启用通知" name="enabled">
          <a-switch v-model:checked="form.enabled" />
        </a-form-item>
        <a-form-item :label="meta.mentionLabel" name="mentions">
          <a-select
            v-model:value="form.mentions"
            allow-clear
            mode="tags"
            placeholder="输入后按回车确认"
          />
        </a-form-item>
      </div>

      <a-form-item
        extra="在群聊中添加机器人后获取，泄露后请及时重置。"
        label="Webhook 地址"
        name="webhook"
      >
        <a-input
          v-model:value="form.webhook"
          allow-clear
          placeholder="https://example.com/robot/send?access_token=..."
        />
      </a-form-item>

      <a-form-item
        v-if="meta.hasSecret"
        extra="开启加签校验后，发送消息需要携带签名。"
        :label="meta.secretLabel"
        name="secret"
      >
        <a-input-password v-model:value="form.secret" allow-clear />
      </a-form-item>

      <a-form-item label="消息前缀" name="prefix">
        <a-input
          v-model:value="form.prefix"
          allow-clear
          placeholder="例如：[Wuhu Admin]"
        />
      </a-form-item>
    </a-form>
  </ConfigPanel>
</template>

<script setup lang="ts">
import { NOTIFY_CHANNELS } from '../constants'
import { useSystemConfig } from '../hooks'
import ConfigPanel from './config-panel.vue'

interface NotifyConfigForm {
  enabled: boolean
  webhook: string
  secret: string
  mentions: string[]
  prefix: string
}

const props = defineProps<{
  /**
   * @desc 当前通知渠道标识,由菜单传入
   */
  provider: string
}>()

const meta = computed(
  () =>
    NOTIFY_CHANNELS.find((item) => item.key === props.provider) ??
    NOTIFY_CHANNELS[0]
)

const { form, save, reset } = useSystemConfig<NotifyConfigForm>({
  key: `notify:${props.provider}`,
  label: `${meta.value.label}通知`,
  defaults: {
    enabled: false,
    webhook: '',
    secret: '',
    mentions: [],
    prefix: '[Wuhu Admin]',
  },
})
</script>
