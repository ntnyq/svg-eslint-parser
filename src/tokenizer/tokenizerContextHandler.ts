import type { CharsBuffer } from './charsBuffer'
import type { TokenizerState } from './tokenizerState'

/**
 * Tokenizer handler for a single tokenizer context.
 */
export interface TokenizeHandler {
  /**
   * Handle the current buffered characters and update the tokenizer state.
   *
   * @param chars - Decision buffer ending at the current source character.
   * @param state - Mutable tokenizer state.
   */
  parse: (chars: CharsBuffer, state: TokenizerState) => void
  /**
   * Flush context-specific content when the source reaches EOF.
   *
   * @param state - Mutable tokenizer state with the cursor moved back from EOF.
   */
  handleContentEnd?: (state: TokenizerState) => void
}
