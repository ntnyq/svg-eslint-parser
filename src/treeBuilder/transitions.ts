import type { ConstructTreeContextTypes } from './constructTreeContextTypes'
import type {
  ConstructTreeContext,
  ConstructTreeNodeMap,
  ConstructTreeState,
} from './constructTreeState'

/**
 * Create a frame with a node valid for its context.
 *
 * @param type - Kind of construction context to create.
 * @param node - Node associated with that context kind.
 * @param parentRef - Enclosing frame, when one exists.
 * @returns Frame binding the context kind to its node.
 */
export function createContext<Kind extends ConstructTreeContextTypes>(
  type: Kind,
  node: ConstructTreeNodeMap[NoInfer<Kind>],
  parentRef?: ConstructTreeContext,
): ConstructTreeContext<Kind> {
  // The generic map preserves the type/node correlation of the frame union.
  const context = {
    type,
    node,
    parentRef,
  }

  return context as ConstructTreeContext<Kind>
}

/**
 * Consume exactly one token, optionally entering or leaving a context.
 *
 * @param state - State before consuming the current token.
 * @param context - Frame to activate. Defaults to the current frame.
 * @returns State with the selected frame and token index advanced by one.
 */
export function consume(
  state: ConstructTreeState,
  context: ConstructTreeContext = state.currentContext,
): ConstructTreeState {
  return {
    ...state,
    currentContext: context,
    caretPosition: state.caretPosition + 1,
  }
}

/**
 * Reprocess the same token in another frame. Progress is checked by the driver.
 *
 * @param state - State for the token being reprocessed.
 * @param context - Frame that will handle the same token next.
 * @returns State with the new frame and the same token index.
 */
export function reprocess(
  state: ConstructTreeState,
  context: ConstructTreeContext,
): ConstructTreeState {
  return {
    ...state,
    currentContext: context,
  }
}

/**
 * Restore an ancestor frame, rejecting attempts to leave the document context.
 *
 * @param state - State whose active frame is the starting point.
 * @param levels - Number of frames to ascend. Defaults to `1`.
 * @returns The frame at the requested level.
 * @throws {Error} If the requested ancestor is above the root frame.
 */
export function getParentContext(
  state: ConstructTreeState,
  levels = 1,
): ConstructTreeContext {
  let context = state.currentContext

  for (let index = 0; index < levels; index++) {
    if (!context.parentRef) {
      throw new Error(`Cannot leave root construction context ${context.type}.`)
    }

    context = context.parentRef
  }

  return context
}
