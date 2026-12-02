# svg-eslint-parser

[![CI](https://github.com/ntnyq/svg-eslint-parser/workflows/CI/badge.svg)](https://github.com/ntnyq/svg-eslint-parser/actions)
[![NPM VERSION](https://img.shields.io/npm/v/svg-eslint-parser.svg)](https://www.npmjs.com/package/svg-eslint-parser)
[![NPM DOWNLOADS](https://img.shields.io/npm/dy/svg-eslint-parser.svg)](https://www.npmjs.com/package/svg-eslint-parser)
[![LICENSE](https://img.shields.io/github/license/ntnyq/svg-eslint-parser.svg)](https://github.com/ntnyq/svg-eslint-parser/blob/main/LICENSE)

> :package: An SVG parser that produces output compatible with ESLint.

> [!IMPORTANT]
> Status: Work In Progress, not ready for production.
>
> API is not stable now, use at your own risk.

## Features

- ✅ **ESLint Compatible**: Produces AST compatible with ESLint's parser interface
- 🎯 **Type Safe**: Full TypeScript support with comprehensive type definitions
- 🔍 **Rich Utilities**: Built-in functions for searching, traversing, and manipulating AST
- 📊 **Detailed AST**: 18 node types covering core SVG/XML constructs
- 🚀 **Zero Runtime Dependencies**: No runtime package dependencies or framework coupling
- 🎪 **Interactive Playground**: Try it online at [svg-eslint-parser.ntnyq.com](https://svg-eslint-parser.ntnyq.com/play)

## Install

Requires Node.js `^22.13.0 || >=24` and ESLint 9 or newer.

```shell
npm install svg-eslint-parser -D
```

```shell
yarn add svg-eslint-parser -D
```

```shell
pnpm add svg-eslint-parser -D
```

## Usage

### Basic Parsing

```typescript
import { parse, parseForESLint } from 'svg-eslint-parser'

// For direct use
const document = parse('<svg><circle cx="50" cy="50" r="40" /></svg>')

console.log(document.type) // 'Document'

// For ESLint integration
const result = parseForESLint('<svg><circle cx="50" cy="50" r="40" /></svg>')

console.log(result.ast.type) // 'Program'
```

### With ESLint

Install `eslint-plugin-svg` as a dev dependency to use the rules in this example.

```javascript
import pluginSVG from 'eslint-plugin-svg'
import * as parserSVG from 'svg-eslint-parser'

export default [
  {
    name: 'svg/rules',
    files: ['**/*.svg'],
    plugins: {
      svg: pluginSVG,
    },
    languageOptions: {
      parser: parserSVG,
    },
    rules: {
      'svg/no-empty-title': 'error',
    },
  },
]
```

### Using Utilities

```typescript
import {
  findNodesByType,
  NodeTypes,
  parseForESLint,
  traverseAST,
} from 'svg-eslint-parser'

const svgSource = '<svg><circle cx="50" /></svg>'
const { ast } = parseForESLint(svgSource)
const document = ast.document

// Find all element nodes
const elements = findNodesByType(document, NodeTypes.Element)

console.log(`Found ${elements.length} elements`)

// Traverse with visitor pattern
traverseAST(document, {
  enter(node, parent) {
    console.log('Visiting:', node.type)

    // Return false to skip children
    if (node.type === 'Comment') {
      return false
    }
  },
  leave(node, parent) {
    console.log('Leaving:', node.type)
  },
})
```

## API

### Parser Functions

#### `parseForESLint(code: string, options?: Options)`

Returns an ESLint-compatible result with AST, visitor keys, and services. Recoverable parser diagnostics are available on `services.errors` and `services.warnings`.

Parsing is strict by default and throws `ParseError` for invalid SVG. Pass
`{ errorRecovery: true }` to return a recovered AST with diagnostics instead.

Diagnostics are ordered by source start offset, preserving reporting order on
ties. Strict mode throws the first error in that order.

Strict parsing also enforces XML well-formedness: one root element, legal
prolog placement, matching DOCTYPE roots, valid names and comments, and unique
quoted attributes with values.

#### `parse(code: string, options?: Options)`

Returns a Document node directly, using the same strict parsing and
`errorRecovery` option as `parseForESLint()`.

#### `parseWithDiagnostics(source: string): ParseResult`

Returns `{ ast, tokens, errors, warnings }`. It recovers from malformed SVG/XML
and returns the Document AST, tokenizer output including comment tokens, and
diagnostics in source order.

### ESLint Rule Authoring

Use `defineSVGRule()` for typed `Program`, `Element`, declaration, text, comment,
CDATA, and `:exit` listeners. The rule context also exposes typed SVG parser
services and SourceCode helpers.

```typescript
import { defineSVGRule } from 'svg-eslint-parser'

export default defineSVGRule({
  create(context) {
    return {
      Element(node) {
        if (node.name === 'circle') {
          context.report({ node, message: 'Found a circle' })
        }
      },
    }
  },
})
```

### Utility Functions

#### Search & Traversal

- `findNodesByType<T>(node, type)` - Find all nodes of a specific type
- `findFirstNodeByType<T>(node, type)` - Find first node of a specific type
- `traverseAST(node, visitor)` - Visitor pattern traversal with enter/leave hooks
- `walkAST(node, callback)` - Simple traversal with callback

#### Validation

- `validateNode(node)` - Perform shallow node structure checks
- `isNodeType<T>(node, type)` - Check node type; returns a boolean without TypeScript narrowing

#### Manipulation

- `cloneNode<T>(node)` - Deep clone without parent references
- `cloneNodeWithParent<T>(node, parent?)` - Clone and rebuild `parentRef` links
- `filterNodes(node, predicate)` - Filter nodes by predicate
- `mapNodes(node, mapper)` - Transform AST nodes and return the replacement root

#### Analysis

- `countNodes(node)` - Count total nodes
- `getNodeDepth(node)` - Get node depth (requires parent refs)
- `getParentChain(node)` - Get ancestor chain (requires parent refs)

### Node Types

The parser currently exposes 18 AST node types:

**Program & Document**: `Program`, `Document`

**Element Tree**: `Element`, `Attribute`, `AttributeKey`, `AttributeValue`, `Text`, `CDATA`, `Comment`

**Declarations**: `Doctype`, `DoctypeAttribute`, `DoctypeAttributeValue`, `ProcessingInstruction`, `XMLDeclaration`, `XMLDeclarationAttribute`, `XMLDeclarationAttributeKey`, `XMLDeclarationAttributeValue`

**Error Handling**: `Error`

`Error` is defined in the public types but is not currently emitted by the
parser. Recovery diagnostics are returned in parser services.

## Documentation

Full documentation is available at [svg-eslint-parser.ntnyq.com](https://svg-eslint-parser.ntnyq.com):

- [API Documentation](https://svg-eslint-parser.ntnyq.com/api/)
- [AST Structure](https://svg-eslint-parser.ntnyq.com/api/ast)
- [Utilities Guide](https://svg-eslint-parser.ntnyq.com/api/utilities)
- [Migration Guide](https://svg-eslint-parser.ntnyq.com/guide/migration)

## Playground

You can try the parser in the [interactive playground](https://svg-eslint-parser.ntnyq.com/play).

Feel free to open an issue if you have any suggestions or find any bugs.

## Example: Finding All Circles

```typescript
import { findNodesByType, NodeTypes, parseForESLint } from 'svg-eslint-parser'

const svgCode = `
<svg width="200" height="200">
  <circle cx="50" cy="50" r="40" fill="red" />
  <circle cx="150" cy="150" r="30" fill="blue" />
  <rect x="10" y="10" width="50" height="50" />
</svg>
`

const { ast } = parseForESLint(svgCode)
const document = ast.document

// Find all elements and filter for circles
const allElements = findNodesByType(document, NodeTypes.Element)
const circles = allElements.filter(element => element.name === 'circle')

console.log(`Found ${circles.length} circles`)

circles.forEach((circle, i) => {
  const cx = circle.attributes.find(attr => attr.key?.value === 'cx')
  const cy = circle.attributes.find(attr => attr.key?.value === 'cy')
  const r = circle.attributes.find(attr => attr.key?.value === 'r')

  console.log(
    `Circle ${i + 1}: cx=${cx?.value?.value}, cy=${cy?.value?.value}, r=${r?.value?.value}`,
  )
})
```

Output:

```
Found 2 circles
Circle 1: cx=50, cy=50, r=40
Circle 2: cx=150, cy=150, r=30
```

## Development

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm build
pnpm docs:build
```

`pnpm typecheck` runs `typecheck:ts` for the parser, tests, and tooling, then
`docs:typecheck` for the documentation and Playground. The Vue check uses
`vue-tsc` with strict template checking, including component props, events,
`v-model` bindings, and the type contracts in `docs/.vitepress/typeTests/`.
It reads the parser source directly, so typechecking works before a package
build. CI runs both type checks and builds the documentation after the package.

## Links

- [Scalable Vector Graphics (SVG) 2](https://www.w3.org/TR/SVG2/)

## Credits

- Based on [yeonjuan/es-html-parser](https://github.com/yeonjuan/es-html-parser).

## License

[MIT](./LICENSE) License © 2024-PRESENT [ntnyq](https://github.com/ntnyq)
