import { describe, expect, it } from 'vitest'
import {
  NodeTypes,
  ParseErrorType,
  parseWithDiagnostics,
  traverseAST,
} from '../../src'
import type {
  CommentNode,
  DoctypeNode,
  ElementNode,
  TextNode,
  XMLDeclarationNode,
} from '../../src/ast/types'

describe('unexpected end of input', () => {
  it.each([
    '<?xml version="1.0"\r\nencoding="UTF-8" ',
    '<?xml version="1.0" encoding=',
    '<!DOCTYPE svg SYSTEM "unfinished',
    '<!DOCTYPE svg \r\n ',
  ])(
    'contains recovered declaration attributes in their parent span: %j',
    source => {
      const { ast } = parseWithDiagnostics(source)
      const node = ast.children[0]

      expect(node.range).toEqual(ast.range)
      expect(node.loc.end).toEqual(ast.loc.end)
      traverseAST(node, {
        enter(child, parent) {
          const owner = parent ?? ast

          expect(child.range[0]).toBeGreaterThanOrEqual(owner.range[0])
          expect(child.range[1]).toBeLessThanOrEqual(owner.range[1])
        },
      })
    },
  )

  it.each(['<svg a=', '<svg a="', '<svg a="unfinished'])(
    'includes consumed attribute syntax in the recovered attribute span: %j',
    source => {
      const { ast } = parseWithDiagnostics(source)
      const element = ast.children[0] as ElementNode

      expect(element.attributes[0].range).toEqual([5, source.length])
      expect(element.attributes[0].loc.end).toEqual(ast.loc.end)
    },
  )
  it('keeps an incomplete opening tag in the AST', () => {
    const source = '<svg'
    const result = parseWithDiagnostics(source)
    const element = result.ast.children[0] as ElementNode

    expect(element).toMatchObject({
      type: NodeTypes.Element,
      name: 'svg',
      range: [0, source.length],
    })
    expect(result.ast.range).toStrictEqual([0, source.length])
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: ParseErrorType.UnexpectedToken }),
        expect.objectContaining({ type: ParseErrorType.UnclosedTag }),
      ]),
    )
  })

  it('keeps an incomplete closing tag as text', () => {
    const source = '</svg'
    const result = parseWithDiagnostics(source)
    const text = result.ast.children[0] as TextNode

    expect(text).toMatchObject({
      type: NodeTypes.Text,
      value: source,
      range: [0, source.length],
    })
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: ParseErrorType.UnexpectedToken }),
      ]),
    )
  })

  it('keeps unterminated comment content and reports it', () => {
    const source = '<!-- unterminated'
    const result = parseWithDiagnostics(source)
    const comment = result.ast.children[0] as CommentNode

    expect(comment).toMatchObject({
      type: NodeTypes.Comment,
      content: ' unterminated',
      value: ' unterminated',
      range: [0, source.length],
    })
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: ParseErrorType.MalformedComment,
          range: [0, source.length],
        }),
      ]),
    )
  })

  it('keeps an unterminated attribute value and reports its quote', () => {
    const source = '<svg title="unterminated'
    const result = parseWithDiagnostics(source)
    const element = result.ast.children[0] as ElementNode

    expect(element.attributes[0].value?.value).toBe('unterminated')
    expect(result.ast.range).toStrictEqual([0, source.length])
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: ParseErrorType.UnmatchedQuote,
          range: [11, source.length],
        }),
      ]),
    )
  })

  it('reports an attribute assignment without a value', () => {
    const source = '<svg title='
    const result = parseWithDiagnostics(source)
    const element = result.ast.children[0] as ElementNode

    expect(element.attributes[0].key?.value).toBe('title')
    expect(element.attributes[0].value).toBeUndefined()
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: ParseErrorType.InvalidAttribute,
          range: [source.length, source.length],
        }),
      ]),
    )
  })

  it('reports an XML declaration without its closing delimiter', () => {
    const source = '<?xml version="1.0"'
    const result = parseWithDiagnostics(source)
    const declaration = result.ast.children[0] as XMLDeclarationNode

    expect(declaration.attributes[0].value?.value).toBe('1.0')
    expect(result.ast.range).toStrictEqual([0, source.length])
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: ParseErrorType.InvalidXMLDeclaration,
          range: [0, source.length],
        }),
      ]),
    )
  })

  it('keeps an unterminated doctype value and reports its quote', () => {
    const source = '<!DOCTYPE svg PUBLIC "unterminated'
    const result = parseWithDiagnostics(source)
    const doctype = result.ast.children[0] as DoctypeNode

    expect(doctype.attributes.at(-1)?.value?.value).toBe('unterminated')
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: ParseErrorType.UnmatchedQuote,
          range: [21, source.length],
        }),
      ]),
    )
  })
})
