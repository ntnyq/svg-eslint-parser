import type { ParseErrorType } from './types'

/**
 * Source coordinates and diagnostic metadata for a thrown parse error.
 */
interface ParseErrorOptions extends ErrorOptions {
  /**
   * Machine-readable parser error category.
   */
  code?: ParseErrorType
  /**
   * One-based column of the error when thrown by the parser.
   */
  column: number
  /**
   * One-based line number of the error when thrown by the parser.
   */
  line: number
  /**
   * Zero-based UTF-16 offset of the error in the source.
   */
  offset: number
}

/**
 * Syntax error thrown by the parser in strict mode.
 */
export class ParseError extends SyntaxError {
  /**
   * Machine-readable diagnostic category, if supplied.
   */
  public code?: ParseErrorType
  /**
   * Zero-based UTF-16 offset of the error.
   */
  public index: number
  /**
   * One-based line number when thrown by the parser.
   */
  public lineNumber: number
  /**
   * One-based column when thrown by the parser.
   */
  public column: number

  /**
   * Create an error with source coordinates and optional diagnostic metadata.
   *
   * @param message - Human-readable error message.
   * @param options - Error coordinates, category, and optional cause.
   */
  public constructor(message: string, options: ParseErrorOptions)
  /**
   * Create an error from positional source coordinates.
   *
   * @param message - Human-readable error message.
   * @param offset - Zero-based source offset.
   * @param line - Source line number.
   * @param column - Source column number.
   */
  public constructor(
    message: string,
    offset: number,
    line: number,
    column: number,
  )
  public constructor(
    message: string,
    options: ParseErrorOptions | number,
    line?: number,
    column?: number,
  ) {
    if (typeof options === 'number') {
      options = {
        offset: options,
        line: line ?? 0,
        column: column ?? 0,
      }
    }

    super(message, options)

    this.name = 'ParseError'
    this.code = options.code
    this.index = options.offset
    this.lineNumber = options.line
    this.column = options.column
  }
}
