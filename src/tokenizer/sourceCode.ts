import { LineIndex } from '../source/lineIndex'
import { Chars } from './chars'
import type { Range, SourceLocation } from '../source/types'

/**
 * Cursor-based view over source text for tokenizer handlers.
 */
export class SourceCode {
  private offset = 0
  private readonly lineIndex: LineIndex

  /**
   * Initialize a cursor at the start of the source.
   *
   * @param source - Source text to tokenize.
   */
  public constructor(public readonly source: string) {
    this.lineIndex = new LineIndex(source)
  }

  /**
   * Convert a character range to source locations.
   *
   * @param range - Zero-based start and exclusive end offsets.
   * @returns Line and column positions for both boundaries.
   */
  public getLocationOf(range: Range): SourceLocation {
    return {
      start: this.lineIndex.getPosition(range[0]),
      end: this.lineIndex.getPosition(range[1]),
    }
  }

  /**
   * Get the current character wrapper.
   */
  public current(): Chars {
    return new Chars(this.source[this.offset], [this.offset, this.offset + 1])
  }

  /**
   * Advance to the next character.
   */
  public next() {
    this.offset++
  }

  /**
   * Move back to the previous character.
   */
  public prev() {
    this.offset--
  }

  /**
   * Check whether the cursor has reached the end of source.
   */
  public isEof() {
    return this.offset >= this.source.length
  }

  /**
   * Get the current zero-based character index.
   */
  public index() {
    return this.offset
  }
}
