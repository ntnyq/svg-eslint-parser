import type { Range } from '../source/types'

/**
 * Buffered source characters with their source range.
 */
export class Chars {
  /**
   * Pair buffered source text with its offsets.
   *
   * @param value - Buffered text.
   * @param range - Zero-based start and exclusive end offsets.
   */
  constructor(
    public value: string,
    public range: Range,
  ) {}

  /**
   * Append adjacent characters into this range.
   *
   * @param chars - Characters to append, with the new end offset.
   */
  public append(chars: Chars) {
    this.value += chars.value
    this.range[1] = chars.range[1]
  }

  /**
   * Compare the buffered value with raw text.
   *
   * @param chars - Text to compare with the buffered value.
   * @returns Whether the strings are equal.
   */
  public equals(chars: string): boolean {
    return this.value === chars
  }

  /**
   * Get the buffered string length.
   */
  public length() {
    return this.value.length
  }
}
