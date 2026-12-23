import {
  clonePlain,
  normalizeMaterialSchema,
  validateAndMigrateSchema,
} from './schema'
import type {
  ApplicationSchema,
  MaterialSchema,
  PublishEnv,
} from './schema/types'
import type { AiLlmConfig } from './ai/types'

const DRAFT_PREFIX = 'low-code-v2:draft:'
const DRAFT_META_PREFIX = 'low-code-v2:draft-meta:'
const PUBLISHED_PREFIX = 'low-code-v2:published:'
const MATERIAL_KEY = 'low-code-v2:materials'
const AI_CONFIG_KEY = 'low-code-v3:ai-config'
const MAX_VERSIONS = 40

/**
 * 发布环境展示元信息（对应 Marsview STG / PRE / PRD 三环境体系）
 */
export const PUBLISH_ENV_META: Record<
  PublishEnv,
  { label: string; short: string; color: string; description: string }
> = {
  stg: {
    label: '测试环境',
    short: 'STG',
    color: 'blue',
    description: '用于开发联调与 QA 功能验证',
  },
  pre: {
    label: '预发环境',
    short: 'PRE',
    color: 'orange',
    description: '上线前灰度回归与验收',
  },
  prd: {
    label: '生产环境',
    short: 'PRD',
    color: 'green',
    description: '面向正式用户的线上稳定版本',
  },
}

/**
 * 发布版本快照
 */
export interface PublishedSnapshot {
  id: string
  appId: string
  version: string
  env: PublishEnv
  time: number
  note?: string
  current?: boolean
  schema: ApplicationSchema
}

export interface PublishOptions {
  version: string
  env?: PublishEnv
  note?: string
  setCurrent?: boolean
}

