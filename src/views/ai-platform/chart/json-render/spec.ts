import { autoFixSpec, formatSpecIssues, validateSpec } from '@json-render/core'
import { type } from 'arktype'
import { catalog } from './catalog'

import type { ActionBinding, Spec, UIElement } from '@json-render/core'
import type { CatalogActionName, CatalogComponentName } from './catalog'

/**
 * 视图解析结果,成功时返回可直接渲染的 spec,失败时返回面向用户的错误说明。
 */
export interface RenderSpecResult {
  /**
   * @desc 校验通过的视图描述
   */
  spec?: Spec
  /**
   * @desc 失败原因
   */
  error?: string
}

const DYNAMIC_EXPR_KEYS = new Set([
  '$state',
  '$bindState',
  '$bindItem',
  '$cond',
  '$template',
  '$computed',
])

function isDynamicExpression(value: unknown): boolean {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false
  }
  return Object.keys(value).some((key) => DYNAMIC_EXPR_KEYS.has(key))
}

function validateRecordWithDynamic(
  schema: (input: unknown) => unknown,
  raw: Record<string, unknown>
): { data?: Record<string, unknown>; error?: string } {
  const checked = schema(raw)
  if (!(checked instanceof type.errors)) {
    return { data: checked as Record<string, unknown> }
  }

  const dynamicKeys = new Set(
    Object.entries(raw)
      .filter(([, value]) => isDynamicExpression(value))
      .map(([key]) => key)
  )
  const realErrors = Array.from(checked).filter(
    (problem) => !dynamicKeys.has(String(problem.path[0] ?? ''))
  )
  if (realErrors.length > 0) {
    return { error: realErrors.map((issue) => issue.message).join('；') }
  }

  return { data: raw }
}

function validateElementActions(
  elementKey: string,
  on: UIElement['on']
): string | undefined {
  if (!on) return undefined

  for (const [eventName, rawBindings] of Object.entries(on)) {
    const bindings: ActionBinding[] = Array.isArray(rawBindings)
      ? rawBindings
      : [rawBindings]

    for (const binding of bindings) {
      if (!(binding.action in catalog.actions)) continue
      const actionDef = catalog.actions[binding.action as CatalogActionName]
      const params =
        binding.params && typeof binding.params === 'object'
          ? (binding.params as Record<string, unknown>)
          : {}
      const checked = validateRecordWithDynamic(actionDef.params, params)
      if (checked.error) {
        return `元素 "${elementKey}" 事件 ${eventName}(${binding.action}): ${checked.error}`
      }
    }
  }

  return undefined
}

function validateCatalogSpec(spec: Spec): RenderSpecResult {
  const validatedElements: Record<string, UIElement> = {}

  for (const [key, element] of Object.entries(spec.elements)) {
    if (!(element.type in catalog.components)) {
      return { error: `元素 "${key}" 使用了未知组件类型: ${element.type}` }
    }

    const componentDef =
      catalog.components[element.type as CatalogComponentName]
    const rawProps =
      element.props && typeof element.props === 'object'
        ? (element.props as Record<string, unknown>)
        : {}

    const checked = validateRecordWithDynamic(componentDef.props, rawProps)
    if (checked.error) {
      return { error: `元素 "${key}"(${element.type}): ${checked.error}` }
    }

    const actionError = validateElementActions(key, element.on)
    if (actionError) {
      return { error: actionError }
    }

    validatedElements[key] = {
      ...element,
      props: checked.data ?? rawProps,
    }
  }

  return {
    spec: {
      ...spec,
      elements: validatedElements,
    },
  }
}

/**
 * 解析模型输出的视图 JSON。
 * 先修复常见结构错误,再依次做结构校验与 catalog 校验,避免把非法 spec 交给渲染器。
 */
export function parseRenderSpec(raw: string): RenderSpecResult {
  const source = raw.trim()
  if (!source) return {}

  let parsed: unknown
  try {
    parsed = JSON.parse(source)
  } catch {
    return { error: '视图 JSON 尚未完整或格式错误' }
  }

  const { spec } = autoFixSpec(parsed as Spec)

  const structural = validateSpec(spec)
  if (!structural.valid) {
    return { error: formatSpecIssues(structural.issues) }
  }

  // 交给 arktype catalog 校验并补齐 props 默认值
  return validateCatalogSpec(spec)
}
