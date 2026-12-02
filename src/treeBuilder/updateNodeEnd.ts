import type { Locations } from '../source/types'

/**
 * Update a node's end position and location from a source span.
 * @param node - Node to update
 * @param span - Source span containing the new end position
 */
export function updateNodeEnd(node: Locations, span: Locations) {
  node.range[1] = span.range[1]
  node.loc.end = {
    ...span.loc.end,
  }
}
