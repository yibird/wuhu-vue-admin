import type { DataSourceSchema, QuerySchema } from '../schema/types'

export interface QueryExecuteOptions {
  query: QuerySchema
  dataSource: DataSourceSchema | undefined
  /**
   * 已解析的查询参数
   */
  params: Record<string, unknown>
  /**
   * 解析 ValueSchema（静态值/表达式）
   */
  resolveValue: (value: unknown) => unknown
}

function buildUrl(
  url: string,
  params: Record<string, unknown>,
  method: string
): string {
  let result = url
  const rest: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(params)) {
    const placeholder = `{${key}}`
    if (result.includes(placeholder)) {
      result = result.replaceAll(placeholder, encodeURIComponent(String(value)))
    } else {
      rest[key] = value
    }
  }
  if (method === 'GET' && Object.keys(rest).length) {
    const search = new URLSearchParams()
    for (const [key, value] of Object.entries(rest)) {
      if (value !== undefined && value !== null) {
        search.append(key, String(value))
      }
    }
    const separator = result.includes('?') ? '&' : '?'
    result = `${result}${separator}${search.toString()}`
  }
  return result
}

function getByPath(source: unknown, path: string): unknown {
  if (!path.trim()) return source
  let current: unknown = source
  for (const segment of path
    .split('.')
    .map((s) => s.trim())
    .filter(Boolean)) {
    if (
      current === null ||
      current === undefined ||
      typeof current !== 'object'
    ) {
      return undefined
    }
    current = (current as Record<string, unknown>)[segment]
  }
  return current
}

function unwrapPayload(
  payload: unknown,
  dataSource: DataSourceSchema
): unknown {
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    const record = payload as Record<string, unknown>
    const resultMap = dataSource.config.resultMap
    if (resultMap?.codeField && resultMap.successCode !== undefined) {
      const code = record[resultMap.codeField]
      if (
        code !== undefined &&
        String(code) !== String(resultMap.successCode)
      ) {
        const msg =
          (resultMap.msgField ? record[resultMap.msgField] : undefined) ??
          `接口返回错误码: ${String(code)}`
        throw new Error(String(msg))
      }
    }
    if (resultMap?.dataField && resultMap.dataField in record) {
      const mapped = record[resultMap.dataField]
      return dataSource.config.dataPath
        ? getByPath(mapped, dataSource.config.dataPath)
        : mapped
    }
    if (dataSource.config.dataPath) {
      return getByPath(record, dataSource.config.dataPath)
    }
    // 兼容常见后端包装结构
    if ('data' in record && Object.keys(record).length <= 3) {
      return record.data
    }
  }
  return dataSource.config.dataPath
    ? getByPath(payload, dataSource.config.dataPath)
    : payload
}

/**
 * 执行查询：静态数据源或 Mock 模式直接取值，REST 数据源发起真实请求并按映射解包
 */
export async function executeQuery(
  options: QueryExecuteOptions
): Promise<unknown> {
  const { query, dataSource, params, resolveValue } = options
  if (!dataSource) {
    throw new Error(`查询 ${query.name || query.id} 未绑定数据源`)
  }

  if (dataSource.type === 'static') {
    const value = resolveValue(dataSource.config.value)
    return dataSource.config.dataPath
      ? getByPath(value, dataSource.config.dataPath)
      : value
  }

  // Marsview 风格 Mock 开关：接口未联调时直接返回 Mock 数据
  if (dataSource.config.useMock) {
    return unwrapPayload(dataSource.config.mockData ?? [], dataSource)
  }

  const url = dataSource.config.url ?? ''
  if (!url) throw new Error(`数据源 ${dataSource.name} 未配置请求地址`)

  const method = dataSource.config.method ?? 'GET'
  const timeout = dataSource.config.timeout ?? 15000

  const response = await fetch(buildUrl(url, params, method), {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...dataSource.config.headers,
    },
    body:
      method === 'GET' || method === 'DELETE'
        ? undefined
        : JSON.stringify(params),
    signal: AbortSignal.timeout(timeout),
  })

  if (!response.ok) {
    throw new Error(`请求失败: ${response.status} ${response.statusText}`)
  }

  const CONTENT_TYPE = response.headers.get('content-type') ?? ''
  if (CONTENT_TYPE.includes('application/json')) {
    const payload = (await response.json()) as unknown
    return unwrapPayload(payload, dataSource)
  }
  return response.text()
}
