import { getChildNodes } from './getChildNodes'
import type { AnyNode } from './types'

/**
 * Optional entry and exit hooks for depth-first AST traversal.
 */
export type ASTVisitor = {
  /**
   * Called before visiting a node's children.
   *
   * @param node - Node being entered.
   * @param parent - Parent of the node, or `null` at the root by default.
   * @returns `false` to skip the children while still invoking the leave hook.
   */
  enter?: (node: AnyNode, parent: AnyNode | null) => void | boolean
  /**
   * Called after visiting or skipping a node's children.
   *
   * @param node - Node being left.
   * @param parent - Parent of the node, or `null` at the root by default.
   */
  leave?: (node: AnyNode, parent: AnyNode | null) => void
}

interface TraversalFrame {
  /**
   * AST node to visit.
   */
  node: AnyNode
  /**
   * Parent passed to the visitor, or `null` at the root.
   */
  parent: AnyNode | null
  /**
   * Whether this frame invokes the leave hook.
   */
  leaving: boolean
}

/**
 * Traverse the AST depth-first with entry and exit hooks.
 *
 * @param node - Root of the traversal.
 * @param visitor - Visitor object with entry and exit hooks.
 * @param parent - Parent passed to the hooks for the starting node. Defaults to `null`.
 *
 * @example
 * ```ts
 * import { NodeTypes, parse, traverseAST } from 'svg-eslint-parser'
 *
 * traverseAST(parse('<svg><defs><path/></defs><rect/></svg>'), {
 *   enter(node) {
 *     if (node.type === NodeTypes.Element && node.name === 'defs') {
 *       return false
 *     }
 *   },
 * })
 * ```
 */
export function traverseAST(
  node: AnyNode,
  visitor: ASTVisitor,
  parent: AnyNode | null = null,
) {
  const stack: TraversalFrame[] = [{ node, parent, leaving: false }]

  while (stack.length > 0) {
    const frame = stack.pop()

    if (!frame) {
      continue
    }

    if (frame.leaving) {
      visitor.leave?.(frame.node, frame.parent)
      continue
    }

    const shouldTraverseChildren =
      visitor.enter?.(frame.node, frame.parent) !== false

    if (visitor.leave) {
      stack.push({ ...frame, leaving: true })
    }

    if (shouldTraverseChildren) {
      const children = getChildNodes(frame.node)

      for (let index = children.length - 1; index >= 0; index--) {
        stack.push({
          node: children[index],
          parent: frame.node,
          leaving: false,
        })
      }
    }
  }
}

/**
 * Call a callback for each AST node in depth-first preorder.
 *
 * @param node - Root of the traversal.
 * @param callback - Called with each node and its parent, starting at the root.
 */
export function walkAST(
  node: AnyNode,
  callback: (node: AnyNode, parent: AnyNode | null) => void,
) {
  traverseAST(node, {
    enter: callback,
  })
}
