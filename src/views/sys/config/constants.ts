/**
 * 可选角色
 *
 * 登录配置与 SSO 配置共用，避免两处默认角色列表出现偏差。
 */
export const ROLE_OPTIONS = [
  { label: '普通成员', value: 'member' },
  { label: '访客', value: 'guest' },
  { label: '运营人员', value: 'operator' },
]

/**
 * SSO 接入渠道
 */
export interface SsoProviderMeta {
  /**
   * @desc 渠道标识,同时作为配置存储键与面板入参
   */
  key: string
  /**
   * @desc 渠道名称
   */
  label: string
  /**
   * @desc 渠道图标
   */
  icon: string
  /**
   * @desc 应用 ID 字段的标签,各渠道叫法不同
   */
  appIdLabel: string
  /**
   * @desc 应用密钥字段的标签,各渠道叫法不同
   */
  secretLabel: string
}

/**
 * SSO 接入渠道清单
 */
export const SSO_PROVIDERS: SsoProviderMeta[] = [
  {
    key: 'feishu',
    label: '飞书',
    icon: 'i-lucide:message-square',
    appIdLabel: 'App ID',
    secretLabel: 'App Secret',
  },
  {
    key: 'wecom',
    label: '企业微信',
    icon: 'i-lucide:building',
    appIdLabel: 'CorpID',
    secretLabel: '应用 Secret',
  },
  {
    key: 'wechat',
    label: '微信',
    icon: 'i-lucide:message-circle',
    appIdLabel: 'AppID',
    secretLabel: 'AppSecret',
  },
  {
    key: 'github',
    label: 'GitHub',
    icon: 'i-lucide:github',
    appIdLabel: 'Client ID',
    secretLabel: 'Client Secret',
  },
  {
    key: 'qq',
    label: 'QQ',
    icon: 'i-lucide:message-square-more',
    appIdLabel: 'APP ID',
    secretLabel: 'APP Key',
  },
]

/**
 * 群机器人通知渠道
 */
export interface NotifyChannelMeta {
  /**
   * @desc 渠道标识,同时作为配置存储键与面板入参
   */
  key: string
  /**
   * @desc 渠道名称
   */
  label: string
  /**
   * @desc 渠道图标
   */
  icon: string
  /**
   * @desc 是否需要加签校验,企业微信群机器人仅凭 Webhook 即可
   */
  hasSecret: boolean
  /**
   * @desc 密钥字段的标签
   */
  secretLabel: string
  /**
   * @desc 提醒对象字段的标签
   */
  mentionLabel: string
}

/**
 * 群机器人通知渠道清单
 */
export const NOTIFY_CHANNELS: NotifyChannelMeta[] = [
  {
    key: 'dingtalk',
    label: '钉钉',
    icon: 'i-lucide:message-square-code',
    hasSecret: true,
    secretLabel: '加签密钥',
    mentionLabel: '@手机号',
  },
  {
    key: 'feishu',
    label: '飞书',
    icon: 'i-lucide:message-square',
    hasSecret: true,
    secretLabel: '签名校验密钥',
    mentionLabel: '@成员 ID',
  },
  {
    key: 'wecom',
    label: '企业微信',
    icon: 'i-lucide:building',
    hasSecret: false,
    secretLabel: '加签密钥',
    mentionLabel: '@手机号',
  },
]

/**
 * 对象存储服务商
 */
export interface StorageProviderMeta {
  /**
   * @desc 服务商标识,同时作为配置存储键与面板入参
   */
  key: string
  /**
   * @desc 服务商名称
   */
  label: string
  /**
   * @desc 服务商图标
   */
  icon: string
  /**
   * @desc 是否需要访问密钥,本地存储走服务端文件系统,不需要
   */
  hasCredentials: boolean
  /**
   * @desc 访问密钥 ID 字段的标签
   */
  accessKeyLabel: string
  /**
   * @desc 访问密钥字段的标签
   */
  secretKeyLabel: string
  /**
   * @desc Endpoint 输入框的占位示例
   */
  endpointPlaceholder: string
  /**
   * @desc 区域输入框的占位示例
   */
  regionPlaceholder: string
}

/**
 * 对象存储服务商清单
 */
export const STORAGE_PROVIDERS: StorageProviderMeta[] = [
  {
    key: 'local',
    label: '本地存储',
    icon: 'i-lucide:hard-drive',
    hasCredentials: false,
    accessKeyLabel: 'AccessKey ID',
    secretKeyLabel: 'AccessKey Secret',
    endpointPlaceholder: '',
    regionPlaceholder: '',
  },
  {
    key: 'aliyun',
    label: '阿里云',
    icon: 'i-lucide:cloud',
    hasCredentials: true,
    accessKeyLabel: 'AccessKey ID',
    secretKeyLabel: 'AccessKey Secret',
    endpointPlaceholder: 'https://oss-cn-hangzhou.aliyuncs.com',
    regionPlaceholder: '例如：cn-hangzhou',
  },
  {
    key: 'tencent',
    label: '腾讯云',
    icon: 'i-lucide:cloud-cog',
    hasCredentials: true,
    accessKeyLabel: 'SecretId',
    secretKeyLabel: 'SecretKey',
    endpointPlaceholder: 'https://cos.ap-guangzhou.myqcloud.com',
    regionPlaceholder: '例如：ap-guangzhou',
  },
  {
    key: 'qiniu',
    label: '七牛云',
    icon: 'i-lucide:cloud-upload',
    hasCredentials: true,
    accessKeyLabel: 'AccessKey',
    secretKeyLabel: 'SecretKey',
    endpointPlaceholder: 'https://upload-z2.qiniup.com',
    regionPlaceholder: '例如：华东-浙江',
  },
  {
    key: 'volcengine',
    label: '火山引擎',
    icon: 'i-lucide:cloud-lightning',
    hasCredentials: true,
    accessKeyLabel: 'Access Key ID',
    secretKeyLabel: 'Secret Access Key',
    endpointPlaceholder: 'https://tos-cn-beijing.volces.com',
    regionPlaceholder: '例如：cn-beijing',
  },
  {
    key: 'huawei',
    label: '华为云',
    icon: 'i-lucide:cloud-drizzle',
    hasCredentials: true,
    accessKeyLabel: 'Access Key ID',
    secretKeyLabel: 'Secret Access Key',
    endpointPlaceholder: 'https://obs.cn-north-4.myhuaweicloud.com',
    regionPlaceholder: '例如：cn-north-4',
  },
  {
    key: 'aws',
    label: 'AWS S3',
    icon: 'i-lucide:cloud-snow',
    hasCredentials: true,
    accessKeyLabel: 'Access Key ID',
    secretKeyLabel: 'Secret Access Key',
    endpointPlaceholder: 'https://s3.us-east-1.amazonaws.com',
    regionPlaceholder: '例如：us-east-1',
  },
  {
    key: 'minio',
    label: 'MinIO',
    icon: 'i-lucide:server',
    hasCredentials: true,
    accessKeyLabel: 'Access Key',
    secretKeyLabel: 'Secret Key',
    endpointPlaceholder: 'https://minio.example.com',
    regionPlaceholder: '例如：us-east-1',
  },
]
