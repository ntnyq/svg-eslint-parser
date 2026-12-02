import { Linter } from 'eslint'
import { describe, expect, it } from 'vitest'
import * as parser from '../src'
import { defineSVGRule, findNodesByType, NodeTypes } from '../src'
import { tokenize } from '../src/tokenizer'
import { constructTree } from '../src/treeBuilder'
import type { SVGParserServices, SVGRuleNodeMap } from '../src'

const observations = {
  exitedElementNames: [] as string[],
  parentName: '',
  programVisited: false,
  servicesAreSVG: false,
  sourceText: '',
  tokenCount: 0,
}

function resetObservations() {
  observations.exitedElementNames = []
  observations.parentName = ''
  observations.programVisited = false
  observations.servicesAreSVG = false
  observations.sourceText = ''
  observations.tokenCount = 0
}

const requireCircleRadius = defineSVGRule<[], 'missingRadius'>({
  meta: {
    type: 'problem',
    docs: {
      description: 'Require a radius on circle elements.',
    },
    schema: [],
    messages: {
      missingRadius: 'Circle elements require an r attribute.',
    },
  },
  create(context) {
    return {
      Program(node) {
        observations.programVisited = node.document.type === NodeTypes.Document
      },
      Element(node) {
        const services: SVGParserServices = context.sourceCode.parserServices

        observations.servicesAreSVG = services.isSVG

        if (node.name === '__compile_only__') {
          // @ts-expect-error Invalid message IDs are rejected by SVGRuleContext.
          context.report({ node, messageId: 'unknownMessage' })
        }

        if (node.name !== 'circle') {
          return
        }

        const parent: SVGRuleNodeMap[keyof SVGRuleNodeMap] = node.parent

        if (parent.type === NodeTypes.Element) {
          observations.parentName = parent.name
        }

        observations.sourceText = context.sourceCode.getText(node)
        observations.tokenCount = context.sourceCode.getTokens(node).length

        if (!node.attributes.some(attribute => attribute.key?.value === 'r')) {
          context.report({
            node,
            messageId: 'missingRadius',
          })
        }
      },
      'Element:exit': function (node) {
        observations.exitedElementNames.push(node.name)
      },
    }
  },
})

const config: Linter.Config = {
  files: ['**/*.svg'],
  languageOptions: {
    parser,
  },
  plugins: {
    test: {
      rules: {
        'require-circle-radius': requireCircleRadius,
      },
    },
  },
  rules: {
    'test/require-circle-radius': 'error',
  },
}

