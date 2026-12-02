import { ParseErrorType } from '../diagnostics/types'
import { TokenizerContextTypes } from './tokenizerContextTypes'
import { TokenTypes } from './tokenTypes'
import type { Range } from '../source/types'
import type { AnyToken } from './token'
import type { TokenizerState } from './tokenizerState'

function getPendingValue(state: TokenizerState): string {
  return state.accumulatedContent.value() + state.decisionBuffer.value()
}

function getTrailingRange(state: TokenizerState, value: string): Range {
  return [
    state.sourceCode.source.length - value.length,
    state.sourceCode.source.length,
  ]
}

function pushTrailingToken(
  state: TokenizerState,
  type: TokenTypes,
  value: string,
) {
  if (value.length === 0) {
    return
  }

  const range = getTrailingRange(state, value)

  state.tokens.push({
    type,
    value,
    range,
    loc: state.sourceCode.getLocationOf(range),
  } as AnyToken)
}

function reportError(
  state: TokenizerState,
  type: ParseErrorType,
  message: string,
  range: Range,
  recovery: string,
) {
  state.errors.push({
    type,
    message,
    range,
    loc: state.sourceCode.getLocationOf(range),
    recovery,
  })
}

function reportUnexpectedConstructEnd(
  state: TokenizerState,
  message: string,
  range: Range,
) {
  reportError(
    state,
    ParseErrorType.UnexpectedToken,
    message,
    range,
    'The parser kept the incomplete construct in the AST when possible.',
  )
}

function finalizeAttributeValue(
  state: TokenizerState,
  type:
    | TokenTypes.AttributeValue
    | TokenTypes.DoctypeAttributeValue
    | TokenTypes.XMLDeclarationAttributeValue,
) {
  const value = getPendingValue(state)

  pushTrailingToken(state, type, value)

  const range: Range = [
    Math.max(0, state.sourceCode.source.length - value.length - 1),
    state.sourceCode.source.length,
  ]

  reportError(
    state,
    ParseErrorType.UnmatchedQuote,
    'Unterminated quoted value.',
    range,
    'The parser kept the value content without a closing quote.',
  )
}

/**
 * Flush a tokenizer context that reached the end of source unexpectedly.
 *
 * @param state - Tokenizer state to receive trailing tokens and EOF diagnostics.
 * @param constructStart - Offset where the current markup construct began.
 */
