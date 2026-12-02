import { describe, expect, it } from 'vitest'
import { ParseError, ParseErrorType, parseForESLint } from '../../src'

function parseErrors(source: string) {
  return parseForESLint(source, { errorRecovery: true }).services.errors
}

describe('XML well-formedness validation', () => {
  it('accepts a well-formed SVG document', () => {
    const source = `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet href="theme.css"?>
<!DOCTYPE svg [<!ELEMENT svg ANY>]>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">
  <!-- content -->
  <g><![CDATA[<path />]]></g>
</svg>`

    expect(parseErrors(source)).toEqual([])
  })

  it.each([
    ['', 'An XML document must contain exactly one root element.'],
    [' \n\t ', 'An XML document must contain exactly one root element.'],
    [
      '<svg /><svg />',
      'An XML document cannot contain multiple root elements.',
    ],
  ])('rejects an invalid root structure: %j', (source, message) => {
    expect(parseErrors(source)).toContainEqual(
      expect.objectContaining({
        type: ParseErrorType.InvalidDocument,
        message,
      }),
    )
  })

  it('throws the first well-formedness diagnostic in strict mode', () => {
    expect(() => parseForESLint('<svg /><svg />')).toThrowError(
      expect.objectContaining({
        code: ParseErrorType.InvalidDocument,
        index: 7,
        name: ParseError.name,
      }),
    )
  })

  it('rejects character data and CDATA outside the root element', () => {
    const errors = parseErrors('before<![CDATA[outside]]><svg />after')

    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: ParseErrorType.InvalidDocument,
          message: 'Character data is not allowed outside the root element.',
        }),
        expect.objectContaining({
          type: ParseErrorType.InvalidDocument,
          message: 'CDATA sections are not allowed outside the root element.',
        }),
      ]),
    )
    expect(
      errors.filter(
        error =>
          error.message ===
          'Character data is not allowed outside the root element.',
      ),
    ).toHaveLength(2)
  })

  it('requires unique, quoted element attributes with values', () => {
    const errors = parseErrors(
      '<svg disabled bare=value id="first" id="second" bad="<" />',
    )

    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: ParseErrorType.InvalidAttribute,
          message: 'Attribute "disabled" must have a value.',
        }),
        expect.objectContaining({
          type: ParseErrorType.InvalidAttribute,
          message: 'Attribute "bare" value must be quoted.',
        }),
        expect.objectContaining({
          type: ParseErrorType.DuplicateAttribute,
          message: 'Duplicate attribute "id".',
        }),
        expect.objectContaining({
          type: ParseErrorType.InvalidAttribute,
          message: 'Attribute "bad" value must not contain "<".',
        }),
      ]),
    )
  })

  it.each([
    ['&', '&'],
    ['Test & Demo', '&'],
    ['AT&T', '&T'],
    ['&amp', '&amp'],
    ['&1;', '&1;'],
    ['&#;', '&#;'],
    ['&#x;', '&#x;'],
    ['&#X41;', '&#X41;'],
    ['&#0;', '&#0;'],
    ['&#xD800;', '&#xD800;'],
    ['&#1114112;', '&#1114112;'],
  ])(
    'rejects a malformed reference while retaining it in recovery: %j',
    (value, reference) => {
      const source = `<svg a="${value}">${value}</svg>`
      const index = source.indexOf(reference)

      expect(() => parseForESLint(source)).toThrow(
        expect.objectContaining({
          name: ParseError.name,
          code: ParseErrorType.InvalidAttribute,
          index,
          column: index + 1,
        }),
      )
      const { ast, services } = parseForESLint(source, { errorRecovery: true })

      expect(services.errors.map(error => error.type)).toEqual([
        ParseErrorType.InvalidAttribute,
        ParseErrorType.InvalidCharacter,
      ])
      expect(
        services.errors.map(error => source.slice(...error.range)),
      ).toEqual([reference, reference])
      expect(ast.document.children[0]).toMatchObject({
        attributes: [{ value: { value } }],
        children: [{ value }],
      })
    },
  )

  it('reports every malformed reference in multiline tokens in source order', () => {
    const attribute = 'intro\r\n😀 &bad&#0; &amp;'
    const text = '\r\n😀 & &amp; &#xD800;'
    const source = `<svg a="${attribute}">${text}</svg>`
    const { ast, services } = parseForESLint(source, { errorRecovery: true })

    expect(
      services.errors.map(({ type, range, loc }) => ({
        type,
        reference: source.slice(...range),
        loc,
      })),
    ).toEqual([
      {
        type: ParseErrorType.InvalidAttribute,
        reference: '&bad',
        loc: { start: { line: 2, column: 3 }, end: { line: 2, column: 7 } },
      },
      {
        type: ParseErrorType.InvalidAttribute,
        reference: '&#0;',
        loc: { start: { line: 2, column: 7 }, end: { line: 2, column: 11 } },
      },
      {
        type: ParseErrorType.InvalidCharacter,
        reference: '&',
        loc: { start: { line: 3, column: 3 }, end: { line: 3, column: 4 } },
      },
      {
        type: ParseErrorType.InvalidCharacter,
        reference: '&#xD800;',
        loc: { start: { line: 3, column: 11 }, end: { line: 3, column: 19 } },
      },
    ])
    expect(ast.document.children[0]).toMatchObject({
      attributes: [{ value: { value: attribute } }],
      children: [{ value: text }],
    })
  })

  it('preserves references and leaves opaque XML constructs untouched', () => {
    const value = '&amp; &#65; &#x1F600; &named;'
    const source = `<svg a="${value}">${value}<![CDATA[&]]><!-- & --><?p &?></svg>`
    const { ast, services } = parseForESLint(source)

    expect(services.errors).toEqual([])
    expect(ast.document.children[0]).toMatchObject({
      attributes: [{ value: { value } }],
      children: [{ value }, { value: '&' }, { value: ' & ' }, { value: '&' }],
    })
  })

  it('checks XML 1.1 restricted characters according to their context', () => {
    const declaration = '<?xml version="1.1"?>'

    expect(parseErrors(`${declaration}<svg>&#1; &#x7F;</svg>`)).toEqual([])
    expect(() => parseForESLint('<svg>&#1;</svg>')).toThrow(ParseError)
    expect(() => parseForESLint(`${declaration}<svg>\u{7F}</svg>`)).toThrow(
      ParseError,
    )
  })

  it('validates XML declaration placement and attributes', () => {
    const misplaced = parseErrors(' \n<?xml version="1.0"?>\n<svg />')
    const malformed = parseErrors(
      '<?xml encoding="UTF-8"?><?xml version="1.0"?><svg />',
    )

    expect(misplaced).toContainEqual(
      expect.objectContaining({
        type: ParseErrorType.InvalidXMLDeclaration,
        message:
          'The XML declaration must be the first construct in the document.',
      }),
    )
    expect(malformed).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: ParseErrorType.InvalidXMLDeclaration,
          message:
            'The XML declaration must start with a quoted version attribute.',
        }),
        expect.objectContaining({
          type: ParseErrorType.InvalidXMLDeclaration,
          message: 'An XML document cannot contain multiple XML declarations.',
        }),
      ]),
    )
  })

  it('rejects an XML declaration inside an element', () => {
    expect(parseErrors('<svg><?xml version="1.0"?></svg>')).toContainEqual(
      expect.objectContaining({
        type: ParseErrorType.InvalidXMLDeclaration,
        message:
          'The XML declaration must be the first construct in the document.',
      }),
    )
  })

  it('reports malformed declaration attributes at their source spans', () => {
    const source =
      '<?xml version="1.0" version="2.0" standalone="maybe" encoding="9" extra="value"?><svg/>'
    const errors = parseErrors(source)

    expect(
      errors.every(({ type }) => type === ParseErrorType.InvalidXMLDeclaration),
    ).toBe(true)
    expect(
      errors.map(({ message, range }) => [message, source.slice(...range)]),
    ).toEqual([
      ['Duplicate XML declaration attribute "version".', 'version="2.0"'],
      ['Unsupported XML version "2.0".', '2.0'],
      ['The standalone declaration must be "yes" or "no".', 'maybe'],
      ['XML declaration attribute "encoding" is out of order.', 'encoding="9"'],
      ['Invalid XML encoding name "9".', '9'],
      ['Unknown XML declaration attribute "extra".', 'extra="value"'],
    ])
  })

  it.each(['version= ?>', '="1.0"?>'])(
    'reports incomplete declaration attributes and keeps the SVG root in %j',
    suffix => {
      const source = `<?xml ${suffix}<svg/>`
      const { ast, services } = parseForESLint(source, { errorRecovery: true })

      expect(ast.document.children[1]).toMatchObject({
        type: 'Element',
        name: 'svg',
        range: [source.indexOf('<svg'), source.length],
      })
      expect(services.errors).toContainEqual(
        expect.objectContaining({
          type: ParseErrorType.InvalidXMLDeclaration,
          message: 'XML declaration attributes must have quoted values.',
        }),
      )
    },
  )

  it('keeps a self-closing tag after an attribute assignment with no value', () => {
    const source = '<svg title= />'
    const { ast, services } = parseForESLint(source, { errorRecovery: true })

    expect(ast.document.children[0]).toMatchObject({
      name: 'svg',
      selfClosing: true,
      attributes: [{ key: { value: 'title' }, range: [5, 11] }],
    })
    expect(services.errors).toEqual([
      expect.objectContaining({
        type: ParseErrorType.InvalidAttribute,
        message: 'Attribute "title" must have a value.',
        range: [5, 11],
      }),
    ])
  })

  it.each([
    [
      '<?XML version="1.0"?><svg/>',
      ParseErrorType.InvalidProcessingInstruction,
      'Processing-instruction target "xml" is reserved.',
      '<?XML version="1.0"?>',
    ],
    [
      '<!DOCTYPE 1svg><svg/>',
      ParseErrorType.InvalidDoctype,
      'Invalid doctype root name "1svg".',
      '1svg',
    ],
    [
      '<svg><!DOCTYPE svg></svg>',
      ParseErrorType.InvalidDoctype,
      'The doctype declaration must appear before the root element.',
      '<!DOCTYPE',
    ],
  ])(
    'locates the invalid XML construct in %j',
    (source, type, message, span) => {
      const start = source.indexOf(span)

      expect(parseErrors(source)).toContainEqual(
        expect.objectContaining({
          type,
          message,
          range: [start, start + span.length],
        }),
      )
    },
  )

  it('validates doctype placement, uniqueness, and root name', () => {
    const errors = parseErrors('<svg /><!DOCTYPE html><!DOCTYPE svg>')

    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: ParseErrorType.InvalidDoctype,
          message:
            'The doctype declaration must appear before the root element.',
        }),
        expect.objectContaining({
          type: ParseErrorType.InvalidDoctype,
          message:
            'An XML document cannot contain multiple doctype declarations.',
        }),
        expect.objectContaining({
          type: ParseErrorType.InvalidDoctype,
          message: 'Doctype root "html" does not match document root "svg".',
        }),
      ]),
    )
  })

  it('validates XML names, processing-instruction targets, and comments', () => {
    const errors = parseErrors(
      '<?1bad?><1svg 2bad="value"><!-- invalid -- comment --></1svg>',
    )

    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: ParseErrorType.InvalidProcessingInstruction,
          message: 'Invalid processing-instruction target "1bad".',
        }),
        expect.objectContaining({
          type: ParseErrorType.InvalidCharacter,
          message: 'Invalid element name "1svg".',
        }),
        expect.objectContaining({
          type: ParseErrorType.InvalidAttribute,
          message: 'Invalid attribute name "2bad".',
        }),
        expect.objectContaining({
          type: ParseErrorType.MalformedComment,
          message: 'XML comments must not contain "--".',
        }),
      ]),
    )
  })
})
