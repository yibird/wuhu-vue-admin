import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createProviderApi,
  getProviderPageListApi,
  getProviderPreset,
  isValidLogoUrl,
  matchesProviderPreset,
  providerPresetOptions,
} from '@/views/ai-platform/model-provider/data'

test('providerPresetOptions 包含 DeepSeek、Claude(Anthropic)、GPT(OpenAI) 与自定义供应商', () => {
  const keys = providerPresetOptions.map((item) => item.value)
  assert.ok(keys.includes('deepseek'))
  assert.ok(keys.includes('anthropic'))
  assert.ok(keys.includes('openai'))
  assert.ok(keys.includes('google'))
  assert.ok(keys.includes('custom'))

  assert.ok(matchesProviderPreset(getProviderPreset('anthropic'), 'claude'))
  assert.ok(matchesProviderPreset(getProviderPreset('openai'), 'GPT'))
  assert.ok(matchesProviderPreset(getProviderPreset('deepseek'), 'deepseek'))
  assert.ok(matchesProviderPreset(getProviderPreset('custom'), '自定义'))
  assert.equal(
    matchesProviderPreset(getProviderPreset('openai'), 'kimi'),
    false
  )
})

test('isValidLogoUrl 仅放行空值、http(s) 与安全图片 Data URL', () => {
  assert.equal(isValidLogoUrl(''), true)
  assert.equal(isValidLogoUrl('https://example.com/logo.png'), true)
  assert.equal(isValidLogoUrl('http://localhost:8080/logo.svg'), true)
  assert.equal(isValidLogoUrl('data:image/png;base64,iVBORw0KGgo='), true)
  assert.equal(
    isValidLogoUrl('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='),
    true
  )
  assert.equal(isValidLogoUrl('javascript:alert(1)'), false)
  assert.equal(isValidLogoUrl('data:text/html;base64,PHNjcmlwdD4='), false)
  assert.equal(isValidLogoUrl('not-a-url'), false)
})

test('createProviderApi 预设供应商强制使用预设名且不保存自定义 logo，自定义供应商保存名称与可选 logo', async () => {
  const presetResult = await createProviderApi({
    providerKey: 'anthropic',
    name: '被忽略的自定义名',
    logoUrl: 'https://example.com/ignored.png',
    protocol: 'anthropic',
    endpoint: 'https://api.anthropic.com/v1',
    apiKey: 'sk-ant-1234',
    description: 'Claude 测试',
  })

  assert.equal(presetResult.data.providerKey, 'anthropic')
  assert.equal(presetResult.data.name, 'Anthropic')
  assert.equal(presetResult.data.logoUrl, undefined)

  const customWithLogo = await createProviderApi({
    providerKey: 'custom',
    name: '  企业私有网关  ',
    logoUrl: '  https://example.com/company-logo.png  ',
    protocol: 'openai-compatible',
    endpoint: 'https://llm.example.com/v1',
    apiKey: 'sk-gw-5678',
    description: '内网模型',
  })

  assert.equal(customWithLogo.data.providerKey, 'custom')
  assert.equal(customWithLogo.data.name, '企业私有网关')
  assert.equal(
    customWithLogo.data.logoUrl,
    'https://example.com/company-logo.png'
  )

  const customWithoutLogo = await createProviderApi({
    providerKey: 'custom',
    name: '备用聚合',
    logoUrl: '   ',
    protocol: 'openai-compatible',
    endpoint: 'https://backup.example.com/v1',
    apiKey: 'sk-bak-9999',
    description: '',
  })

  assert.equal(customWithoutLogo.data.logoUrl, undefined)

  const page = await getProviderPageListApi({
    current: 1,
    pageSize: 10,
    keyword: '企业私有网关',
  })
  assert.equal(
    page.data.list[0]?.logoUrl,
    'https://example.com/company-logo.png'
  )
})
