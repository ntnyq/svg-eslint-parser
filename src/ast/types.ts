import type { Locations } from '../source/types'
import type { AnyToken, Token } from '../tokenizer/token'
import type { TokenTypes } from '../tokenizer/tokenTypes'
import type { NodeTypes } from './nodeTypes'

/**
 * Base shape shared by all AST nodes.
 */
export interface BaseNode extends Locations {
  /**
   * Discriminant identifying the AST node kind.
   */
  type: NodeTypes
}

/**
 * Leaf AST node that stores a string value.
 */
export interface SimpleNode<T extends NodeTypes> extends BaseNode {
  /**
   * Discriminant for this leaf node.
   */
  type: T
  /**
   * String content represented by the leaf node.
   */
  value: string
}

/**
 * Text content between SVG/XML nodes.
 */
export type TextNode = SimpleNode<NodeTypes.Text>

/**
 * Raw character data from a CDATA section.
 */
export type CDATANode = SimpleNode<NodeTypes.CDATA>

/**
 * ESLint-compatible comment object.
 */
export interface ESLintComment extends Locations {
  /**
   * ESLint comment style. SVG/XML comments use `'Block'`.
   */
  type: 'Block' | 'Line'
  /**
   * Comment text between the delimiters.
   */
  value: string
}

/**
 * Attribute key node.
 */
export type AttributeKeyNode = SimpleNode<NodeTypes.AttributeKey>

/**
 * Attribute value node.
 */
export type AttributeValueNode = SimpleNode<NodeTypes.AttributeValue>

/**
 * Element attribute node.
 */
export interface AttributeNode extends BaseNode {
  /**
   * Discriminant for an element attribute.
   */
  type: NodeTypes.Attribute
  /**
   * Attribute name, absent when recovery preserves a nameless assignment.
   */
  key?: AttributeKeyNode
  /**
   * Opening quote used around the value, if present.
   */
  quoteChar?: '"' | "'" | undefined
  /**
   * Value node, if the tokenizer produced a value.
   */
  value?: AttributeValueNode
}

/**
 * SVG/XML comment node.
 */
export interface CommentNode extends BaseNode {
  /**
   * Raw text between the comment delimiters.
   */
  content: string
  /**
   * Discriminant for a comment.
   */
  type: NodeTypes.Comment
  /**
   * Comment text, equivalent to `content`.
   */
  value: string
}

/**
 * Doctype attribute value node.
 */
export type DoctypeAttributeValueNode =
  SimpleNode<NodeTypes.DoctypeAttributeValue>

/**
 * Doctype attribute node.
 */
export interface DoctypeAttributeNode extends BaseNode {
  /**
   * Discriminant for a doctype attribute.
   */
  type: NodeTypes.DoctypeAttribute
  /**
   * Opening quote used around the doctype value, if present.
   */
  quoteChar?: '"' | "'" | undefined
  /**
   * Value node, if present in the declaration.
   */
  value?: DoctypeAttributeValueNode
}
/**
 * Doctype declaration node.
 */
export interface DoctypeNode extends BaseNode {
  /**
   * Doctype arguments in source order, including the declared root name.
   */
  attributes: DoctypeAttributeNode[]
  /**
   * Discriminant for a doctype declaration.
   */
  type: NodeTypes.Doctype
  /**
   * Closing delimiter token, if the declaration was closed.
   */
  close?: Token<TokenTypes.DoctypeClose>
  /**
   * Raw content between the internal subset's square brackets, if present.
   */
  internalSubset?: string
  /**
   * Source delimiters retained as token metadata, outside AST traversal.
   */
  open?: Token<TokenTypes.DoctypeOpen>
}

/**
 * SVG/XML element node.
 */
export interface ElementNode extends BaseNode {
  /**
   * Element attributes in source order.
   */
  attributes: AttributeNode[]
  /**
   * Child nodes in source order.
   */
  children: ElementChildNode[]
  /**
   * Tag name as written, including any namespace prefix.
   */
  name: string
  /**
   * Whether the opening tag ends with `/>`.
   */
  selfClosing: boolean
  /**
   * Discriminant for an element.
   */
  type: NodeTypes.Element
  /**
   * Closing tag token, if one was attached to this element.
   */
  close?: Token<TokenTypes.CloseTag>
  /**
   * Token ending the opening tag, if available during recovery.
   */
  openEnd?: Token<TokenTypes.OpenTagEnd>
  /**
   * Source tag delimiters, absent when recovery cannot construct them.
   * These tokens are metadata and are not AST children.
   */
  openStart?: Token<TokenTypes.OpenTagStart>
}

