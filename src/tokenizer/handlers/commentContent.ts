import { COMMENT_END } from '../../syntax/constants'
import { calculateTokenPosition } from '../calculateTokenPosition'
import { Chars } from '../chars'
import { SPECIAL_CHAR } from '../specialChar'
import { TokenizerContextTypes } from '../tokenizerContextTypes'
import { TokenTypes } from '../tokenTypes'
import type { Range } from '../../source/types'
import type { CharsBuffer } from '../charsBuffer'
import type { TokenizerState } from '../tokenizerState'

function parseCommentClose(state: TokenizerState) {
  const position = calculateTokenPosition(state, { keepBuffer: false })
  const endRange: Range = [
    position.range[1],
    position.range[1] + COMMENT_END.length,
  ]

  state.tokens.push({
    type: TokenTypes.CommentContent,
    value: state.accumulatedContent.value(),
    range: position.range,
    loc: position.loc,
  })

  // eslint-disable-next-line unicorn/prefer-single-call
  state.tokens.push({
    type: TokenTypes.CommentClose,
    value: state.decisionBuffer.value(),
    range: endRange,
    loc: state.sourceCode.getLocationOf(endRange),
  })

  state.accumulatedContent.clear()
  state.decisionBuffer.clear()
  state.currentContext = TokenizerContextTypes.Data
  state.sourceCode.next()
}

/**
 * Tokenize comment content until the closing delimiter.
 *
 * @param chars - Decision buffer ending at the current source character.
 * @param state - Mutable tokenizer state for this context.
 */
export function parse(chars: CharsBuffer, state: TokenizerState) {
  const value = chars.value()

  if (value === '---') {
    const end = state.sourceCode.index() + 1

    state.accumulatedContent.concat(new Chars('-', [end - 3, end - 2]))
    state.decisionBuffer.clear()
    state.decisionBuffer.concat(new Chars('--', [end - 2, end]))

    return state.sourceCode.next()
  }

  if (value === SPECIAL_CHAR.hyphen || value === '--') {
    return state.sourceCode.next()
  }

  if (value === COMMENT_END) {
    return parseCommentClose(state)
  }

  state.accumulatedContent.concatBuffer(state.decisionBuffer)
  state.decisionBuffer.clear()
  state.sourceCode.next()
}
