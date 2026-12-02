import type { DocumentNode } from '../ast/types'
import type { ParseDiagnostic } from '../diagnostics/types'
import type { AnyToken } from '../tokenizer/token'

/**
 * Parser options accepted by direct and ESLint parse entry points.
 */
export interface Options {
  /**
   * ESLint compatibility flag. The ESLint result always includes comments.
   */
  comment?: boolean
  /**
   * Continue parsing malformed source and return the recovered AST.
   * Use `parseWithDiagnostics` to read diagnostics alongside the document.
   *
   * @default false
   */
  errorRecovery?: boolean
  /**
   * ESLint compatibility flag. The ESLint result always uses a null scope manager.
   */
  eslintScopeManager?: boolean
  /**
   * ESLint compatibility flag. The ESLint result always includes visitor keys.
   */
  eslintVisitorKeys?: boolean

  /**
   * Source path supplied by ESLint for compatibility.
   */
  filePath?: string
  /**
   * ESLint compatibility flag. Nodes and tokens always include source locations.
   */
  loc?: boolean

  /**
   * ESLint compatibility flag. Nodes and tokens always include offset ranges.
   */
  range?: boolean
  /**
   * ESLint compatibility flag. The ESLint result always includes tokens.
   */
  tokens?: boolean
}

/**
 * Document, tokenizer output, and diagnostics returned by `parseWithDiagnostics`.
 */
export interface ParseResult {
  /**
   * Recovered document AST with construction parent links removed.
   */
  ast: DocumentNode
  /**
   * Tokenizer, construction, and validation errors in source order.
   */
  errors: ParseDiagnostic[]
  /**
   * All tokens emitted by the tokenizer, including comment tokens.
   */
  tokens: AnyToken[]
  /**
   * Construction warnings in source order.
   */
  warnings: ParseDiagnostic[]
}