function normalizeEnv(raw: unknown): PublishEnv {
  if (raw === 'stg' || raw === 'pre' || raw === 'prd') return raw
  return 'prd'
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function saveDraft(schema: ApplicationSchema): boolean {
  const savedAt = Date.now()
  const saved = writeJson(`${DRAFT_PREFIX}${schema.app.id}`, schema)
  if (saved) {
    writeJson(`${DRAFT_META_PREFIX}${schema.app.id}`, { savedAt })
  }
  return saved
}

export function loadDraft(appId: string): ApplicationSchema | undefined {
  const raw = readJson<unknown>(`${DRAFT_PREFIX}${appId}`, undefined)
  if (!raw) return undefined
  const result = validateAndMigrateSchema(raw)
  return result.valid ? result.schema : undefined
}

export function loadDraftSavedAt(appId: string): number | undefined {
  const meta = readJson<{ savedAt?: number } | undefined>(
    `${DRAFT_META_PREFIX}${appId}`,
    undefined
  )
  return meta?.savedAt
}

export function clearDraft(appId: string) {
  window.localStorage.removeItem(`${DRAFT_PREFIX}${appId}`)
  window.localStorage.removeItem(`${DRAFT_META_PREFIX}${appId}`)
}

function markCurrentForEnv(
  versions: PublishedSnapshot[],
  env: PublishEnv,
  id: string
) {
  for (const item of versions) {
    if (item.env === env) {
      item.current = item.id === id
    }
  }
}

export function publishApp(
  schema: ApplicationSchema,
  options: PublishOptions
): PublishedSnapshot {
  const env = normalizeEnv(options.env)
  const setCurrent = options.setCurrent ?? true
  const snapshot: PublishedSnapshot = {
    id: `pub-${env}-${Date.now().toString(36)}`,
    appId: schema.app.id,
    version: options.version,
    env,
    time: Date.now(),
    note: options.note?.trim() || undefined,
    current: setCurrent,
    schema: clonePlain(schema),
  }
  const versions = listPublished(schema.app.id)
  const duplicated = versions.findIndex(
    (item) => item.version === options.version && item.env === env
  )
  if (duplicated >= 0) versions.splice(duplicated, 1)
  versions.unshift(snapshot)
  const next = versions.slice(0, MAX_VERSIONS)
  if (setCurrent) markCurrentForEnv(next, env, snapshot.id)
  if (!next.some((item) => item.env === env && item.current)) {
    const firstInEnv = next.find((item) => item.env === env)
    if (firstInEnv) firstInEnv.current = true
  }
  writeJson(`${PUBLISHED_PREFIX}${schema.app.id}`, next)
  return snapshot
}

export function listPublished(appId: string): PublishedSnapshot[] {
  const raw = readJson<PublishedSnapshot[]>(`${PUBLISHED_PREFIX}${appId}`, [])
  return raw
    .map((entry) => {
      const migrated = validateAndMigrateSchema(entry.schema)
      if (!migrated.valid || !migrated.schema) return null
      return {
        ...entry,
        env: normalizeEnv(entry.env),
        schema: migrated.schema,
      }
    })
    .filter((item): item is PublishedSnapshot => item !== null)
}

export function loadPublished(
  appId: string,
  version?: string,
  env?: PublishEnv
): PublishedSnapshot | undefined {
  const versions = listPublished(appId)
  if (!versions.length) return undefined
  if (version) {
    if (env) {
      const exact = versions.find(
        (item) => item.version === version && item.env === env
      )
      if (exact) return exact
    }
    return versions.find((item) => item.version === version)
  }
  if (env) {
    return (
      versions.find((item) => item.env === env && item.current) ??
      versions.find((item) => item.env === env)
    )
  }
  return (
    versions.find((item) => item.env === 'prd' && item.current) ??
    versions.find((item) => item.current) ??
    versions[0]
  )
}

export function setCurrentVersion(appId: string, id: string) {
  const versions = listPublished(appId)
  const target = versions.find((item) => item.id === id)
  if (!target) return
  markCurrentForEnv(versions, target.env, id)
  writeJson(`${PUBLISHED_PREFIX}${appId}`, versions)
}

/**
 * 将某个已发布版本提升发布到目标环境（如 STG -> PRE -> PRD）
 */
export function promotePublished(
  appId: string,
  sourceId: string,
  targetEnv: PublishEnv
): PublishedSnapshot | undefined {
  const versions = listPublished(appId)
  const source = versions.find((item) => item.id === sourceId)
  if (!source) return undefined
  return publishApp(source.schema, {
    version: source.version,
    env: targetEnv,
    note: source.note
      ? `[晋级自 ${PUBLISH_ENV_META[source.env].short}] ${source.note}`
      : `晋级自 ${PUBLISH_ENV_META[source.env].short} v${source.version}`,
    setCurrent: true,
  })
}

export function deletePublished(appId: string, id: string) {
  const versions = listPublished(appId)
  const target = versions.find((item) => item.id === id)
  const remaining = versions.filter((item) => item.id !== id)
  if (
    target &&
    !remaining.some((item) => item.env === target.env && item.current)
  ) {
    const nextInEnv = remaining.find((item) => item.env === target.env)
    if (nextInEnv) nextInEnv.current = true
  }
  writeJson(`${PUBLISHED_PREFIX}${appId}`, remaining)
}

export function saveMaterials(materials: MaterialSchema[]): boolean {
  const serializable = materials.map((material) => ({
    ...material,
    definition: { ...material.definition, renderer: undefined },
  }))
  return writeJson(MATERIAL_KEY, serializable)
}

export function loadMaterials(): MaterialSchema[] {
  const raw = readJson<unknown[]>(MATERIAL_KEY, [])
  if (!Array.isArray(raw)) return []
  return raw
    .map((item) => normalizeMaterialSchema(item))
    .filter((item): item is MaterialSchema => item !== null)
}

export function saveAiLlmConfig(config: AiLlmConfig): boolean {
  return writeJson(AI_CONFIG_KEY, config)
}

export function loadAiLlmConfig(): AiLlmConfig {
  return readJson<AiLlmConfig>(AI_CONFIG_KEY, {
    enabled: false,
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4o-mini',
  })
}
