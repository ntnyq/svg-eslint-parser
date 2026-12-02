import { describe, expect, it } from 'vitest'
import { NodeTypes } from '../../src/ast/nodeTypes'
import { parseForESLint } from '../../src/parser/parseForESLint'
import { unindent as $ } from '../helpers/unindent'
import type { ElementNode, TextNode } from '../../src/ast/types'

describe('svg-specific parsing', () => {
  it('should parse basic SVG element', () => {
    const source = '<svg width="100" height="100"></svg>'
    const { ast } = parseForESLint(source)
    const document = ast.document
    const svg = document.children[0] as ElementNode

    expect(svg.type).toBe(NodeTypes.Element)
    expect(svg.name).toBe('svg')
    expect(svg.attributes).toHaveLength(2)
  })

  it('should parse SVG with viewBox', () => {
    const source = '<svg viewBox="0 0 100 100"></svg>'
    const { ast } = parseForESLint(source)
    const document = ast.document
    const svg = document.children[0] as ElementNode

    const viewBox = svg.attributes.find(
      (attr: any) => attr.key?.value === 'viewBox',
    )

    expect(viewBox!.value?.value).toBe('0 0 100 100')
  })

  it('should parse SVG with xmlns', () => {
    const source = '<svg xmlns="http://www.w3.org/2000/svg"></svg>'
    const { ast } = parseForESLint(source)
    const document = ast.document
    const svg = document.children[0] as ElementNode

    const xmlns = svg.attributes.find(attr => attr.key?.value === 'xmlns')

    expect(xmlns!.value?.value).toBe('http://www.w3.org/2000/svg')
  })

  it('should parse circle element', () => {
    const source = '<circle cx="50" cy="50" r="40" fill="red" />'
    const { ast } = parseForESLint(source)
    const document = ast.document
    const circle = document.children[0] as ElementNode

    expect(circle.name).toBe('circle')
    expect(circle.selfClosing).toBeTruthy()
    expect(circle.attributes).toHaveLength(4)
  })

  it('should parse rect element', () => {
    const source = '<rect x="10" y="10" width="50" height="50" />'
    const { ast } = parseForESLint(source)
    const document = ast.document
    const rect = document.children[0] as ElementNode

    expect(rect.name).toBe('rect')
    expect(rect.attributes).toHaveLength(4)
  })

  it('should parse path element with d attribute', () => {
    const source = '<path d="M 10 10 L 50 50 L 10 50 Z" />'
    const { ast } = parseForESLint(source)
    const document = ast.document
    const path = document.children[0] as ElementNode

    expect(path.name).toBe('path')
    const d = path.attributes.find(attr => attr.key?.value === 'd')

    expect(d!.value?.value).toBe('M 10 10 L 50 50 L 10 50 Z')
  })

  it('should parse line element', () => {
    const source = '<line x1="0" y1="0" x2="100" y2="100" stroke="black" />'
    const { ast } = parseForESLint(source)
    const document = ast.document
    const line = document.children[0] as ElementNode

    expect(line.name).toBe('line')
    expect(line.attributes).toHaveLength(5)
  })

  it('should parse polygon element', () => {
    const source = '<polygon points="50,0 100,100 0,100" />'
    const { ast } = parseForESLint(source)
    const document = ast.document
    const polygon = document.children[0] as ElementNode

    expect(polygon.name).toBe('polygon')
    const points = polygon.attributes.find(attr => attr.key?.value === 'points')

    expect(points!.value?.value).toBe('50,0 100,100 0,100')
  })

  it('should parse polyline element', () => {
    const source = '<polyline points="0,0 50,50 100,0" />'
    const { ast } = parseForESLint(source)
    const document = ast.document
    const polyline = document.children[0] as ElementNode

    expect(polyline.name).toBe('polyline')
  })

  it('should parse ellipse element', () => {
    const source = '<ellipse cx="50" cy="50" rx="40" ry="20" />'
    const { ast } = parseForESLint(source)
    const document = ast.document
    const ellipse = document.children[0] as ElementNode

    expect(ellipse.name).toBe('ellipse')
    expect(ellipse.attributes).toHaveLength(4)
  })

  it('should parse text element', () => {
    const source = '<text x="10" y="20">Hello SVG</text>'
    const { ast } = parseForESLint(source)
    const document = ast.document
    const textElement = document.children[0] as ElementNode

    expect(textElement.name).toBe('text')
    expect((textElement.children[0] as TextNode).value).toBe('Hello SVG')
  })

  it('should parse g (group) element', () => {
    const source = $`
      <g id="group1">
        <circle cx="50" cy="50" r="40" />
        <rect x="10" y="10" width="50" height="50" />
      </g>
    `
    const { ast } = parseForESLint(source)
    const document = ast.document
    const g = document.children[0] as ElementNode

    expect(g.name).toBe('g')
    const shapes = g.children.filter(child => child.type === NodeTypes.Element)

    expect(shapes.length).toBeGreaterThan(0)
  })

  it('should parse defs element', () => {
    const source = $`
      <defs>
        <linearGradient id="grad1">
          <stop offset="0%" stop-color="red" />
          <stop offset="100%" stop-color="blue" />
        </linearGradient>
      </defs>
    `
    const { ast } = parseForESLint(source)
    const document = ast.document
    const defs = document.children[0] as ElementNode

    expect(defs.name).toBe('defs')
  })

  it('should parse use element with xlink:href', () => {
    const source = '<use xlink:href="#icon" x="10" y="10" />'
    const { ast } = parseForESLint(source)
    const document = ast.document
    const use = document.children[0] as ElementNode

    expect(use.name).toBe('use')
    const href = use.attributes.find(attr => attr.key?.value === 'xlink:href')

    expect(href!.value?.value).toBe('#icon')
  })

  it('should parse symbol element', () => {
    const source = $`
      <symbol id="icon" viewBox="0 0 32 32">
        <path d="M 0 0 L 32 32" />
      </symbol>
    `
    const { ast } = parseForESLint(source)
    const document = ast.document
    const symbol = document.children[0] as ElementNode

    expect(symbol.name).toBe('symbol')
  })

  it('should parse clipPath element', () => {
    const source = $`
      <clipPath id="clip">
        <circle cx="50" cy="50" r="40" />
      </clipPath>
    `
    const { ast } = parseForESLint(source)
    const document = ast.document
    const clipPath = document.children[0] as ElementNode

    expect(clipPath.name).toBe('clipPath')
  })

  it('should parse mask element', () => {
    const source = $`
      <mask id="mask">
        <rect x="0" y="0" width="100" height="100" fill="white" />
      </mask>
    `
    const { ast } = parseForESLint(source)
    const document = ast.document
    const mask = document.children[0] as ElementNode

    expect(mask.name).toBe('mask')
  })

  it('should parse pattern element', () => {
    const source = $`
      <pattern id="pattern" x="0" y="0" width="10" height="10">
        <circle cx="5" cy="5" r="5" />
      </pattern>
    `
    const { ast } = parseForESLint(source)
    const document = ast.document
    const pattern = document.children[0] as ElementNode

    expect(pattern.name).toBe('pattern')
  })

  it('should parse complex SVG with multiple elements', () => {
    const source = $`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
        <defs>
          <linearGradient id="grad">
            <stop offset="0%" stop-color="red" />
            <stop offset="100%" stop-color="blue" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="100" height="100" fill="url(#grad)" />
        <circle cx="50" cy="50" r="40" fill="white" />
        <text x="50" y="55" text-anchor="middle">SVG</text>
      </svg>
    `
    const { ast } = parseForESLint(source)
    const document = ast.document
    const svg = document.children[0] as ElementNode

    expect(svg.name).toBe('svg')
    const elements = svg.children.filter(
      child => child.type === NodeTypes.Element,
    )

    expect(elements.length).toBeGreaterThan(0)
  })

  it('should parse SVG with transform attribute', () => {
    const source =
      '<rect transform="rotate(45 50 50)" x="25" y="25" width="50" height="50" />'
    const { ast } = parseForESLint(source)
    const document = ast.document
    const rect = document.children[0] as ElementNode

    const transform = rect.attributes.find(
      attr => attr.key?.value === 'transform',
    )

    expect(transform!.value?.value).toBe('rotate(45 50 50)')
  })

  it('should parse SVG with style attribute', () => {
    const source =
      '<circle cx="50" cy="50" r="40" style="fill: red; stroke: blue;" />'
    const { ast } = parseForESLint(source)
    const document = ast.document
    const circle = document.children[0] as ElementNode

    const style = circle.attributes.find(attr => attr.key?.value === 'style')

    expect(style!.value?.value).toContain('fill: red')
  })

  it('should parse SVG with class attribute', () => {
    const source =
      '<circle class="primary-color large" cx="50" cy="50" r="40" />'
    const { ast } = parseForESLint(source)
    const document = ast.document
    const circle = document.children[0] as ElementNode

    const className = circle.attributes.find(
      attr => attr.key?.value === 'class',
    )

    expect(className!.value?.value).toBe('primary-color large')
  })
})
