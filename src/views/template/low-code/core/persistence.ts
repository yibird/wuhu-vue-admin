import {
  clonePlain,
  normalizeMaterialSchema,
  validateAndMigrateSchema,
} from './schema'
import type { ApplicationSchema, MaterialSchema } from './schema/types'
import type { AiLlmConfig } from './ai/types'

const DRAFT_PREFIX = 'low-code-v2:draft:'
const DRAFT_META_PREFIX = 'low-code-v2:draft-meta:'
const PUBLISHED_PREFIX = 'low-code-v2:published:'
const MATERIAL_KEY = 'low-code-v2:materials'
const AI_CONFIG_KEY = 'low-code-v3:ai-config'
const MAX_VERSIONS = 30

/**
 * 发布版本快照
 */
export interface PublishedSnapshot {
  id: string
  appId: string
  version: string
  time: number
  note?: string
  current?: boolean
  schema: ApplicationSchema
}

export interface PublishOptions {
  version: string
  note?: string
  setCurrent?: boolean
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

export function publishApp(
  schema: ApplicationSchema,
  options: PublishOptions
): PublishedSnapshot {
  const setCurrent = options.setCurrent ?? true
  const snapshot: PublishedSnapshot = {
    id: `pub-${Date.now().toString(36)}`,
    appId: schema.app.id,
    version: options.version,
    time: Date.now(),
    note: options.note?.trim() || undefined,
    current: setCurrent,
    schema: clonePlain(schema),
  }
  const versions = listPublished(schema.app.id)
  const duplicated = versions.findIndex(
    (item) => item.version === options.version
  )
  if (duplicated >= 0) versions.splice(duplicated, 1)
  versions.unshift(snapshot)
  const next = versions.slice(0, MAX_VERSIONS)
  if (setCurrent) markCurrentVersion(next, snapshot.id)
  if (!next.some((item) => item.current) && next.length) {
    next[0].current = true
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
      return { ...entry, schema: migrated.schema }
    })
    .filter((item): item is PublishedSnapshot => item !== null)
}

export function loadPublished(
  appId: string,
  version?: string
): PublishedSnapshot | undefined {
  const versions = listPublished(appId)
  if (!versions.length) return undefined
  if (version) {
    return versions.find((item) => item.version === version)
  }
  return versions.find((item) => item.current) ?? versions[0]
}

export function setCurrentVersion(appId: string, id: string) {
  const versions = listPublished(appId)
  if (!versions.some((item) => item.id === id)) return
  markCurrentVersion(versions, id)
  writeJson(`${PUBLISHED_PREFIX}${appId}`, versions)
}

export function deletePublished(appId: string, id: string) {
  const versions = listPublished(appId).filter((item) => item.id !== id)
  if (!versions.some((item) => item.current) && versions.length) {
    versions[0].current = true
  }
  writeJson(`${PUBLISHED_PREFIX}${appId}`, versions)
}

function markCurrentVersion(versions: PublishedSnapshot[], id: string) {
  for (const item of versions) {
    item.current = item.id === id
  }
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
