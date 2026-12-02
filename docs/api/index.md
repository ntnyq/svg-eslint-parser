# API

## Parser

The parser exposes three entry points for ESLint integration, document parsing,
and collecting diagnostics.

### parseForESLint()

The primary entry point for ESLint integration. Returns an object with the AST, visitor keys, and other metadata.

```typescript
import type { Options, ParseForESLintResult } from 'svg-eslint-parser'

function parseForESLint(code: string, options?: Options): ParseForESLintResult
```

The result contains `ast: Program`, `visitorKeys: SourceCode.VisitorKeys`,
`services: SVGParserServices`, and `scopeManager: null`. `SourceCode` is an
ESLint type; the package's `VisitorKeys` export is the visitor-key map value.

Parsing is strict by default. Invalid SVG throws a positioned `ParseError`, so
ESLint reports it as a parsing error. Pass `{ errorRecovery: true }` to receive
the recovered AST and inspect `services.errors` instead.

Well-formedness validation covers the document root, top-level content, XML
declaration and DOCTYPE placement, XML names, comments, processing instructions,
element attributes, and reference syntax in text and attribute values. Recovery
mode preserves invalid constructs in the AST where possible and reports issues
with their source ranges.

DOCTYPE external IDs require `SYSTEM` followed by one quoted system identifier,
or `PUBLIC` followed by a quoted public identifier and a quoted system
identifier. Internal subsets may start immediately after the root name without
whitespace. Processing-instruction targets must immediately follow `<?`; only
XML whitespace (space, tab, CR, and LF) separates targets from data or surrounds
the root element.

The parser accepts XML element names beyond SVG. It keeps entity references and
DOCTYPE internal subsets as text. Entity declarations and SVG schemas are outside
the validation scope. A leading byte order mark is skipped when reading markup.
Direct calls measure ranges against the original string, including the mark.

**Example:**

```typescript
import { parseForESLint } from 'svg-eslint-parser'

const result = parseForESLint('<svg><circle /></svg>')

console.log(result.ast) // Program node with `document`
console.log(result.services.errors) // [] for this valid source

const recovered = parseForESLint('<svg', { errorRecovery: true })

console.log(recovered.services.errors) // Diagnostics for the incomplete source
```

In recovery mode, incomplete tags, comments, declarations, and quoted values are
preserved when possible and reported through `services.errors` with source ranges.

`services.isSVG` is always `true`. `services.errors` and `services.warnings`
contain diagnostic objects, not instances of the thrown `ParseError` class.
Each array is sorted by its start offset in the source. Diagnostics at the same
offset retain reporting order; across phases, tokenizer diagnostics precede
tree-construction diagnostics, then document-validation diagnostics. Strict mode
throws the first error in this ordered list, so its location may precede a later
malformed delimiter that led to recovery.

Import `ParseDiagnostic` directly to type these objects:

```typescript
import type { ParseDiagnostic } from 'svg-eslint-parser'

// ParseDiagnostic contains type, message, range, loc, and optional recovery.
```

The thrown `ParseError` extends `SyntaxError` and includes `code`, `index`,
`lineNumber`, `column`, and the original diagnostic in `cause`. Its line and
column are 1-based; diagnostic `loc` uses 1-based lines and 0-based columns.

### parse()

Simple parsing function that returns the Document node directly (without ESLint wrapping).

It uses the same strict behavior and `errorRecovery` option as `parseForESLint()`.
Use `parseWithDiagnostics()` to inspect diagnostics alongside the document.
All three entry points share the document parsing pipeline.
`parse()` returns that document directly; only `parseForESLint()` creates the
ESLint `Program`, filters comment tokens, and collects ESLint comment metadata.

```typescript
function parse(code: string, options?: Options): DocumentNode
```

**Example:**

```typescript
import { parse } from 'svg-eslint-parser'

const document = parse('<svg><circle /></svg>')

console.log(document.type) // 'Document'
```

### parseWithDiagnostics()

Returns the recovered `Document` AST, all tokenizer output including comment
tokens, and the collected errors and warnings. Malformed input is reported in
`errors` and parsing recovers wherever possible. Both diagnostic arrays use
source order.

```typescript
import type { ParseResult } from 'svg-eslint-parser'

function parseWithDiagnostics(source: string): ParseResult
```

```typescript
import { parseWithDiagnostics } from 'svg-eslint-parser'

const { ast, tokens, errors, warnings } =
  parseWithDiagnostics('<svg><!-- note -->')

console.log(ast.type) // 'Document'
console.log(tokens.map(token => token.value)) // ['<svg', '>', '<!--', ' note ', '-->']
console.log(errors[0]?.type) // 'UnclosedTag'
console.log(warnings) // []
```

### Options

`parse()` and `parseForESLint()` accept `Options`. Set `errorRecovery` to `true`
to return a recovered AST when parsing errors occur. It defaults to `false`.

The other accepted fields are `comment`, `eslintScopeManager`,
`eslintVisitorKeys`, `filePath`, `loc`, `range`, and `tokens`. They are currently
accepted for compatibility and do not change the output. Nodes always include
`loc` and `range`; `parseForESLint()` always returns tokens, comments, visitor
keys, and a `null` scope manager, even when the corresponding flags are `false`.

## AST

See [AST Structure](/api/ast) for detailed information about the AST node types.

## Utilities

See [Utilities](/api/utilities) for helper functions to work with the AST.

## Types

All TypeScript types are exported from the main entry point:

```typescript
import type {
  // Node types
  AnyNode,
  // Utility types
  ASTVisitor,
  AttributeNode,
  CommentNode,
  DocumentNode,
  ElementNode,
  ParseDiagnostic,
  // ... and more

  Program,
  Range,
  SourceLocation,
  // ESLint rule-author types
  SVGNodeMap,
  SVGParserServices,
  SVGRuleContext,
  SVGRuleListener,
  SVGRuleModule,
  SVGRuleNodeMap,
  SVGSourceCode,
  TextNode,
} from 'svg-eslint-parser'
```

Use `defineSVGRule()` to contextually type SVG listeners while returning an
ESLint-compatible rule module:

```typescript
import { defineSVGRule } from 'svg-eslint-parser'

export default defineSVGRule({
  create(context) {
    return {
      Element(node) {
        // ElementNode, including the ESLint-added parent link
        if (node.name === 'circle') {
          context.report({ node, message: 'Found a circle' })
        }
      },
    }
  },
})
```

### Package entry points

Import parser functions and types from `svg-eslint-parser`. Package metadata is
available from `svg-eslint-parser/package.json`. TypeScript consumers can also
use the `AST` namespace for grouped type imports.

For changes to public types in v0.6, see the [migration guide](/guide/migration#upgrading-to-v0-6).

### Result and query names

`parseForESLint()` returns a `ParseForESLintResult`; its `ast` field is the ESLint
`Program`, and `ast.document` is the SVG/XML `Document`. The playground uses
`parseResult`, `program`, and `parseResultJson` for these distinct values, and
names measurements `parseDurationMs` and `sourceSizeBytes` to state their units.
The public result fields keep their existing names.

[`findNodesByType()`](./utilities#findnodesbytype) returns all matching nodes.
`findFirstNodeByType()` returns the first match or `undefined`.
