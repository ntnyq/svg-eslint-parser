import { PROCESSING_INSTRUCTION_END } from './constants'
import { trimXMLWhitespace } from './xmlWhitespace'

/**
 * Extract the target and data from a processing instruction token.
 *
 * @param source - Raw processing-instruction token text beginning with `<?`.
 * @returns The target name and instruction data with surrounding XML whitespace removed.
 */
export function parseProcessingInstruction(source: string): {
  target: string
  value: string
} {
  const endOffset = source.endsWith(PROCESSING_INSTRUCTION_END)
    ? -PROCESSING_INSTRUCTION_END.length
    : undefined
  const body = source.slice(2, endOffset)
  const whitespaceIndex = body.search(/[\t\n\r ]/u)

  if (whitespaceIndex < 0) {
    return {
      target: body,
      value: '',
    }
  }

  return {
    target: body.slice(0, whitespaceIndex),
    value: trimXMLWhitespace(body.slice(whitespaceIndex)),
  }
}
