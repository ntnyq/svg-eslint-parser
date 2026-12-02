import type { SourceLocation } from './types'

/**
 * Copy a source location and its start and end positions.
 *
 * @param loc - Source location to clone
 * @returns Cloned location with new start and end objects
 */
export function cloneLocation(loc: SourceLocation): SourceLocation {
  return {
    start: {
      line: loc.start.line,
      column: loc.start.column,
    },
    end: {
      line: loc.end.line,
      column: loc.end.column,
    },
  }
}
