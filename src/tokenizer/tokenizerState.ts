import type { ParseDiagnostic } from '../diagnostics/types'
import type { CharsBuffer } from './charsBuffer'
import type { SourceCode } from './sourceCode'
import type { AnyToken } from './token'
import type { TokenizerContextTypes } from './tokenizerContextTypes'

/**
 * Mutable state shared by tokenizer handlers.
 */
export type TokenizerState = {
  /**
   * Characters already accepted as part of the current token.
   */
  accumulatedContent: CharsBuffer
  /**
   * Temporary data associated with individual tokenizer contexts.
   */
  contextParams: ContextParams
  /**
   * Context used to dispatch the next tokenizer step.
   */
  currentContext: TokenizerContextTypes
  /**
   * Pending characters used to recognize the next token boundary or context.
   */
  decisionBuffer: CharsBuffer
  /**
   * Recoverable diagnostics emitted by tokenizer handlers.
   */
  errors: ParseDiagnostic[]
  /**
   * Source text, cursor, and offset-to-location lookup.
   */
  sourceCode: SourceCode
  /**
   * Sink for tokens emitted by the tokenizer.
   */
  tokens: {
    /**
     * Append tokens in source order.
     *
     * @param tokens - Tokens emitted by the current handler.
     */
    push(...tokens: AnyToken[]): void
  }
}

type ContextParams = {
  /**
   * Data carried while reading an element's attributes.
   */
  [TokenizerContextTypes.Attributes]?: {
    /**
     * Name of the element that owns the attributes.
     */
    tagName: string
  }
  /**
   * Data carried while reading a quoted element attribute value.
   */
  [TokenizerContextTypes.AttributeValueWrapped]?: {
    /**
     * Quote character that terminates the element attribute value.
     */
    wrapper: string
  }
  /**
   * Data carried while reading a quoted doctype argument.
   */
  [TokenizerContextTypes.DoctypeAttributeWrapped]?: {
    /**
     * Quote character that terminates the doctype argument.
     */
    wrapper: string
  }
  /**
   * Delimiter state for the doctype internal subset.
   */
  [TokenizerContextTypes.DoctypeInternalSubset]?: {
    /**
     * Nested construct being scanned inside the subset, if any.
     */
    mode?: 'comment' | 'instruction'
    /**
     * Active quote that shields delimiters inside the subset, if any.
     */
    quote?: '"' | "'"
  }
  /**
   * Data carried while reading an opening tag's terminator.
   */
  [TokenizerContextTypes.OpenTagEnd]?: {
    /**
     * Name of the element whose opening tag is ending.
     */
    tagName: string
  }
  /**
   * Data carried while reading a quoted XML declaration value.
   */
  [TokenizerContextTypes.XMLDeclarationAttributeValueWrapped]?: {
    /**
     * Quote character that terminates the XML declaration value.
     */
    wrapper: string
  }
}
