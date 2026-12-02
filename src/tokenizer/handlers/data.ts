import {
  CDATA_START,
  COMMENT_START,
  RE_OPEN_TAG_START,
  XML_DECLARATION_START,
} from '../../syntax/constants'
import { isWhitespace } from '../../syntax/xmlWhitespace'
import { calculateTokenPosition } from '../calculateTokenPosition'
import { Chars } from '../chars'
import { SPECIAL_CHAR } from '../specialChar'
import { TokenizerContextTypes } from '../tokenizerContextTypes'
import { TokenTypes } from '../tokenTypes'
import type { Range } from '../../source/types'
import type { CharsBuffer } from '../charsBuffer'
import type { Token } from '../token'
import type { TokenizerState } from '../tokenizerState'

const INCOMPLETE_DOCTYPE_CHARS = new Set([
  '<!',
  '<!D',
  '<!DO',
  '<!DOC',
  // cSpell: disable
  '<!DOCT',
  '<!DOCTY',
  // cSpell: enable
  '<!DOCTYP',
])

const INCOMPLETE_CDATA_START_CHARS = new Set([
  '<![',
  '<![C',
  '<![CD',
  '<![CDA',
  // cSpell: disable-next-line
  '<![CDAT',
  '<![CDATA',
])

const INCOMPLETE_COMMENT_START_CHARS = new Set([
  SPECIAL_CHAR.openingCorner,
  '<!',
  '<!-',
])

const INCOMPLETE_XML_DECLARATION_START_CHARS = new Set([
  SPECIAL_CHAR.openingCorner,
  '<?',
  '<?x',
  '<?xm',
  '<?xml',
])

function generateTextToken(state: TokenizerState): Token<TokenTypes.Text> {
  const position = calculateTokenPosition(state, { keepBuffer: false })

  return {
    type: TokenTypes.Text,
    value: state.accumulatedContent.value(),
    range: position.range,
    loc: position.loc,
  }
}

function isIncompleteDoctype(chars: string) {
  return INCOMPLETE_DOCTYPE_CHARS.has(chars.toUpperCase())
}

function parseOpeningCornerBraceWithText(state: TokenizerState) {
  if (state.accumulatedContent.length() !== 0) {
    state.tokens.push(generateTextToken(state))
  }

  state.accumulatedContent.replace(state.decisionBuffer)
  state.decisionBuffer.clear()
  state.currentContext = TokenizerContextTypes.OpenTagStart
  state.sourceCode.next()
}

function parseOpeningCornerBraceWithSlash(state: TokenizerState) {
  if (state.accumulatedContent.length() !== 0) {
    state.tokens.push(generateTextToken(state))
  }

  state.accumulatedContent.replace(state.decisionBuffer)
  state.decisionBuffer.clear()
  state.currentContext = TokenizerContextTypes.CloseTag
  state.sourceCode.next()
}

function parseCommentOpen(state: TokenizerState) {
  if (state.accumulatedContent.length() !== 0) {
    state.tokens.push(generateTextToken(state))
  }

  const range: Range = [
    state.sourceCode.index() - (COMMENT_START.length - 1),
    state.sourceCode.index() + 1,
  ]

  state.tokens.push({
    type: TokenTypes.CommentOpen,
    value: state.decisionBuffer.value(),
    range,
    loc: state.sourceCode.getLocationOf(range),
  })

  state.accumulatedContent.clear()
  state.decisionBuffer.clear()
  state.currentContext = TokenizerContextTypes.CommentContent
  state.sourceCode.next()
}

function parseCDATAOpen(state: TokenizerState) {
  if (state.accumulatedContent.length() !== 0) {
    state.tokens.push(generateTextToken(state))
  }

  const range: Range = [
    state.sourceCode.index() - (CDATA_START.length - 1),
    state.sourceCode.index() + 1,
  ]

  state.tokens.push({
    type: TokenTypes.CDATAOpen,
    value: state.decisionBuffer.value(),
    range,
    loc: state.sourceCode.getLocationOf(range),
  })

  state.accumulatedContent.clear()
  state.decisionBuffer.clear()
  state.currentContext = TokenizerContextTypes.CDATAContent
  state.sourceCode.next()
}

function parseDoctypeOpen(state: TokenizerState) {
  if (state.accumulatedContent.length() !== 0) {
    state.tokens.push(generateTextToken(state))
  }

  state.accumulatedContent.replace(state.decisionBuffer)
  state.decisionBuffer.clear()
  state.currentContext = TokenizerContextTypes.DoctypeOpen
  state.sourceCode.next()
}

