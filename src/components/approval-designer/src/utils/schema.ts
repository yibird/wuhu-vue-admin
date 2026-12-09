import { WORKFLOW_SCHEMA_URI } from '../data'
import type { ApprovalWorkflowSchema } from '../types'

interface ParsedApprovalWorkflowSchema {
  schema?: ApprovalWorkflowSchema
  error?: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isApprovalWorkflowSchema(
  value: unknown
): value is ApprovalWorkflowSchema {
  if (!isRecord(value)) return false
  return (
    value.$schema === WORKFLOW_SCHEMA_URI &&
    isRecord(value.settings) &&
    Array.isArray(value.nodes) &&
    Array.isArray(value.formFields) &&
    isRecord(value.formSchema) &&
    Array.isArray(value.formSchema.fields) &&
    isRecord(value.extensions) &&
    Array.isArray(value.extensions.approvalMatrix)
  )
}

export function parseApprovalWorkflowSchema(
  value: string
): ParsedApprovalWorkflowSchema {
  try {
    const parsed: unknown = JSON.parse(value)
    if (!isApprovalWorkflowSchema(parsed)) {
      return {
        error: `仅支持 v2 审批流 Schema（${WORKFLOW_SCHEMA_URI}），须包含 settings、nodes、formFields、formSchema 与 extensions.approvalMatrix`,
      }
    }
    return { schema: parsed }
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'Schema 解析失败',
    }
  }
}
