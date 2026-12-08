import test from 'node:test'
import assert from 'node:assert/strict'
import { parseRenderSpec } from '../src/views/ai-platform/chart/json-render/spec.ts'
import { SYSTEM_PROMPT } from '../src/views/ai-platform/chart/json-render/system-prompt.ts'
import {
  catalog,
  CHART_TYPES,
} from '../src/views/ai-platform/chart/json-render/catalog.ts'

test('parseRenderSpec: validates valid spec and applies arktype defaults', () => {
  const raw = JSON.stringify({
    root: 'main',
    elements: {
      main: {
        type: 'Card',
        props: { title: '概览' },
        children: ['grid-1'],
      },
      'grid-1': {
        type: 'Grid',
        props: {},
        children: ['heading-1', 'chart-1', 'btn-1'],
      },
      'heading-1': {
        type: 'Heading',
        props: { text: '部门统计' },
        children: [],
      },
      'chart-1': {
        type: 'Chart',
        props: {
          type: 'bar',
          rows: [
            { label: '研发', value: 42 },
            { label: '市场', value: 18 },
          ],
        },
        children: [],
      },
      'btn-1': {
        type: 'Button',
        props: { label: '追问' },
        on: {
          press: {
            action: 'ask',
            params: { prompt: '展开研发人员分布' },
          },
        },
        children: [],
      },
    },
  })

  const result = parseRenderSpec(raw)
  assert.equal(result.error, undefined)
  assert.ok(result.spec)

  assert.equal(result.spec.elements['grid-1'].props.columns, 2)
  assert.equal(result.spec.elements['grid-1'].props.gap, 12)
  assert.equal(result.spec.elements['heading-1'].props.level, 2)
  assert.equal(result.spec.elements['chart-1'].props.height, 260)
})

test('parseRenderSpec: supports interactive Tabs, Checklist, Alert, Badge, Progress, Stack', () => {
  const raw = JSON.stringify({
    root: 'root-card',
    state: { tab: 'overview' },
    elements: {
      'root-card': {
        type: 'Card',
        props: { title: '互动看板', badge: 'Live' },
        children: ['tabs-1', 'alert-1', 'progress-1', 'checklist-1', 'stack-1'],
      },
      'tabs-1': {
        type: 'Tabs',
        props: {
          value: { $bindState: '/tab' },
          options: [
            { label: '总览', value: 'overview' },
            { label: '明细', value: 'detail' },
          ],
        },
        children: [],
      },
      'alert-1': {
        type: 'Alert',
        props: {
          title: '异常提醒',
          description: '华东转化回落',
          tone: 'warning',
        },
        children: [],
      },
      'progress-1': {
        type: 'Progress',
        props: { label: '季度目标达成率', value: 78, tone: 'primary' },
        children: [],
      },
      'checklist-1': {
        type: 'Checklist',
        props: {
          title: '动作清单',
          items: [{ title: '核对归因口径', priority: 'high', checked: true }],
        },
        children: [],
      },
      'stack-1': {
        type: 'Stack',
        props: { direction: 'row', wrap: true },
        children: ['badge-1'],
      },
      'badge-1': {
        type: 'Badge',
        props: { label: '进行中', tone: 'success' },
        children: [],
      },
    },
  })

  const result = parseRenderSpec(raw)
  assert.equal(result.error, undefined)
  assert.ok(result.spec)
  assert.equal(result.spec.elements['stack-1'].props.gap, 10)
})

test('parseRenderSpec: rejects unknown components, invalid props, and invalid action params', () => {
  const unknownComponent = parseRenderSpec(
    JSON.stringify({
      root: 'a',
      elements: { a: { type: 'UnknownWidget', props: {}, children: [] } },
    })
  )
  assert.match(unknownComponent.error ?? '', /未知组件类型/)

  const invalidGridColumns = parseRenderSpec(
    JSON.stringify({
      root: 'g',
      elements: { g: { type: 'Grid', props: { columns: 5 }, children: [] } },
    })
  )
  assert.ok(invalidGridColumns.error)

  const invalidChartType = parseRenderSpec(
    JSON.stringify({
      root: 'c',
      elements: {
        c: {
          type: 'Chart',
          props: { type: 'invalid-chart', rows: [] },
          children: [],
        },
      },
    })
  )
  assert.ok(invalidChartType.error)

  const invalidAskAction = parseRenderSpec(
    JSON.stringify({
      root: 'b',
      elements: {
        b: {
          type: 'Button',
          props: { label: 'Go' },
          on: { press: { action: 'ask', params: {} } },
          children: [],
        },
      },
    })
  )
  assert.ok(invalidAskAction.error)
})

test('parseRenderSpec: accepts dynamic expressions while still validating static sibling props', () => {
  const validDynamic = parseRenderSpec(
    JSON.stringify({
      root: 's',
      elements: {
        s: {
          type: 'Stat',
          props: {
            label: '营收',
            value: { $state: '/revenue' },
            formatter: 'currency',
          },
          children: [],
        },
      },
    })
  )
  assert.equal(validDynamic.error, undefined)
  assert.ok(validDynamic.spec)

  const badSiblingWithDynamic = parseRenderSpec(
    JSON.stringify({
      root: 's',
      elements: {
        s: {
          type: 'Stat',
          props: {
            label: 123,
            value: { $state: '/revenue' },
          },
          children: [],
        },
      },
    })
  )
  assert.ok(badSiblingWithDynamic.error)
})

test('SYSTEM_PROMPT: documents all catalog components, chart types, and ask action', () => {
  const componentNames = Object.keys(catalog.components)
  assert.match(
    SYSTEM_PROMPT,
    new RegExp(`AVAILABLE COMPONENTS \\(${componentNames.length}\\):`)
  )
  for (const name of componentNames) {
    assert.match(SYSTEM_PROMPT, new RegExp(`- ${name}:`))
  }
  for (const chartType of CHART_TYPES) {
    assert.ok(
      SYSTEM_PROMPT.includes(`"${chartType}"`),
      `missing chart type ${chartType} in SYSTEM_PROMPT`
    )
  }
  assert.match(SYSTEM_PROMPT, /- ask:/)
})