export function finalizeTokenizer(
  state: TokenizerState,
  constructStart: number,
) {
  const value = getPendingValue(state)
  const constructRange: Range = [constructStart, state.sourceCode.source.length]

  switch (state.currentContext) {
    case TokenizerContextTypes.Data:
      return

    case TokenizerContextTypes.OpenTagStart:
      pushTrailingToken(state, TokenTypes.OpenTagStart, value)
      reportUnexpectedConstructEnd(
        state,
        'Unterminated opening tag.',
        constructRange,
      )

      return

    case TokenizerContextTypes.OpenTagEnd:
      pushTrailingToken(state, TokenTypes.OpenTagEnd, value)
      reportUnexpectedConstructEnd(
        state,
        'Unterminated opening tag.',
        constructRange,
      )

      return

    case TokenizerContextTypes.CloseTag:
      pushTrailingToken(state, TokenTypes.Text, value)
      reportUnexpectedConstructEnd(
        state,
        'Unterminated closing tag.',
        constructRange,
      )

      return

    case TokenizerContextTypes.ProcessingInstruction:
      pushTrailingToken(state, TokenTypes.ProcessingInstruction, value)
      reportError(
        state,
        ParseErrorType.InvalidProcessingInstruction,
        'Unterminated processing instruction.',
        constructRange,
        'The parser kept the partial processing instruction in the AST.',
      )

      return

    case TokenizerContextTypes.Attributes:
      reportUnexpectedConstructEnd(
        state,
        'Unterminated opening tag.',
        constructRange,
      )

      return

    case TokenizerContextTypes.AttributeKey:
      pushTrailingToken(state, TokenTypes.AttributeKey, value)
      reportUnexpectedConstructEnd(
        state,
        'Unterminated opening tag.',
        constructRange,
      )

      return

    case TokenizerContextTypes.AttributeValue:
      reportError(
        state,
        ParseErrorType.InvalidAttribute,
        'Missing attribute value.',
        [state.sourceCode.source.length, state.sourceCode.source.length],
        'The parser kept the attribute without a value.',
      )

      return

    case TokenizerContextTypes.AttributeValueBare:
      pushTrailingToken(state, TokenTypes.AttributeValue, value)
      reportUnexpectedConstructEnd(
        state,
        'Unterminated opening tag.',
        constructRange,
      )

      return

    case TokenizerContextTypes.AttributeValueWrapped:
      finalizeAttributeValue(state, TokenTypes.AttributeValue)

      return

    case TokenizerContextTypes.CommentContent:
      pushTrailingToken(state, TokenTypes.CommentContent, value)
      reportError(
        state,
        ParseErrorType.MalformedComment,
        'Unterminated comment.',
        constructRange,
        'The parser kept the comment content without a closing delimiter.',
      )

      return

    case TokenizerContextTypes.CDATAContent:
      pushTrailingToken(state, TokenTypes.CDATAContent, value)
      reportError(
        state,
        ParseErrorType.MalformedCDATA,
        'Unterminated CDATA section.',
        constructRange,
        'The parser kept the CDATA content without a closing delimiter.',
      )

      return

    case TokenizerContextTypes.XMLDeclarationAttributeKey:
      pushTrailingToken(state, TokenTypes.XMLDeclarationAttributeKey, value)
      break

    case TokenizerContextTypes.XMLDeclarationAttributeValue:
      pushTrailingToken(state, TokenTypes.XMLDeclarationAttributeValue, value)
      break

    case TokenizerContextTypes.XMLDeclarationAttributes:
    case TokenizerContextTypes.XMLDeclarationOpen:
    case TokenizerContextTypes.XMLDeclarationClose:
      break

    case TokenizerContextTypes.XMLDeclarationAttributeValueWrapped:
      finalizeAttributeValue(state, TokenTypes.XMLDeclarationAttributeValue)

      return

    case TokenizerContextTypes.DoctypeAttributeBare:
      pushTrailingToken(state, TokenTypes.DoctypeAttributeValue, value)
      reportUnexpectedConstructEnd(
        state,
        'Unterminated doctype declaration.',
        constructRange,
      )

      return

    case TokenizerContextTypes.DoctypeAttributeWrapped:
      finalizeAttributeValue(state, TokenTypes.DoctypeAttributeValue)

      return

    case TokenizerContextTypes.DoctypeInternalSubset: {
      const range = getTrailingRange(state, value)

      state.tokens.push({
        type: TokenTypes.DoctypeInternalSubset,
        value: value.startsWith('[') ? value.slice(1) : value,
        range,
        loc: state.sourceCode.getLocationOf(range),
      })
      reportError(
        state,
        ParseErrorType.InvalidDoctype,
        'Unterminated doctype internal subset.',
        range,
        'The parser kept the partial internal subset in the AST.',
      )

      return
    }

    case TokenizerContextTypes.DoctypeOpen:
      pushTrailingToken(state, TokenTypes.DoctypeOpen, value)
      reportUnexpectedConstructEnd(
        state,
        'Unterminated doctype declaration.',
        constructRange,
      )

      return

    case TokenizerContextTypes.DoctypeAttributes:
    case TokenizerContextTypes.DoctypeClose:
      reportUnexpectedConstructEnd(
        state,
        'Unterminated doctype declaration.',
        constructRange,
      )

      return

    case TokenizerContextTypes.CommentClose:
    case TokenizerContextTypes.CommentOpen:
      reportUnexpectedConstructEnd(
        state,
        'Unterminated comment.',
        constructRange,
      )

      return
  }

  reportError(
    state,
    ParseErrorType.InvalidXMLDeclaration,
    'Unterminated XML declaration.',
    constructRange,
    'The parser kept the partial declaration in the AST.',
  )
}
