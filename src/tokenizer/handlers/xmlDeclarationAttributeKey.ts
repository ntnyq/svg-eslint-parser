import { calculateTokenPosition } from '../calculateTokenPosition'
import { isWhitespace } from '../isWhitespace'
import { SPECIAL_CHAR } from '../specialChar'
import { TokenizerContextTypes } from '../tokenizerContextTypes'
import { TokenTypes } from '../tokenTypes'
import type { CharsBuffer } from '../charsBuffer'
import type { TokenizerState } from '../tokenizerState'

function isKeyBreak(chars: CharsBuffer): boolean {
  const value = chars.value()

  return (
    value === SPECIAL_CHAR.equal ||
    value === SPECIAL_CHAR.slash ||
    value === SPECIAL_CHAR.closingCorner ||
    isWhitespace(value)
  )
}

function parseKeyEnd(state: TokenizerState) {
  const position = calculateTokenPosition(state, { keepBuffer: false })

  state.tokens.push({
    type: TokenTypes.XMLDeclarationAttributeKey,
    value: state.accumulatedContent.value(),
    range: position.range,
    loc: position.loc,
  })

  state.accumulatedContent.clear()
  state.decisionBuffer.clear()
  state.currentContext = TokenizerContextTypes.XMLDeclarationAttributes
}

/**
 * Tokenize an XML declaration attribute key.
 *
 * @param chars - Decision buffer ending at the current source character.
 * @param state - Mutable tokenizer state for this context.
 */
export function parse(chars: CharsBuffer, state: TokenizerState) {
  if (isKeyBreak(chars)) {
    return parseKeyEnd(state)
  }

  state.accumulatedContent.concatBuffer(state.decisionBuffer)
  state.decisionBuffer.clear()
  state.sourceCode.next()
}
