import { first, last } from './firstLast'
import type { Chars } from './chars'

/**
 * Mutable buffer used by tokenizer handlers while deciding token boundaries.
 */
export class CharsBuffer {
  /**
   * Buffered source chunks in insertion order.
   */
  public charsBuffer: Chars[] = []

  /**
   * Append a character wrapper to the buffer.
   *
   * @param chars - Source characters to merge into the last buffered chunk.
   */
  public concat(chars: Chars) {
    const lastChunk = this.last()

    if (lastChunk) {
      lastChunk.append(chars)
    } else {
      this.charsBuffer.push(chars)
    }
  }

  /**
   * Append another buffer without merging its entries.
   *
   * @param buffer - Buffer whose entries to append.
   */
  public concatBuffer(buffer: CharsBuffer) {
    this.charsBuffer.push(...buffer.charsBuffer)
  }

  /**
   * Get the total buffered character length.
   */
  public length(): number {
    return this.charsBuffer
      .map(chars => chars.length())
      .reduce((a, b) => a + b, 0)
  }

  /**
   * Clear all buffered characters.
   */
  public clear() {
    this.charsBuffer = []
  }

  /**
   * Get the concatenated buffered string.
   */
  public value() {
    return this.charsBuffer.map(chars => chars.value).join('')
  }

  /**
   * Get the last buffered character wrapper, or `undefined` if empty.
   */
  public last(): Chars {
    return last(this.charsBuffer)
  }

  /**
   * Get the first buffered character wrapper, or `undefined` if empty.
   */
  public first(): Chars {
    return first(this.charsBuffer)
  }

  /**
   * Remove the last buffered entry.
   */
  public removeLast() {
    this.charsBuffer.splice(-1, 1)
  }

  /**
   * Remove the first buffered entry.
   */
  public removeFirst() {
    this.charsBuffer.splice(0, 1)
  }

  /**
   * Replace this buffer's entries with a shallow copy of another buffer's entries.
   *
   * @param other - Buffer whose entries to copy.
   */
  public replace(other: CharsBuffer) {
    this.charsBuffer = [...other.charsBuffer]
  }
}
