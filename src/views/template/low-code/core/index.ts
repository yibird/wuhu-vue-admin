/**
 * 低代码内核统一出口
 *
 * schema / expression / registry / runtime / ai 仍各自独立成目录、保持职责边界，
 * 这里只做聚合，避免页面侧到处写深层路径。
 */
export * from './schema'
export * from './expression'
export * from './registry'
export * from './runtime'
export * from './ai'
export * from './persistence'
export * from './templates'
export * from './setup'

/**
 * Expression 同时被 expression 与 schema 导出（expression 只是转出 schema 的类型），
 * `export *` 会把重名视为歧义而丢弃，这里显式指定来源。
 */
export type { Expression } from './schema/types'
