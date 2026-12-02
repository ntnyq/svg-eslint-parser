import type { Rule, SourceCode } from 'eslint'
import type { NodeTypes } from '../ast/nodeTypes'
import type { AnyNode, Program } from '../ast/types'
import type { ParseDiagnostic } from '../diagnostics/types'
import type { AnyToken } from '../tokenizer/token'

/**
 * Raw parser node lookup keyed by each AST `type` value.
 */
export type SVGNodeMap = {
  [Node in AnyNode as Node['type']]: Node
}

/**
 * ESLint listener nodes, including the parent link added during traversal.
 */
export type SVGRuleNodeMap = {
  [Type in keyof SVGNodeMap]: SVGNodeMap[Type] extends Program
    ? SVGNodeMap[Type] & {
        /**
         * Parent of the root program, which is always `null`.
         */
        parent: null
      }
    : SVGNodeMap[Type] & {
        /**
         * Enclosing AST node assigned by ESLint.
         */
        parent: SVGRuleNodeMap[keyof SVGNodeMap]
      }
}

type SVGRuleEntryListener = {
  [Type in keyof SVGRuleNodeMap]?: (node: SVGRuleNodeMap[Type]) => void
}

type SVGRuleExitListener = {
  [Type in keyof SVGRuleNodeMap as `${string & Type}:exit`]?: (
    node: SVGRuleNodeMap[Type],
  ) => void
}

/**
 * Type-safe ESLint listener map for every SVG AST node and exit event.
 */
export type SVGRuleListener = SVGRuleEntryListener & SVGRuleExitListener

/**
 * ESLint SourceCode specialized with this parser's AST, tokens, and services.
 */
export interface SVGSourceCode extends Omit<
  SourceCode,
  'ast' | 'getText' | 'getTokens' | 'parserServices'
> {
  /**
   * ESLint program wrapping the SVG document.
   */
  ast: Program
  /**
   * SVG-specific services and diagnostics returned by the parser.
   */
  parserServices: SVGParserServices

  /**
   * Read source text for a node or the entire document.
   *
   * @param node - Node whose range to read. Omit to read the entire source.
   * @param beforeCount - Number of characters to include before the node. Defaults to `0`.
   * @param afterCount - Number of characters to include after the node. Defaults to `0`.
   * @returns Source text covered by the requested range.
   */
  getText(node?: AnyNode, beforeCount?: number, afterCount?: number): string
  /**
   * Read tokens covered by a node's range.
   *
   * @param node - Node whose tokens to read.
   * @param beforeCount - Number of preceding tokens to include. Defaults to `0`.
   * @param afterCount - Number of following tokens to include. Defaults to `0`.
   * @returns Tokens in source order.
   */
  getTokens(
    node: AnyNode,
    beforeCount?: number,
    afterCount?: number,
  ): AnyToken[]
}

/**
 * ESLint rule context specialized for SVG rules.
 */
export interface SVGRuleContext<
  Options extends unknown[] = [],
  MessageIds extends string = string,
> extends Omit<Rule.RuleContext, 'options' | 'report' | 'sourceCode'> {
  /**
   * Configured options for the rule, typed as its option tuple.
   */
  options: Options
  /**
   * Source text and parser data available to the rule.
   */
  sourceCode: SVGSourceCode

  /**
   * Report an ESLint finding on an SVG AST node.
   *
   * @param descriptor - Report details, including the node and an optional typed message ID.
   */
  report(
    descriptor: Omit<Rule.ReportDescriptor, 'messageId' | 'node'> & {
      /**
       * SVG AST node associated with the report.
       */
      node: AnyNode
      /**
       * Key of a message template declared by the rule.
       */
      messageId?: MessageIds
    },
  ): void
}

type SVGRuleMetaData<MessageIds extends string> = Omit<
  NonNullable<Rule.RuleModule['meta']>,
  'messages'
> & {
  /**
   * Message templates keyed by the rule's declared message IDs.
   */
  messages?: Record<MessageIds, string>
}

/**
 * ESLint rule module with contextual SVG node, option, and message-ID types.
 */
export type SVGRuleModule<
  Options extends unknown[] = [],
  MessageIds extends string = string,
> = Omit<Rule.RuleModule, 'create' | 'meta'> & {
  /**
   * ESLint metadata, including the rule's message templates and option schema.
   */
  meta?: SVGRuleMetaData<MessageIds>
  /**
   * Create listeners for a single lint run.
   *
   * @param context - ESLint context specialized for SVG nodes and rule options.
   * @returns Entry and exit listeners keyed by node type.
   */
  create(context: SVGRuleContext<Options, MessageIds>): SVGRuleListener
}

/**
 * All node-type strings accepted by typed SVG listeners.
 */
export type SVGRuleNodeType = NodeTypes & keyof SVGRuleNodeMap

/**
 * Parser services exposed to ESLint rules through `context.sourceCode`.
 */
export interface SVGParserServices {
  /**
   * Parse errors collected in recovery mode, ordered by source position.
   */
  errors: ParseDiagnostic[]
  /**
   * Marker identifying a result produced by the SVG parser.
   */
  isSVG: true
  /**
   * Parse warnings ordered by source position.
   */
  warnings: ParseDiagnostic[]
}

/**
 * ESLint parser result containing the SVG program and parser metadata.
 *
 * @see {@link https://eslint.org/docs/latest/extend/custom-parsers#parseforeslint-return-object}
 */
export interface ParseForESLintResult {
  /**
   * ESLint program that contains the SVG document.
   */
  ast: Program
  /**
   * Always `null` for the SVG program.
   */
  scopeManager: null
  /**
   * SVG parser marker and diagnostics exposed to rules.
   */
  services: SVGParserServices
  /**
   * Child property names ESLint uses to traverse the SVG AST.
   */
  visitorKeys: SourceCode.VisitorKeys
}
