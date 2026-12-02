import type { Rule } from 'eslint'
import type { SVGRuleModule } from './types'

/**
 * Define a type-safe SVG rule while retaining compatibility with ESLint plugin
 * rule collections.
 *
 * @param rule - Rule definition with typed options, message IDs, and SVG listeners.
 * @returns The supplied rule with an ESLint-compatible type.
 *
 * @example
 * ```ts
 * import { defineSVGRule } from 'svg-eslint-parser'
 *
 * const rule = defineSVGRule({
 *   meta: { messages: { missingId: 'The path needs an id.' } },
 *   create(context) {
 *     return {
 *       Element(node) {
 *         const hasId = node.attributes.some(attr => attr.key?.value === 'id')
 *
 *         if (node.name === 'path' && !hasId) {
 *           context.report({ node, messageId: 'missingId' })
 *         }
 *       },
 *     }
 *   },
 * })
 * ```
 */
export function defineSVGRule<
  Options extends unknown[] = [],
  MessageIds extends string = string,
>(
  rule: SVGRuleModule<Options, MessageIds>,
): SVGRuleModule<Options, MessageIds> & Rule.RuleModule {
  return rule as SVGRuleModule<Options, MessageIds> & Rule.RuleModule
}
