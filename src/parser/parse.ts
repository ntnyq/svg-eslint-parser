import { throwIfParseError } from './errorPolicy'
import { parseWithDiagnostics } from './parseWithDiagnostics'
import type { DocumentNode } from '../ast/types'
import type { Options } from './types'

/**
 * Parse SVG/XML source into a document AST.
 *
 * @param source - SVG/XML source text.
 * @param options - Parser options. Strict parsing applies by default.
 * @returns Parsed document node.
 * @throws {ParseError} The first parse error when recovery is disabled.
 *
 * @example
 * ```ts
 * import { NodeTypes, parse } from 'svg-eslint-parser'
 *
 * const document = parse('<svg><circle r="5"/></svg>')
 * const root = document.children.find(node => node.type === NodeTypes.Element)
 * console.log(root?.name) // 'svg'
 * ```
 */
export function parse(source: string, options: Options = {}): DocumentNode {
  const { ast, errors } = parseWithDiagnostics(source)

  throwIfParseError(errors, options)

  return ast
}
