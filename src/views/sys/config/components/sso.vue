<template>
  <ConfigPanel
    :description="`配置 ${meta.label} 的 OAuth 单点登录参数与账号映射。`"
    :icon="meta.icon"
    :title="`${meta.label} 单点登录`"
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
        <a-form-item label="启用 SSO" name="enabled">
          <a-switch v-model:checked="form.enabled" />
        </a-form-item>
        <a-form-item label="用户名映射" name="usernameClaim">
          <a-input
            v-model:value="form.usernameClaim"
            allow-clear
            placeholder="用户信息中作为账号的字段"
          />
        </a-form-item>
        <a-form-item :label="meta.appIdLabel" name="appId">
          <a-input v-model:value="form.appId" allow-clear />
        </a-form-item>
        <a-form-item :label="meta.secretLabel" name="appSecret">
          <a-input-password v-model:value="form.appSecret" allow-clear />
        </a-form-item>
      </div>

      <a-form-item label="授权端点" name="authorizeUrl">
        <a-input
          v-model:value="form.authorizeUrl"
          allow-clear
          placeholder="https://idp.example.com/oauth2/authorize"
        />
      </a-form-item>
      <a-form-item label="Token 端点" name="tokenUrl">
        <a-input
          v-model:value="form.tokenUrl"
          allow-clear
          placeholder="https://idp.example.com/oauth2/token"
        />
      </a-form-item>
      <a-form-item label="用户信息端点" name="userInfoUrl">
        <a-input
          v-model:value="form.userInfoUrl"
          allow-clear
          placeholder="https://idp.example.com/oauth2/userinfo"
        />
      </a-form-item>
      <a-form-item
        extra="需与渠道后台登记的地址完全一致，否则回调会被拒绝。"
        label="回调地址"
        name="redirectUri"
      >
        <a-input v-model:value="form.redirectUri" allow-clear />
      </a-form-item>
      <a-form-item extra="输入后按回车确认。" label="Scope" name="scopes">
        <a-select
          v-model:value="form.scopes"
          allow-clear
          mode="tags"
          placeholder="例如：openid"
        />
      </a-form-item>

      <div class="grid grid-cols-1 gap-x-16 md:grid-cols-2">
        <a-form-item label="自动创建账号" name="autoCreateUser">
          <a-switch v-model:checked="form.autoCreateUser" />
        </a-form-item>
        <a-form-item label="默认角色" name="defaultRole">
          <a-select v-model:value="form.defaultRole" :options="ROLE_OPTIONS" />
        </a-form-item>
      </div>
    </a-form>
  </ConfigPanel>
</template>

<script setup lang="ts">
import { ROLE_OPTIONS, SSO_PROVIDERS } from '../constants'
import { useSystemConfig } from '../hooks'
import ConfigPanel from './config-panel.vue'

interface SsoConfigForm {
  enabled: boolean
  appId: string
  appSecret: string
  usernameClaim: string
  authorizeUrl: string
  tokenUrl: string
  userInfoUrl: string
  redirectUri: string
  scopes: string[]
  autoCreateUser: boolean
  defaultRole: string
}

const props = defineProps<{
  /**
   * @desc 当前接入渠道标识,由菜单传入
   */
  provider: string
}>()

const meta = computed(
  () =>
    SSO_PROVIDERS.find((item) => item.key === props.provider) ??
    SSO_PROVIDERS[0]
)

const { form, save, reset } = useSystemConfig<SsoConfigForm>({
  key: `sso:${props.provider}`,
  label: `${meta.value.label} 单点登录`,
  defaults: {
    enabled: false,
    appId: '',
    appSecret: '',
    usernameClaim: 'preferred_username',
    authorizeUrl: '',
    tokenUrl: '',
    userInfoUrl: '',
    redirectUri: `https://admin.example.com/sso/${props.provider}/callback`,
    scopes: ['openid', 'profile', 'email'],
    autoCreateUser: true,
    defaultRole: 'member',
  },
})
</script>
