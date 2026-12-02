const WHITESPACE_CHARS = new Set([' ', '\n', '\r', '\t'])

/**
 * Check if a character is whitespace (space, newline, return, or tab)
 * @param char - Character to check
 * @returns True if character is whitespace
 */
export function isWhitespace(char: string) {
  return WHITESPACE_CHARS.has(char)
}

export function trimXMLWhitespace(value: string): string {
  let start = 0
  let end = value.length

  while (start < end && isWhitespace(value[start])) {
    start++
  }

  while (end > start && isWhitespace(value[end - 1])) {
    end--
  }

  return value.slice(start, end)
}
