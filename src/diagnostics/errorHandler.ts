/**
 * Error handling for parser
 */

import { sortDiagnostics } from './sortDiagnostics'
import type { ErrorContext, ParseDiagnostic, ParseErrorType } from './types'

/**
 * Collects recoverable parse errors and warnings during parsing.
 */
export class ErrorHandler implements ErrorContext {
  /**
   * Errors in the order they were recorded.
   */
  errors: ParseDiagnostic[] = []
  /**
   * Warnings in the order they were recorded.
   */
  warnings: ParseDiagnostic[] = []

  /**
   * Record a parse error.
   *
   * @param error - Diagnostic to add.
   */
  addError(error: Omit<ParseDiagnostic, 'type'> & { type: ParseErrorType }) {
    this.errors.push(error as ParseDiagnostic)
  }

  /**
   * Record a parse warning.
   *
   * @param warning - Diagnostic to add.
   */
  addWarning(
    warning: Omit<ParseDiagnostic, 'type'> & { type: ParseErrorType },
  ) {
    this.warnings.push(warning as ParseDiagnostic)
  }

  /**
   * Check whether the error collection contains any diagnostics.
   */
  hasErrors(): boolean {
    return this.errors.length > 0
  }

  /**
   * Check whether the warning collection contains any diagnostics.
   */
  hasWarnings(): boolean {
    return this.warnings.length > 0
  }

  /**
   * Discard all collected errors and warnings.
   */
  clear() {
    this.errors = []
    this.warnings = []
  }

  /**
   * Read the collected errors in source order.
   */
  getErrors(): ParseDiagnostic[] {
    return sortDiagnostics(this.errors)
  }

  /**
   * Read the collected warnings in source order.
   */
  getWarnings(): ParseDiagnostic[] {
    return sortDiagnostics(this.warnings)
  }

  /**
   * Append the errors and warnings collected by another handler.
   *
   * @param other - Handler whose diagnostics to append.
   */
  mergeErrors(other: ErrorHandler) {
    this.errors.push(...other.errors)
    this.warnings.push(...other.warnings)
  }

  /**
   * Combine collected errors and warnings in source order.
   */
  getAllIssues(): ParseDiagnostic[] {
    return sortDiagnostics([...this.errors, ...this.warnings])
  }

  /**
   * Format all collected diagnostics for display.
   *
   * @returns One diagnostic per line, or a message when both collections are empty.
   */
  format(): string {
    const issues = this.getAllIssues()

    if (issues.length === 0) {
      return 'No errors or warnings'
    }

    return issues
      .map(issue => {
        const { loc, message, type } = issue

        return `${loc.start.line}:${loc.start.column} [${type}] ${message}`
      })
      .join('\n')
  }
}
