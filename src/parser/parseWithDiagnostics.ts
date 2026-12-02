import { sortDiagnostics } from '../diagnostics/sortDiagnostics'
import { tokenize } from '../tokenizer'
import { constructTree } from '../treeBuilder'
import { validateDocument } from './validateDocument'
import type { ParseResult } from './types'

/**
 * Parse SVG/XML source and collect diagnostics, recovering from malformed input.
 *
 * @param source - SVG/XML source text.
 * @returns Document AST, all source tokens including comments, and ordered diagnostics.
 *
 * @example
 * ```ts
 * import { parseWithDiagnostics } from 'svg-eslint-parser'
 *
 * const { ast, errors } = parseWithDiagnostics('<svg>')
 * console.log(ast.type) // 'Document'
 * console.log(errors[0]?.type) // 'UnclosedTag'
 * ```
 */
export function parseWithDiagnostics(source: string): ParseResult {
  const { errors: tokenizerErrors, state, tokens } = tokenize(source)
  const {
    ast,
    errors: constructorErrors,
    warnings,
  } = constructTree(tokens, source)
  const validationErrors = validateDocument(ast, tokens, state.sourceCode)
  const errors = sortDiagnostics([
    ...tokenizerErrors,
    ...constructorErrors,
    ...validationErrors,
  ])

  return {
    ast,
    errors,
    tokens,
    warnings: sortDiagnostics(warnings),
  }
}