describe('ESLint integration', () => {
  it('exposes diagnostics in source order to rules in recovery mode', () => {
    const source = '<svg a="1" a="2"><g><!-- unfinished'
    let errors: SVGParserServices['errors'] = []
    const inspectDiagnostics = defineSVGRule({
      meta: { schema: [] },
      create(context) {
        return {
          Program() {
            errors = context.sourceCode.parserServices.errors
          },
        }
      },
    })
    const messages = new Linter().verify(
      source,
      {
        files: ['**/*.svg'],
        languageOptions: { parser, parserOptions: { errorRecovery: true } },
        plugins: { test: { rules: { diagnostics: inspectDiagnostics } } },
        rules: { 'test/diagnostics': 'error' },
      },
      'diagnostics.svg',
    )

    expect(messages).toEqual([])
    expect(errors.map(error => [error.type, error.range[0]])).toEqual([
      ['UnclosedTag', 0],
      ['DuplicateAttribute', source.lastIndexOf('a=')],
      ['UnclosedTag', source.indexOf('<g>')],
      ['MalformedComment', source.indexOf('<!--')],
    ])
  })

  it('reports the first ordered diagnostic with ESLint line and column conventions', () => {
    const messages = new Linter().verify(
      '<svg>\n  <g></svg>',
      config,
      'broken.svg',
    )

    expect(messages).toEqual([
      expect.objectContaining({
        fatal: true,
        message: expect.stringContaining('Unclosed tag "g"'),
        line: 2,
        column: 3,
      }),
    ])
  })

  it.each([
    {
      source:
        '<svg>\r\n  <!-- 注释 -->\r\n  <g>é😀 &amp;<![CDATA[x < y]]></g>\r\n</svg>',
      expectedText: '<g>é😀 &amp;<![CDATA[x < y]]></g>',
      expectedTokens: [
        '<g',
        '>',
        'é😀 &amp;',
        '<![CDATA[',
        'x < y',
        ']]>',
        '</g>',
      ],
      expectedComments: ['<!-- 注释 -->'],
      expectedErrors: [],
    },
    {
      source: '<svg>\r\n  <g><path/>\r\n</svg>',
      expectedText: '<g><path/>\r\n',
      expectedTokens: ['<g', '>', '<path', '/>', '\r\n'],
      expectedComments: [],
      expectedErrors: ['UnclosedTag', 'MismatchedTag'],
    },
    {
      source: '<svg>\n  <g><path/>',
      expectedText: '<g><path/>',
      expectedTokens: ['<g', '>', '<path', '/>'],
      expectedComments: [],
      expectedErrors: ['UnclosedTag', 'UnclosedTag'],
    },
  ])(
    'preserves source spans through tokenization, tree construction, and ESLint: $source',
    ({
      source,
      expectedText,
      expectedTokens,
      expectedComments,
      expectedErrors,
    }) => {
      const { tokens, errors: tokenizerErrors } = tokenize(source)

      expect(tokenizerErrors).toEqual([])

      for (const token of tokens) {
        expect(source.slice(...token.range)).toBe(token.value)
      }

      const { ast, errors: treeErrors } = constructTree(tokens, source)
      const group = findNodesByType(ast, NodeTypes.Element).find(
        node => node.name === 'g',
      )
      const start = source.indexOf('<g>')
      const errorRecovery = expectedErrors.length > 0
      const unclosedGroup = treeErrors.find(
        error => error.type === 'UnclosedTag' && error.range[0] === start,
      )

      expect.assert(group)
      expect(group.range).toEqual([start, start + expectedText.length])
      expect(group.close?.value).toBe(errorRecovery ? undefined : '</g>')
      expect(treeErrors.map(error => error.type)).toEqual(expectedErrors)
      expect(unclosedGroup?.range).toEqual(
        errorRecovery ? group.range : undefined,
      )
      expect(unclosedGroup?.loc).toEqual(errorRecovery ? group.loc : undefined)

      const elementTexts: string[] = []
      const tokenValues: string[][] = []
      const inspectSource = defineSVGRule({
        meta: { schema: [] },
        create(context) {
          const { sourceCode } = context

          return {
            Program() {
              expect(sourceCode.parserServices.errors).toEqual(treeErrors)
              expect(
                sourceCode.getAllComments().map(comment => {
                  expect.assert(comment.range)

                  return sourceCode.text.slice(...comment.range)
                }),
              ).toEqual(expectedComments)

              for (const token of tokens) {
                expect(sourceCode.getLocFromIndex(token.range[0])).toEqual(
                  token.loc.start,
                )
                expect(sourceCode.getLocFromIndex(token.range[1])).toEqual(
                  token.loc.end,
                )
              }
            },
            Element(node) {
              expect(sourceCode.getLocFromIndex(node.range[1])).toEqual(
                node.loc.end,
              )

              if (node.name === 'g') {
                elementTexts.push(sourceCode.getText(node))
                tokenValues.push(
                  sourceCode.getTokens(node).map(token => token.value),
                )
              }
            },
          }
        },
      })
      const messages = new Linter().verify(
        source,
        {
          files: ['**/*.svg'],
          languageOptions: {
            parser,
            parserOptions: { errorRecovery },
          },
          plugins: { test: { rules: { 'inspect-source': inspectSource } } },
          rules: { 'test/inspect-source': 'error' },
        },
        'source-spans.svg',
      )

      expect(messages).toEqual([])
      expect(elementTexts).toEqual([expectedText])
      expect(tokenValues).toEqual([expectedTokens])
    },
  )

  it.each([
    ['<svg a="intro\r\n😀&amp"/>', 3],
    ['<svg>\r\n  😀&#0;</svg>', 5],
  ])(
    'reports an invalid XML reference at its ESLint column: %j',
    (source, column) => {
      expect(
        new Linter().verify(source, config, 'invalid-reference.svg'),
      ).toEqual([
        expect.objectContaining({
          fatal: true,
          message: expect.stringContaining(
            'Malformed XML entity or character reference.',
          ),
          line: 2,
          column,
        }),
      ])
    },
  )

  it('visits Unicode elements and exposes complete XML declaration attributes to fixes', () => {
    const attributeTexts: string[] = []
    const names: string[] = []
    const inspectDeclaration = defineSVGRule<[], 'replaceEncoding'>({
      meta: {
        type: 'problem',
        fixable: 'code',
        schema: [],
        messages: { replaceEncoding: 'Replace the encoding attribute.' },
      },
      create(context) {
        return {
          Element(node) {
            names.push(node.name)
          },
          XMLDeclarationAttribute(node) {
            const text = context.sourceCode.getText(node)

            attributeTexts.push(text)
            expect(context.sourceCode.getLocFromIndex(node.range[0])).toEqual(
              node.loc.start,
            )
            expect(context.sourceCode.getLocFromIndex(node.range[1])).toEqual(
              node.loc.end,
            )

            if (text === 'encoding="UTF-8"') {
              context.report({
                node,
                messageId: 'replaceEncoding',
                fix: fixer => fixer.replaceText(node, 'encoding="UTF-16"'),
              })
            }
          },
        }
      },
    })
    const source = '<?xml version="1.0"\nencoding="UTF-8"?><svg><é/></svg>'
    const linter = new Linter({ configType: 'flat' })
    const result = linter.verifyAndFix(
      source,
      {
        files: ['**/*.svg'],
        languageOptions: { parser },
        plugins: { test: { rules: { declaration: inspectDeclaration } } },
        rules: { 'test/declaration': 'error' },
      },
      'declaration.svg',
    )

    expect(attributeTexts).toContain('version="1.0"')
    expect(attributeTexts).toContain('encoding="UTF-8"')
    expect(names).toContain('é')
    expect(result.messages).toEqual([])
    expect(result.fixed).toBe(true)
    expect(result.output).toBe(source.replace('UTF-8', 'UTF-16'))
  })

  it.each(['', '\u{FEFF}'])(
    'runs a typed SVG rule through Linter with prefix %j',
    prefix => {
      resetObservations()
      const linter = new Linter({ configType: 'flat' })
      const source = `${prefix}<svg xmlns="http://www.w3.org/2000/svg">
  <circle />
</svg>`
      const messages = linter.verify(source, config, 'icon.svg')

      expect(messages).toEqual([
        expect.objectContaining({
          ruleId: 'test/require-circle-radius',
          message: 'Circle elements require an r attribute.',
          line: 2,
          column: 3,
        }),
      ])
      expect(observations).toMatchObject({
        parentName: 'svg',
        programVisited: true,
        servicesAreSVG: true,
        sourceText: '<circle />',
      })
      expect(observations.tokenCount).toBeGreaterThan(0)
      expect(observations.exitedElementNames).toStrictEqual(['circle', 'svg'])
    },
  )

  it('returns a fatal parsing message for malformed SVG', () => {
    const linter = new Linter({ configType: 'flat' })
    const messages = linter.verify('<svg><g></svg>', config, 'broken.svg')

    expect(messages).toEqual([
      expect.objectContaining({
        ruleId: null,
        fatal: true,
        message: expect.stringContaining('Unclosed tag "g"'),
        line: 1,
        column: 6,
      }),
    ])
  })
})
