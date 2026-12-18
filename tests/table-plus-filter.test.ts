import assert from 'node:assert/strict'
import test from 'node:test'
import {
  MAX_FILTER_CONDITIONS,
  collectDistinctFilterOptions,
  createNextFilterCondition,
  filterTableRows,
  getDefaultOperatorForType,
  getFilterOperatorLabel,
  getMaxFilterConditionCount,
  getRecordFieldValue,
  inferFilterFieldType,
  isEffectiveFilterCondition,
  sanitizeFilterConditions,
} from '@/components/table-plus/src/filter'
import type {
  TablePlusFilterCondition,
  TablePlusFilterFieldMeta,
} from '@/components/table-plus/src/types'

interface SampleRow extends Record<string, unknown> {
  id: number
  name: string
  status: string | null
  progress: number | null
  updatedAt: string
  meta?: {
    owner?: string
  }
}

const sampleRows: SampleRow[] = [
  {
    id: 1,
    name: '低代码设计器',
    status: '进行中',
    progress: 72,
    updatedAt: '2026-11-28 10:20',
    meta: { owner: '高圆圆' },
  },
  {
    id: 2,
    name: '审批流引擎',
    status: '已完成',
    progress: 100,
    updatedAt: '2026-11-26 18:04',
    meta: { owner: '林更新' },
  },
  {
    id: 3,
    name: '经营分析看板',
    status: '风险',
    progress: 38,
    updatedAt: '2026-11-25 09:12',
    meta: { owner: '周星驰' },
  },
  {
    id: 4,
    name: 'Alpha-Portal',
    status: null,
    progress: null,
    updatedAt: '2026-11-20',
  },
]

const fieldMap = new Map<string, TablePlusFilterFieldMeta>([
  ['name', { key: 'name', label: '项目名称', dataIndex: 'name', type: 'text' }],
  [
    'status',
    {
      key: 'status',
      label: '状态',
      dataIndex: 'status',
      type: 'select',
      options: [
        { label: '进行中', value: '进行中' },
        { label: '已完成', value: '已完成' },
        { label: '风险', value: '风险' },
      ],
    },
  ],
  [
    'progress',
    { key: 'progress', label: '进度', dataIndex: 'progress', type: 'number' },
  ],
  [
    'updatedAt',
    {
      key: 'updatedAt',
      label: '更新时间',
      dataIndex: 'updatedAt',
      type: 'date',
    },
  ],
  [
    'owner',
    {
      key: 'owner',
      label: '负责人',
      dataIndex: ['meta', 'owner'],
      type: 'text',
    },
  ],
])

function cond(
  partial: Partial<TablePlusFilterCondition>
): TablePlusFilterCondition {
  return {
    id: 'c1',
    field: 'name',
    operator: 'contains',
    value: undefined,
    pinned: false,
    ...partial,
  }
}

test('文本操作符支持包含、不包含、等于、不等于、前缀、后缀（大小写不敏感）', () => {
  assert.deepEqual(
    filterTableRows(
      sampleRows,
      [cond({ field: 'name', operator: 'contains', value: 'alpha' })],
      'and',
      fieldMap
    ).map((r) => r.id),
    [4]
  )

  assert.deepEqual(
    filterTableRows(
      sampleRows,
      [cond({ field: 'name', operator: 'notContains', value: '设计' })],
      'and',
      fieldMap
    ).map((r) => r.id),
    [2, 3, 4]
  )

  assert.deepEqual(
    filterTableRows(
      sampleRows,
      [cond({ field: 'name', operator: 'startsWith', value: '审批' })],
      'and',
      fieldMap
    ).map((r) => r.id),
    [2]
  )

  assert.deepEqual(
    filterTableRows(
      sampleRows,
      [cond({ field: 'name', operator: 'endsWith', value: '看板' })],
      'and',
      fieldMap
    ).map((r) => r.id),
    [3]
  )

  assert.deepEqual(
    filterTableRows(
      sampleRows,
      [cond({ field: 'name', operator: 'eq', value: 'alpha-portal' })],
      'and',
      fieldMap
    ).map((r) => r.id),
    [4]
  )

  assert.deepEqual(
    filterTableRows(
      sampleRows,
      [cond({ field: 'name', operator: 'neq', value: '审批流引擎' })],
      'and',
      fieldMap
    ).map((r) => r.id),
    [1, 3, 4]
  )
})

