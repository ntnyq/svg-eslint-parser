import type { ErrorContext } from '../diagnostics/types'
import type { ConstructTreeContextTypes } from './constructTreeContextTypes'
import type {
  ContextualCDATANode,
  ContextualCommentNode,
  ContextualDoctypeNode,
  ContextualDocumentNode,
  ContextualElementNode,
  ContextualXMLDeclarationNode,
} from './contextualNode'

/**
 * Node owned by each construction context. Content can belong to the document
 * or an element; attributes continue to operate on their owning declaration.
 */
export interface ConstructTreeNodeMap {
  /**
   * Element that owns the current attribute.
   */
  Attribute: ContextualElementNode
  /**
   * Element whose attribute list is being built.
   */
  Attributes: ContextualElementNode
  /**
   * Element that owns the attribute receiving a value.
   */
  AttributeValue: ContextualElementNode
  /**
   * CDATA section whose text is being read.
   */
  CDATA: ContextualCDATANode
  /**
   * Comment whose content is being read.
   */
  Comment: ContextualCommentNode
  /**
   * Doctype declaration being built.
   */
  Doctype: ContextualDoctypeNode
  /**
   * Doctype that owns the current argument.
   */
  DoctypeAttribute: ContextualDoctypeNode
  /**
   * Doctype whose argument list is being built.
   */
  DoctypeAttributes: ContextualDoctypeNode
  /**
   * Element whose tag delimiters are being processed.
   */
  Tag: ContextualElementNode
  /**
   * Document or element that receives child nodes.
   */
  TagContent: ContextualDocumentNode | ContextualElementNode
  /**
   * Element receiving its tag name.
   */
  TagName: ContextualElementNode
  /**
   * XML declaration being built.
   */
  XMLDeclaration: ContextualXMLDeclarationNode
  /**
   * Declaration that owns the current attribute.
   */
  XMLDeclarationAttribute: ContextualXMLDeclarationNode
  /**
   * Declaration whose attribute list is being built.
   */
  XMLDeclarationAttributes: ContextualXMLDeclarationNode
  /**
   * Declaration that owns the attribute receiving a value.
   */
  XMLDeclarationAttributeValue: ContextualXMLDeclarationNode
}

/**
 * Immutable stack frame binding a context to its construction-time node.
 */
export type ConstructTreeContext<
  Kind extends ConstructTreeContextTypes = ConstructTreeContextTypes,
> = {
  [Type in Kind]: {
    /**
     * Node being built or populated in this frame.
     */
    readonly node: ConstructTreeNodeMap[Type]
    /**
     * Discriminant linking the frame to its permitted node type.
     */
    readonly type: Type
    /**
     * Enclosing construction frame, if one exists.
     */
    readonly parentRef?: ConstructTreeContext
  }
}[Kind]

/**
 * Construction state. Transitions replace the frame and index together while
 * nodes and diagnostics remain mutable. The frame is the only current-node owner.
 */
export interface ConstructTreeState<
  Kind extends ConstructTreeContextTypes = ConstructTreeContextTypes,
> {
  /**
   * Zero-based index of the next token to process.
   */
  readonly caretPosition: number
  /**
   * Active stack frame and the node it owns.
   */
  readonly currentContext: ConstructTreeContext<Kind>
  /**
   * Collector for construction errors and warnings.
   */
  readonly errorHandler: ErrorContext
  /**
   * Number of open tags for each name in the current construction stack.
   */
  readonly openTagCounts: Map<string, number>
  /**
   * Document node shared by all construction frames.
   */
  readonly rootNode: ContextualDocumentNode
}