/**
 * XML processing instruction.
 */
export interface ProcessingInstructionNode extends BaseNode {
  /**
   * Target name immediately after the opening delimiter.
   */
  target: string
  /**
   * Discriminant for a processing instruction.
   */
  type: NodeTypes.ProcessingInstruction
  /**
   * Instruction data with surrounding XML whitespace removed.
   */
  value: string
}

/**
 * XML declaration attribute key node.
 */
export type XMLDeclarationAttributeKeyNode =
  SimpleNode<NodeTypes.XMLDeclarationAttributeKey>

/**
 * XML declaration attribute value node.
 */
export type XMLDeclarationAttributeValueNode =
  SimpleNode<NodeTypes.XMLDeclarationAttributeValue>

/**
 * XML declaration attribute node.
 */
export interface XMLDeclarationAttributeNode extends BaseNode {
  /**
   * Discriminant for an XML declaration attribute.
   */
  type: NodeTypes.XMLDeclarationAttribute
  /**
   * Declaration attribute name, absent for a recovered nameless assignment.
   */
  key?: XMLDeclarationAttributeKeyNode
  /**
   * Opening quote used around the declaration value, if present.
   */
  quoteChar?: '"' | "'" | undefined
  /**
   * Declaration value node, if one was emitted.
   */
  value?: XMLDeclarationAttributeValueNode
}
/**
 * XML declaration node.
 */
export interface XMLDeclarationNode extends BaseNode {
  /**
   * Declaration attributes in source order.
   */
  attributes: XMLDeclarationAttributeNode[]
  /**
   * Discriminant for an XML declaration.
   */
  type: NodeTypes.XMLDeclaration
}

/**
 * Parser recovery error node.
 */
export interface ErrorNode extends BaseNode {
  /**
   * Machine-readable code describing the recovery error.
   */
  code: string
  /**
   * Human-readable description of the recovery error.
   */
  message: string
  /**
   * Discriminant for a recovery error node.
   */
  type: NodeTypes.Error
  /**
   * AST node recovered from the affected source, when available.
   */
  recoveredNode?: AnyNode
}

/**
 * Node types allowed as direct document children.
 */
export type DocumentChildNode =
  | CDATANode
  | CommentNode
  | DoctypeNode
  | ElementNode
  | ProcessingInstructionNode
  | TextNode
  | XMLDeclarationNode

/**
 * Node types allowed as element children.
 */
export type ElementChildNode =
  | CDATANode
  | CommentNode
  | ElementNode
  | ProcessingInstructionNode
  | TextNode

/**
 * ESLint program wrapper around the SVG document.
 */
export interface Program extends BaseNode {
  /**
   * Empty statement list required by ESLint's program shape.
   */
  body: []
  /**
   * SVG/XML comments converted to ESLint comment objects.
   */
  comments: ESLintComment[]
  /**
   * Parsed SVG/XML document.
   */
  document: DocumentNode
  /**
   * Source tokens with comment tokens omitted.
   */
  tokens: AnyToken[]
  /**
   * Discriminant for the ESLint program wrapper.
   */
  type: NodeTypes.Program
}

/**
 * Root SVG document node.
 */
export interface DocumentNode extends BaseNode {
  /**
   * Top-level nodes in source order.
   */
  children: DocumentChildNode[]
  /**
   * Discriminant for the document root.
   */
  type: NodeTypes.Document
}

/**
 * Union of every parser AST node.
 */
export type AnyNode =
  | AttributeKeyNode
  | AttributeNode
  | AttributeValueNode
  | CDATANode
  | CommentNode
  | DoctypeAttributeNode
  | DoctypeAttributeValueNode
  | DoctypeNode
  | DocumentNode
  | ElementNode
  | ErrorNode
  | ProcessingInstructionNode
  | Program
  | TextNode
  | XMLDeclarationAttributeKeyNode
  | XMLDeclarationAttributeNode
  | XMLDeclarationAttributeValueNode
  | XMLDeclarationNode