test('数值操作符按数字大小比较，空单元格不参与非空数值匹配', () => {
  assert.deepEqual(
    filterTableRows(
      sampleRows,
      [cond({ field: 'progress', operator: 'gte', value: 72 })],
      'and',
      fieldMap
    ).map((r) => r.id),
    [1, 2]
  )

  assert.deepEqual(
    filterTableRows(
      sampleRows,
      [cond({ field: 'progress', operator: 'gt', value: 72 })],
      'and',
      fieldMap
    ).map((r) => r.id),
    [2]
  )

  assert.deepEqual(
    filterTableRows(
      sampleRows,
      [cond({ field: 'progress', operator: 'lt', value: 72 })],
      'and',
      fieldMap
    ).map((r) => r.id),
    [3]
  )

  assert.deepEqual(
    filterTableRows(
      sampleRows,
      [cond({ field: 'progress', operator: 'lte', value: 72 })],
      'and',
      fieldMap
    ).map((r) => r.id),
    [1, 3]
  )
})

test('下拉枚举支持属于/不属于以及为空/不为空一元操作符', () => {
  assert.deepEqual(
    filterTableRows(
      sampleRows,
      [cond({ field: 'status', operator: 'in', value: ['进行中', '风险'] })],
      'and',
      fieldMap
    ).map((r) => r.id),
    [1, 3]
  )

  assert.deepEqual(
    filterTableRows(
      sampleRows,
      [cond({ field: 'status', operator: 'notIn', value: ['进行中', '风险'] })],
      'and',
      fieldMap
    ).map((r) => r.id),
    [2]
  )

  assert.deepEqual(
    filterTableRows(
      sampleRows,
      [cond({ field: 'status', operator: 'empty' })],
      'and',
      fieldMap
    ).map((r) => r.id),
    [4]
  )

  assert.deepEqual(
    filterTableRows(
      sampleRows,
      [cond({ field: 'status', operator: 'notEmpty' })],
      'and',
      fieldMap
    ).map((r) => r.id),
    [1, 2, 3]
  )
})

test('日期操作符按 YYYY-MM-DD 比较（兼容带时间后缀的单元格）', () => {
  assert.deepEqual(
    filterTableRows(
      sampleRows,
      [cond({ field: 'updatedAt', operator: 'eq', value: '2026-11-28' })],
      'and',
      fieldMap
    ).map((r) => r.id),
    [1]
  )

  assert.deepEqual(
    filterTableRows(
      sampleRows,
      [cond({ field: 'updatedAt', operator: 'gt', value: '2026-11-25' })],
      'and',
      fieldMap
    ).map((r) => r.id),
    [1, 2]
  )

  assert.deepEqual(
    filterTableRows(
      sampleRows,
      [cond({ field: 'updatedAt', operator: 'lt', value: '2026-11-26' })],
      'and',
      fieldMap
    ).map((r) => r.id),
    [3, 4]
  )
})

test('支持多条件 AND/OR 组合逻辑与嵌套数组 dataIndex', () => {
  const c1 = cond({ id: 'a', field: 'status', operator: 'eq', value: '进行中' })
  const c2 = cond({ id: 'b', field: 'progress', operator: 'eq', value: 100 })

  assert.deepEqual(
    filterTableRows(sampleRows, [c1, c2], 'and', fieldMap).map((r) => r.id),
    []
  )

  assert.deepEqual(
    filterTableRows(sampleRows, [c1, c2], 'or', fieldMap).map((r) => r.id),
    [1, 2]
  )

  assert.deepEqual(
    filterTableRows(
      sampleRows,
      [cond({ field: 'owner', operator: 'eq', value: '周星驰' })],
      'and',
      fieldMap
    ).map((r) => r.id),
    [3]
  )
  assert.equal(getRecordFieldValue(sampleRows[3], ['meta', 'owner']), undefined)
})

