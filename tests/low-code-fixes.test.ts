import assert from 'node:assert/strict'
import test from 'node:test'
import { resolveSafeExternalUrl, resolveSafeIframeSrc } from '@/utils/url/index'
import { cloneComponentTrees } from '@/views/template/low-code/core/schema/document'
import type {
  ComponentSchema,
  EventFlowNode,
} from '@/views/template/low-code/core/schema/types'
import { PAGE_SCENE_TEMPLATES } from '@/views/template/low-code/core/templates'

test('resolveSafeExternalUrl: allows safe schemes and single-slash relative paths while rejecting dangerous protocols', () => {
  assert.equal(
    resolveSafeExternalUrl('https://docs.marsview.com.cn/guide?a=1#top'),
    'https://docs.marsview.com.cn/guide?a=1#top'
  )
  assert.equal(
    resolveSafeExternalUrl('http://localhost:8080/report'),
    'http://localhost:8080/report'
  )
  assert.equal(
    resolveSafeExternalUrl('mailto:team@example.com'),
    'mailto:team@example.com'
  )
  assert.equal(
    resolveSafeExternalUrl('tel:+8613800138000'),
    'tel:+8613800138000'
  )
  assert.equal(
    resolveSafeExternalUrl('/orders?id=42#detail'),
    '/orders?id=42#detail'
  )

  for (const unsafe of [
    '',
    '   ',
    'https://',
    'javascript:alert(1)',
    '  JaVaScRiPt:alert(1)',
    'java\tscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    '//evil.example.com/phish',
    '/\\evil.example.com',
    'https://user:pass@example.com/',
    'not-a-valid-url',
  ]) {
    assert.equal(
      resolveSafeExternalUrl(unsafe),
      null,
      `Expected unsafe external URL to be rejected: ${JSON.stringify(unsafe)}`
    )
  }
})

test('resolveSafeIframeSrc: allows only http/https URLs without credentials', () => {
  assert.equal(
    resolveSafeIframeSrc('https://docs.marsview.com.cn/'),
    'https://docs.marsview.com.cn/'
  )
  assert.equal(
    resolveSafeIframeSrc('http://127.0.0.1:3000/embed'),
    'http://127.0.0.1:3000/embed'
  )

  for (const unsafe of [
    '',
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'blob:https://example.com/123',
    'vbscript:msgbox(1)',
    'mailto:a@b.com',
    '/internal/same-origin',
    'https://user:pass@docs.marsview.com.cn/',
  ]) {
    assert.equal(
      resolveSafeIframeSrc(unsafe),
      null,
      `Expected unsafe iframe src to be rejected: ${JSON.stringify(unsafe)}`
    )
  }
})

test('cloneComponentTrees: remaps cross-root componentMethod targets and page onLoad flows', () => {
  let seq = 0
  const idFactory = (type: string) => {
    seq += 1
    return `${type.toLowerCase()}-cloned-${seq}`
  }

  const trees: ComponentSchema[] = [
    {
      id: 'root-flex',
      type: 'Flex',
      children: [
        {
          id: 'open-btn',
          type: 'Button',
          events: [
            {
              name: 'click',
              actions: [],
              flow: [
                {
                  id: 'step-open',
                  type: 'componentMethod',
                  config: { targetNodeId: 'sibling-modal', method: 'open' },
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'sibling-modal',
      type: 'Modal',
      children: [
        {
          id: 'modal-form',
          type: 'Form',
        },
      ],
    },
  ]

  const pageOnLoad: EventFlowNode[] = [
    {
      id: 'onload-cond',
      type: 'condition',
      config: { expression: 'true' },
      trueBranch: [
        {
          id: 'onload-fill',
          type: 'componentMethod',
          config: { targetNodeId: 'modal-form', method: 'resetFields' },
        },
      ],
    },
  ]

  const cloned = cloneComponentTrees(trees, {
    idFactory,
    extraFlows: [pageOnLoad],
  })

  const clonedBtn = cloned[0]?.children?.[0]
  const clonedModal = cloned[1]
  const clonedForm = cloned[1]?.children?.[0]

  assert.ok(clonedModal && clonedModal.id !== 'sibling-modal')
  assert.ok(clonedForm && clonedForm.id !== 'modal-form')
  assert.equal(
    clonedBtn?.events?.[0]?.flow?.[0]?.config?.targetNodeId,
    clonedModal.id
  )
  assert.equal(
    pageOnLoad[0]?.trueBranch?.[0]?.config?.targetNodeId,
    clonedForm.id
  )
})

test('mars-crud template: resets form on create and opens modal before setFieldsValue on edit', () => {
  const crud = PAGE_SCENE_TEMPLATES.find((tpl) => tpl.id === 'mars-crud')
  assert.ok(crud)
  const plan = crud.build()
  const root = plan.components[0]
  const card = root?.children?.[1]
  const table = card?.children?.[0]
  assert.equal(table?.id, 'tpl-crud-table')

  const createEvent = table?.events?.find((ev) => ev.name === 'create')
  const createMethods = (createEvent?.flow ?? []).map((step) => ({
    target: step.config?.targetNodeId,
    method: step.config?.method,
  }))
  assert.deepEqual(createMethods, [
    { target: 'tpl-crud-modal', method: 'open' },
    { target: 'tpl-crud-form', method: 'resetFields' },
  ])

  const rowAction = table?.events?.find((ev) => ev.name === 'rowAction')
  const editSteps = rowAction?.flow?.[0]?.falseBranch ?? []
  const openIdx = editSteps.findIndex(
    (s) =>
      s.config?.targetNodeId === 'tpl-crud-modal' && s.config?.method === 'open'
  )
  const fillIdx = editSteps.findIndex(
    (s) =>
      s.config?.targetNodeId === 'tpl-crud-form' &&
      s.config?.method === 'setFieldsValue'
  )
  assert.ok(openIdx >= 0 && fillIdx > openIdx)
})
