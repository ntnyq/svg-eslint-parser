/**
 * Error handling types and interfaces
 */

import type { Range, SourceLocation } from '../source/types'

/**
 * Categories of recoverable parse diagnostics.
 */
export enum ParseErrorType {
  DuplicateAttribute = 'DuplicateAttribute',
  InvalidAttribute = 'InvalidAttribute',
  InvalidCharacter = 'InvalidCharacter',
  InvalidDoctype = 'InvalidDoctype',
  InvalidDoctypeAttribute = 'InvalidDoctypeAttribute',
  InvalidDocument = 'InvalidDocument',
  InvalidProcessingInstruction = 'InvalidProcessingInstruction',
  InvalidXMLDeclaration = 'InvalidXMLDeclaration',
  MalformedCDATA = 'MalformedCDATA',
  MalformedComment = 'MalformedComment',
  MismatchedTag = 'MismatchedTag',
  UnclosedTag = 'UnclosedTag',
  UnexpectedToken = 'UnexpectedToken',
  UnmatchedQuote = 'UnmatchedQuote',
}

/**
 * Recoverable parser diagnostic with source location information.
 */
export interface ParseDiagnostic {
  /**
   * Start and end positions of the affected source.
   */
  loc: SourceLocation
  /**
   * Human-readable description of the issue.
   */
  message: string
  /**
   * Zero-based start and exclusive end offsets of the affected source.
   */
  range: Range
  /**
   * Machine-readable diagnostic category.
   */
  type: ParseErrorType
  /**
   * Description of how the parser recovered, when supplied.
   */
  recovery?: string
}

/**
 * @deprecated Use ParseDiagnostic for diagnostic objects. The package-level
 * ParseError export is the thrown SyntaxError subclass.
 */
export type ParseError = ParseDiagnostic

/**
 * Collector interface used while building parser diagnostics.
 */
export interface ErrorContext {
  /**
   * Errors collected during parsing.
   */
  errors: ParseDiagnostic[]
  /**
   * Warnings collected during parsing.
   */
  warnings: ParseDiagnostic[]

  /**
   * Discard all collected errors and warnings.
   */
  clear(): void
  /**
   * Read the collected errors.
   *
   * @returns Errors in source order.
   */
  getErrors(): ParseDiagnostic[]
  /**
   * Read the collected warnings.
   *
   * @returns Warnings in source order.
   */
  getWarnings(): ParseDiagnostic[]
  /**
   * Check whether any errors have been collected.
   *
   * @returns Whether the error collection is nonempty.
   */
  hasErrors(): boolean
  /**
   * Check whether any warnings have been collected.
   *
   * @returns Whether the warning collection is nonempty.
   */
  hasWarnings(): boolean
  /**
   * Record a parse error.
   *
   * @param error - Diagnostic to add to the error collection.
   */
  addError(
    error: Omit<ParseDiagnostic, 'type'> & {
      /**
       * Category of the parse error being recorded.
       */
      type: ParseErrorType
    },
  ): void
  /**
   * Record a parse warning.
   *
   * @param warning - Diagnostic to add to the warning collection.
   */
  addWarning(
    warning: Omit<ParseDiagnostic, 'type'> & {
      /**
       * Category of the parse warning being recorded.
       */
      type: ParseErrorType
    },
  ): void
}
