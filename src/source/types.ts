/**
 * AST node source range and location metadata.
 */
export interface Locations {
  /**
   * Start and end line and column positions.
   */
  loc: SourceLocation
  /**
   * Zero-based start and exclusive end offsets in the source.
   */
  range: Range
}

/**
 * One-based line and zero-based column position.
 */
export interface Position {
  /**
   * Zero-based column measured in UTF-16 code units.
   */
  column: number
  /**
   * One-based line number.
   */
  line: number
}

/**
 * Zero-based UTF-16 offsets in `[start, end]` form with an exclusive end.
 */
export type Range = [number, number]

/**
 * Start and end positions for a node or token.
 */
export interface SourceLocation {
  /**
   * Position immediately after the covered source.
   */
  end: Position
  /**
   * Position of the first covered character.
   */
  start: Position
}