test('字段类型推断、选项去重、有效性判定与操作符文案', () => {
  assert.equal(inferFilterFieldType(sampleRows, 'progress', false), 'number')
  assert.equal(inferFilterFieldType(sampleRows, 'updatedAt', false), 'date')
  assert.equal(inferFilterFieldType(sampleRows, 'name', false), 'text')
  assert.equal(inferFilterFieldType(sampleRows, 'status', true), 'select')

  assert.deepEqual(collectDistinctFilterOptions(sampleRows, 'status'), [
    { label: '进行中', value: '进行中' },
    { label: '已完成', value: '已完成' },
    { label: '风险', value: '风险' },
  ])

  assert.equal(getDefaultOperatorForType('text'), 'contains')
  assert.equal(getDefaultOperatorForType('number'), 'eq')
  assert.equal(getFilterOperatorLabel('lt', 'date'), '早于')
  assert.equal(getFilterOperatorLabel('gt', 'date'), '晚于')
  assert.equal(getFilterOperatorLabel('lt', 'number'), '小于')

  assert.equal(
    isEffectiveFilterCondition(
      cond({ field: undefined, operator: 'eq', value: 'x' })
    ),
    false
  )
  assert.equal(
    isEffectiveFilterCondition(
      cond({ field: 'status', operator: 'in', value: [] })
    ),
    false
  )
  assert.equal(
    isEffectiveFilterCondition(
      cond({ field: 'status', operator: 'empty', value: undefined })
    ),
    true
  )
  assert.equal(
    isEffectiveFilterCondition(
      cond({ field: 'progress', operator: 'eq', value: 0 })
    ),
    true
  )
})

test('条件数量上限与清洗逻辑：去重字段、忽略未知列、截断上限', () => {
  assert.equal(getMaxFilterConditionCount(0), 0)
  assert.equal(getMaxFilterConditionCount(6), 6)
  assert.equal(getMaxFilterConditionCount(24), MAX_FILTER_CONDITIONS)

  const validKeys = new Set(['name', 'status', 'progress'])
  const cleaned = sanitizeFilterConditions(
    [
      cond({ id: '1', field: 'status', operator: 'eq', value: '进行中' }),
      cond({ id: '2', field: 'status', operator: 'neq', value: '已完成' }),
      cond({ id: '3', field: 'unknown', operator: 'eq', value: 'x' }),
      cond({
        id: '4',
        field: undefined,
        operator: undefined,
        value: undefined,
      }),
      cond({ id: '5', field: 'progress', operator: 'gte', value: 50 }),
    ],
    validKeys
  )

  assert.deepEqual(
    cleaned.map((item) => ({ id: item.id, field: item.field })),
    [
      { id: '1', field: 'status' },
      { id: '5', field: 'progress' },
    ]
  )

  const manyConditions = Array.from({ length: 15 }, (_, index) =>
    cond({
      id: `c-${index}`,
      field: `f-${index}`,
      operator: 'eq',
      value: index,
    })
  )
  assert.equal(
    sanitizeFilterConditions(manyConditions).length,
    MAX_FILTER_CONDITIONS
  )
})

test('createNextFilterCondition 自动选择首个未使用的字段并填充默认操作符', () => {
  const fields = [...fieldMap.values()]

  const first = createNextFilterCondition(fields, [
    cond({ field: undefined, operator: undefined }),
  ])
  assert.equal(first.field, 'name')
  assert.equal(first.operator, 'contains')

  const next = createNextFilterCondition(fields, [
    cond({ field: 'name' }),
    cond({ field: 'progress' }),
  ])
  assert.equal(next.field, 'status')
  assert.equal(next.operator, 'eq')

  const exhausted = createNextFilterCondition(
    fields,
    fields.map((field, index) => cond({ id: `f-${index}`, field: field.key }))
  )
  assert.equal(exhausted.field, undefined)
  assert.equal(exhausted.operator, undefined)
})
