import { XML_DECLARATION_END } from '../../syntax/constants'
import { isWhitespace } from '../../syntax/xmlWhitespace'
import { calculateTokenPosition } from '../calculateTokenPosition'
import { SPECIAL_CHAR } from '../specialChar'
import { TokenizerContextTypes } from '../tokenizerContextTypes'
import { TokenTypes } from '../tokenTypes'
import type { Range } from '../../source/types'
import type { CharsBuffer } from '../charsBuffer'
import type { TokenizerState } from '../tokenizerState'

function startQuotedValue(state: TokenizerState) {
  const wrapper = state.decisionBuffer.value()
  const range: Range = [state.sourceCode.index(), state.sourceCode.index() + 1]

  state.tokens.push({
    type: TokenTypes.XMLDeclarationAttributeValueWrapperStart,
    value: wrapper,
    range,
    loc: state.sourceCode.getLocationOf(range),
  })

  state.accumulatedContent.clear()
  state.decisionBuffer.clear()
  state.currentContext =
    TokenizerContextTypes.XMLDeclarationAttributeValueWrapped
  state.contextParams[
    TokenizerContextTypes.XMLDeclarationAttributeValueWrapped
  ] = {
    wrapper,
  }
  state.sourceCode.next()
}

function finishUnquotedValue(state: TokenizerState) {
  if (state.accumulatedContent.last()) {
    const position = calculateTokenPosition(state, { keepBuffer: false })

    state.tokens.push({
      type: TokenTypes.XMLDeclarationAttributeValue,
      value: state.accumulatedContent.value(),
      range: position.range,
      loc: position.loc,
    })
  }

  state.accumulatedContent.clear()
  state.decisionBuffer.clear()
  state.currentContext = TokenizerContextTypes.XMLDeclarationAttributes
}

/**
 * Tokenize a quoted value opener or recover an unquoted declaration value.
 *
 * @param chars - Decision buffer ending at the current source character.
 * @param state - Mutable tokenizer state for this context.
 */
export function parse(chars: CharsBuffer, state: TokenizerState) {
  const value = chars.value()

  if (
    !state.accumulatedContent.last() &&
    (value === SPECIAL_CHAR.doubleQuote || value === SPECIAL_CHAR.singleQuote)
  ) {
    return startQuotedValue(state)
  }

  if (
    value === SPECIAL_CHAR.closingCorner ||
    value === SPECIAL_CHAR.slash ||
    state.sourceCode.source.startsWith(
      XML_DECLARATION_END,
      state.sourceCode.index(),
    )
  ) {
    return finishUnquotedValue(state)
  }

  if (isWhitespace(value)) {
    if (state.accumulatedContent.last()) {
      return finishUnquotedValue(state)
    }
  } else {
    state.accumulatedContent.concatBuffer(state.decisionBuffer)
  }

  state.decisionBuffer.clear()
  state.sourceCode.next()
}