function parseXMLDeclarationOpen(state: TokenizerState) {
  if (state.accumulatedContent.length() !== 0) {
    state.tokens.push(generateTextToken(state))
  }

  const range: Range = [
    state.sourceCode.index() - XML_DECLARATION_START.length,
    state.sourceCode.index(),
  ]

  state.tokens.push({
    type: TokenTypes.XMLDeclarationOpen,
    value: XML_DECLARATION_START,
    range,
    loc: state.sourceCode.getLocationOf(range),
  })

  state.accumulatedContent.clear()
  state.decisionBuffer.clear()
  state.currentContext = TokenizerContextTypes.XMLDeclarationAttributes
}

function parseProcessingInstructionOpen(state: TokenizerState) {
  if (state.accumulatedContent.length() !== 0) {
    state.tokens.push(generateTextToken(state))
  }

  state.accumulatedContent.replace(state.decisionBuffer)
  state.decisionBuffer.clear()

  if (state.accumulatedContent.value() === '<??') {
    const index = state.sourceCode.index()

    state.accumulatedContent.clear()
    state.accumulatedContent.concat(new Chars('<?', [index - 2, index]))
    state.decisionBuffer.concat(state.sourceCode.current())
  }

  state.currentContext = TokenizerContextTypes.ProcessingInstruction
  state.sourceCode.next()
}

/**
 * Tokenize top-level text and dispatch into markup-specific contexts.
 *
 * @param chars - Decision buffer ending at the current source character.
 * @param state - Mutable tokenizer state for this context.
 */
export function parse(chars: CharsBuffer, state: TokenizerState) {
  const value = chars.value()

  if (value === CDATA_START) {
    return parseCDATAOpen(state)
  }

  if (INCOMPLETE_CDATA_START_CHARS.has(value)) {
    return state.sourceCode.next()
  }

  if (INCOMPLETE_XML_DECLARATION_START_CHARS.has(value)) {
    return state.sourceCode.next()
  }

  if (value.startsWith(XML_DECLARATION_START)) {
    const boundary = value.slice(XML_DECLARATION_START.length)

    if (
      boundary.length === 1 &&
      (isWhitespace(boundary) || boundary === SPECIAL_CHAR.question)
    ) {
      return parseXMLDeclarationOpen(state)
    }

    return parseProcessingInstructionOpen(state)
  }

  if (value.startsWith('<?')) {
    return parseProcessingInstructionOpen(state)
  }

  // The cursor advances by UTF-16 code unit; wait for a complete code point.
  if (/^<[\uD800-\uDBFF]$/u.test(value)) {
    return state.sourceCode.next()
  }

  if (RE_OPEN_TAG_START.test(value)) {
    return parseOpeningCornerBraceWithText(state)
  }

  if (value === '</') {
    return parseOpeningCornerBraceWithSlash(state)
  }

  if (INCOMPLETE_COMMENT_START_CHARS.has(value)) {
    return state.sourceCode.next()
  }

  if (value === COMMENT_START) {
    return parseCommentOpen(state)
  }

  if (isIncompleteDoctype(value)) {
    return state.sourceCode.next()
  }

  if (value.toUpperCase() === '<!DOCTYPE') {
    return parseDoctypeOpen(state)
  }

  if (value.endsWith('<')) {
    const index = state.sourceCode.index()

    state.accumulatedContent.concat(
      new Chars(value.slice(0, -1), [index - value.length + 1, index]),
    )
    state.decisionBuffer.clear()
    state.decisionBuffer.concat(state.sourceCode.current())
    state.sourceCode.next()

    return
  }

  state.accumulatedContent.concatBuffer(state.decisionBuffer)
  state.decisionBuffer.clear()
  state.sourceCode.next()
}

/**
 * Flush buffered text when the source ends in data context.
 *
 * @param state - Tokenizer state containing the pending text.
 */
export function handleContentEnd(state: TokenizerState) {
  const textContent =
    state.accumulatedContent.value() + state.decisionBuffer.value()

  if (textContent.length !== 0) {
    const end = state.sourceCode.source.length
    const range: Range = [end - textContent.length, end]

    state.tokens.push({
      type: TokenTypes.Text,
      value: textContent,
      range,
      loc: state.sourceCode.getLocationOf(range),
    })
  }
}
