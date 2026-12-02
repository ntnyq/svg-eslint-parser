import { NodeTypes } from '../ast/nodeTypes'
import { sortDiagnostics } from '../diagnostics/sortDiagnostics'
import { ParseErrorType } from '../diagnostics/types'
import { cloneLocation } from '../source/cloneLocation'
import { cloneRange } from '../source/cloneRange'
import { RE_XML_NAME } from '../syntax/constants'
import { isWhitespace, trimXMLWhitespace } from '../syntax/xmlWhitespace'
import { TokenTypes } from '../tokenizer/tokenTypes'
import type {
  AttributeNode,
  CommentNode,
  DoctypeNode,
  DocumentNode,
  ElementNode,
  ProcessingInstructionNode,
  XMLDeclarationAttributeNode,
  XMLDeclarationNode,
} from '../ast/types'
import type { ParseDiagnostic } from '../diagnostics/types'
import type { Locations, Range } from '../source/types'
import type { SourceCode } from '../tokenizer/sourceCode'
import type { AnyToken } from '../tokenizer/token'

const ENCODING_NAME_PATTERN = /^[A-Za-z][\w.-]*$/u
const PUBLIC_ID_PATTERN = /^[\r\n \w'()+,./:=?;!*#@$%-]*$/u
const INVALID_XML_CHARACTER =
  /[^\t\n\r\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/u
const XML_11_RESTRICTED_LITERAL = /[\u{7F}-\u{84}\u{86}-\u{9F}]/u
const REFERENCE_PATTERN = /&([^&;<\t\n\r ]*);?/gu
const NUMERIC_REFERENCE_PATTERN = /^#(?<decimal>\d+)$|^#x(?<hex>[\dA-Fa-f]+)$/u
const XML_DECLARATION_ATTRIBUTE_ORDER = new Map([
  ['version', 0],
  ['encoding', 1],
  ['standalone', 2],
])

function addError(
  errors: ParseDiagnostic[],
  type: ParseErrorType,
  message: string,
  location: Locations,
  recovery: string,
) {
  errors.push({
    type,
    message,
    range: cloneRange(location.range),
    loc: cloneLocation(location.loc),
    recovery,
  })
}

function isValidXMLName(name: string): boolean {
  return RE_XML_NAME.test(name)
}

function validateAttribute(
  attribute: AttributeNode,
  seenNames: Set<string>,
  errors: ParseDiagnostic[],
) {
  const name = attribute.key?.value

  if (!name) {
    addError(
      errors,
      ParseErrorType.InvalidAttribute,
      'An attribute must have a name.',
      attribute,
      'The parser kept the incomplete attribute in the AST.',
    )

    return
  }

  if (!isValidXMLName(name)) {
    addError(
      errors,
      ParseErrorType.InvalidAttribute,
      `Invalid attribute name "${name}".`,
      attribute.key ?? attribute,
      'The parser kept the attribute in the AST.',
    )
  }

  if (seenNames.has(name)) {
    addError(
      errors,
      ParseErrorType.DuplicateAttribute,
      `Duplicate attribute "${name}".`,
      attribute,
      'The parser kept every duplicate attribute in source order.',
    )
  } else {
    seenNames.add(name)
  }

  if (!attribute.value) {
    addError(
      errors,
      ParseErrorType.InvalidAttribute,
      `Attribute "${name}" must have a value.`,
      attribute,
      'The parser kept the valueless attribute in the AST.',
    )

    return
  }

  if (!attribute.quoteChar) {
    addError(
      errors,
      ParseErrorType.InvalidAttribute,
      `Attribute "${name}" value must be quoted.`,
      attribute.value,
      'The parser kept the unquoted value in the AST.',
    )
  }

  if (attribute.value.value.includes('<')) {
    addError(
      errors,
      ParseErrorType.InvalidAttribute,
      `Attribute "${name}" value must not contain "<".`,
      attribute.value,
      'The parser kept the original attribute value in the AST.',
    )
  }
}

function validateElement(element: ElementNode, errors: ParseDiagnostic[]) {
  if (!isValidXMLName(element.name)) {
    addError(
      errors,
      ParseErrorType.InvalidCharacter,
      `Invalid element name "${element.name}".`,
      element,
      'The parser kept the element in the AST.',
    )
  }

  const seenNames = new Set<string>()

  for (const attribute of element.attributes) {
    validateAttribute(attribute, seenNames, errors)
  }
}

function validateComment(comment: CommentNode, errors: ParseDiagnostic[]) {
  if (comment.content.includes('--') || comment.content.endsWith('-')) {
    addError(
      errors,
      ParseErrorType.MalformedComment,
      comment.content.includes('--')
        ? 'XML comments must not contain "--".'
        : 'XML comment content must not end with "-".',
      comment,
      'The parser kept the original comment content in the AST.',
    )
  }
}

function validateProcessingInstruction(
  instruction: ProcessingInstructionNode,
  errors: ParseDiagnostic[],
) {
  if (isValidXMLName(instruction.target)) {
    if (instruction.target.toLowerCase() !== 'xml') {
      return
    }

    addError(
      errors,
      ParseErrorType.InvalidProcessingInstruction,
      'Processing-instruction target "xml" is reserved.',
      instruction,
      'The parser kept the processing instruction in the AST.',
    )

    return
  }

  addError(
    errors,
    ParseErrorType.InvalidProcessingInstruction,
    `Invalid processing-instruction target "${instruction.target}".`,
    instruction,
    'The parser kept the processing instruction in the AST.',
  )
}

function validateXMLDeclarationAttribute(
  attribute: XMLDeclarationAttributeNode,
  seenNames: Set<string>,
  errors: ParseDiagnostic[],
) {
  const name = attribute.key?.value

  if (!name || !attribute.value || !attribute.quoteChar) {
    addError(
      errors,
      ParseErrorType.InvalidXMLDeclaration,
      'XML declaration attributes must have quoted values.',
      attribute,
      'The parser kept the incomplete declaration attribute in the AST.',
    )

    return
  }

  if (seenNames.has(name)) {
    addError(
      errors,
      ParseErrorType.InvalidXMLDeclaration,
      `Duplicate XML declaration attribute "${name}".`,
      attribute,
      'The parser kept every declaration attribute in source order.',
    )
  } else {
    seenNames.add(name)
  }

  if (!['encoding', 'standalone', 'version'].includes(name)) {
    addError(
      errors,
      ParseErrorType.InvalidXMLDeclaration,
      `Unknown XML declaration attribute "${name}".`,
      attribute,
      'The parser kept the unknown declaration attribute in the AST.',
    )

    return
  }

  const value = attribute.value.value

  if (name === 'version' && value !== '1.0' && value !== '1.1') {
    addError(
      errors,
      ParseErrorType.InvalidXMLDeclaration,
      `Unsupported XML version "${value}".`,
      attribute.value,
      'The parser kept the declared version in the AST.',
    )
  }

  if (name === 'encoding' && !ENCODING_NAME_PATTERN.test(value)) {
    addError(
      errors,
      ParseErrorType.InvalidXMLDeclaration,
      `Invalid XML encoding name "${value}".`,
      attribute.value,
      'The parser kept the declared encoding in the AST.',
    )
  }

  if (name === 'standalone' && value !== 'yes' && value !== 'no') {
    addError(
      errors,
      ParseErrorType.InvalidXMLDeclaration,
      'The standalone declaration must be "yes" or "no".',
      attribute.value,
      'The parser kept the standalone value in the AST.',
    )
  }
}

function validateXMLDeclaration(
  declaration: XMLDeclarationNode,
  errors: ParseDiagnostic[],
) {
  const version = declaration.attributes[0]

  if (
    version?.key?.value !== 'version' ||
    !version.value ||
    !version.quoteChar
  ) {
    addError(
      errors,
      ParseErrorType.InvalidXMLDeclaration,
      'The XML declaration must start with a quoted version attribute.',
      declaration,
      'The parser kept the malformed XML declaration in the AST.',
    )
  }

  const seenNames = new Set<string>()
  let lastAttributeOrder = -1

  for (const attribute of declaration.attributes) {
    validateXMLDeclarationAttribute(attribute, seenNames, errors)

    const name = attribute.key?.value
    const order = name ? XML_DECLARATION_ATTRIBUTE_ORDER.get(name) : undefined

    if (order !== undefined && order < lastAttributeOrder) {
      addError(
        errors,
        ParseErrorType.InvalidXMLDeclaration,
        `XML declaration attribute "${name}" is out of order.`,
        attribute,
        'The parser kept declaration attributes in source order.',
      )
    }

    if (order !== undefined) {
      lastAttributeOrder = order
    }
  }
}

function validateDeclarationTokens(
  tokens: AnyToken[],
  root: ElementNode | undefined,
  startOffset: number,
  errors: ParseDiagnostic[],
) {
  const xmlDeclarations = tokens.filter(
    token => token.type === TokenTypes.XMLDeclarationOpen,
  )

  for (const [index, token] of xmlDeclarations.entries()) {
    if (token.range[0] !== startOffset) {
      addError(
        errors,
        ParseErrorType.InvalidXMLDeclaration,
        'The XML declaration must be the first construct in the document.',
        token,
        'The parser kept parsing the document after the misplaced declaration.',
      )
    }

    if (index > 0) {
      addError(
        errors,
        ParseErrorType.InvalidXMLDeclaration,
        'An XML document cannot contain multiple XML declarations.',
        token,
        'The parser kept every declaration token for source inspection.',
      )
    }
  }

  const doctypes = tokens.filter(token => token.type === TokenTypes.DoctypeOpen)

  for (const [index, token] of doctypes.entries()) {
    if (root && token.range[0] > root.range[0]) {
      addError(
        errors,
        ParseErrorType.InvalidDoctype,
        'The doctype declaration must appear before the root element.',
        token,
        'The parser kept parsing after the misplaced doctype declaration.',
      )
    }

    if (index > 0) {
      addError(
        errors,
        ParseErrorType.InvalidDoctype,
        'An XML document cannot contain multiple doctype declarations.',
        token,
        'The parser kept every doctype token for source inspection.',
      )
    }
  }
}

function validateDoctype(
  doctype: DoctypeNode,
  root: ElementNode | undefined,
  errors: ParseDiagnostic[],
) {
  const [rootAttribute, externalID, ...identifiers] = doctype.attributes
  const declaredRoot = rootAttribute?.value?.value

  if (!declaredRoot) {
    addError(
      errors,
      ParseErrorType.InvalidDoctype,
      'A doctype declaration must name its root element.',
      doctype,
      'The parser kept the incomplete doctype in the AST.',
    )

    return
  }

  if (!isValidXMLName(declaredRoot)) {
    addError(
      errors,
      ParseErrorType.InvalidDoctype,
      `Invalid doctype root name "${declaredRoot}".`,
      doctype.attributes[0],
      'The parser kept the declared root name in the AST.',
    )
  }

  if (rootAttribute.quoteChar) {
    addError(
      errors,
      ParseErrorType.InvalidDoctype,
      'The doctype root name must not be quoted.',
      rootAttribute,
      'The parser kept the quoted root name in the AST.',
    )
  }

  if (root && declaredRoot !== root.name) {
    addError(
      errors,
      ParseErrorType.InvalidDoctype,
      `Doctype root "${declaredRoot}" does not match document root "${root.name}".`,
      doctype.attributes[0],
      'The parser kept the doctype and document root unchanged.',
    )
  }

  if (!externalID) {
    return
  }

  const keyword = externalID.value?.value
  const expectedIdentifiers =
    keyword === 'SYSTEM' ? 1 : keyword === 'PUBLIC' ? 2 : 0

  if (
    externalID.quoteChar ||
    expectedIdentifiers === 0 ||
    identifiers.length !== expectedIdentifiers ||
    identifiers.some(identifier => !identifier.quoteChar || !identifier.value)
  ) {
    addError(
      errors,
      ParseErrorType.InvalidDoctype,
      'A doctype external ID must be SYSTEM with one quoted identifier or PUBLIC with two quoted identifiers.',
      externalID,
      'The parser kept the malformed external ID in the AST.',
    )
  }

  for (let index = 1; index < doctype.attributes.length; index++) {
    const previous = doctype.attributes[index - 1]
    const attribute = doctype.attributes[index]

    if (previous.range[1] === attribute.range[0]) {
      addError(
        errors,
        ParseErrorType.InvalidDoctype,
        'Doctype names and identifiers must be separated by XML whitespace.',
        attribute,
        'The parser kept the adjacent doctype fields in the AST.',
      )
    }
  }

  const publicID = identifiers[0]

  if (
    keyword === 'PUBLIC' &&
    publicID?.value &&
    !PUBLIC_ID_PATTERN.test(publicID.value.value)
  ) {
    addError(
      errors,
      ParseErrorType.InvalidDoctype,
      'The doctype public identifier contains a forbidden character.',
      publicID,
      'The parser kept the original public identifier in the AST.',
    )
  }
}

function validateTree(document: DocumentNode, errors: ParseDiagnostic[]) {
  const stack = [...document.children]

  while (stack.length > 0) {
    const node = stack.pop()

    if (!node) {
      continue
    }

    switch (node.type) {
      case NodeTypes.Comment:
        validateComment(node, errors)
        break
      case NodeTypes.Element:
        validateElement(node, errors)

        for (const child of node.children) {
          stack.push(child)
        }

        break
      case NodeTypes.Text:
        if (node.value.includes('<') || node.value.includes(']]>')) {
          addError(
            errors,
            ParseErrorType.InvalidCharacter,
            'Character data must not contain unescaped "<" or "]]>".',
            node,
            'The parser kept the original text in the AST.',
          )
        }

        break
      case NodeTypes.ProcessingInstruction:
        validateProcessingInstruction(node, errors)
        break
    }
  }
}

function isValidReference(body: string, xml11: boolean): boolean {
  if (isValidXMLName(body)) {
    return true
  }

  const parts = NUMERIC_REFERENCE_PATTERN.exec(body)?.groups

  if (!parts) {
    return false
  }

  const codePoint = parts.hex
    ? Number.parseInt(parts.hex, 16)
    : Number(parts.decimal)

  if (codePoint === 0 || codePoint > 0x10_ffff) {
    return false
  }

  if (xml11 && codePoint < 0x20) {
    return true
  }

  return !INVALID_XML_CHARACTER.test(String.fromCodePoint(codePoint))
}

function validateReferences(
  token: AnyToken,
  xml11: boolean,
  sourceCode: SourceCode,
  errors: ParseDiagnostic[],
) {
  for (const match of token.value.matchAll(REFERENCE_PATTERN)) {
    const [raw, body] = match

    if (!raw.endsWith(';') || !isValidReference(body, xml11)) {
      const start = token.range[0] + match.index
      const range: Range = [start, start + raw.length]

      addError(
        errors,
        token.type === TokenTypes.AttributeValue
          ? ParseErrorType.InvalidAttribute
          : ParseErrorType.InvalidCharacter,
        'Malformed XML entity or character reference.',
        { range, loc: sourceCode.getLocationOf(range) },
        'The parser kept the original source content.',
      )
    }
  }
}

function validateTokenSyntax(
  tokens: AnyToken[],
  xml11: boolean,
  sourceCode: SourceCode,
  errors: ParseDiagnostic[],
) {
  for (const [index, token] of tokens.entries()) {
    if (
      INVALID_XML_CHARACTER.test(token.value) ||
      (xml11 && XML_11_RESTRICTED_LITERAL.test(token.value))
    ) {
      addError(
        errors,
        ParseErrorType.InvalidCharacter,
        'XML content contains a forbidden character.',
        token,
        'The parser kept the original source content.',
      )
    }

    if (
      (token.type === TokenTypes.Text ||
        token.type === TokenTypes.AttributeValue) &&
      token.value.includes('&')
    ) {
      validateReferences(token, xml11, sourceCode, errors)
    }

    const previous = tokens[index - 1]

    if (token.type === TokenTypes.DoctypeOpen && token.value !== '<!DOCTYPE') {
      addError(
        errors,
        ParseErrorType.InvalidDoctype,
        'A doctype declaration must start with "<!DOCTYPE" followed by XML whitespace.',
        token,
        'The parser kept the malformed doctype opening token.',
      )
    }

    if (
      previous &&
      previous.range[1] === token.range[0] &&
      ((token.type === TokenTypes.AttributeKey &&
        previous.type === TokenTypes.AttributeValueWrapperEnd) ||
        (token.type === TokenTypes.XMLDeclarationAttributeKey &&
          previous.type === TokenTypes.XMLDeclarationAttributeValueWrapperEnd))
    ) {
      addError(
        errors,
        token.type === TokenTypes.AttributeKey
          ? ParseErrorType.InvalidAttribute
          : ParseErrorType.InvalidXMLDeclaration,
        'Attributes must be separated by XML whitespace.',
        token,
        'The parser kept the attributes in source order.',
      )
    }

    if (
      token.type === TokenTypes.OpenTagEnd &&
      token.value !== '>' &&
      token.value !== '/>'
    ) {
      addError(
        errors,
        ParseErrorType.UnexpectedToken,
        'An opening tag must end with ">" or "/>".',
        token,
        'The parser kept the element in the AST.',
      )
    }

    if (
      token.type === TokenTypes.CloseTag &&
      (isWhitespace(token.value[2]) ||
        !isValidXMLName(trimXMLWhitespace(token.value.slice(2, -1))))
    ) {
      addError(
        errors,
        ParseErrorType.InvalidCharacter,
        'A closing tag must contain a name followed only by optional XML whitespace.',
        token,
        'The parser kept the recovered closing tag.',
      )
    }

    if (token.type === TokenTypes.DoctypeClose && token.value !== '>') {
      addError(
        errors,
        ParseErrorType.InvalidDoctype,
        'A doctype internal subset must be followed by optional XML whitespace and ">".',
        token,
        'The parser kept the doctype in the AST.',
      )
    }
  }
}

/**
 * Validate document-level XML well-formedness after AST construction.
 *
 * @param document - Document AST produced by the tree builder.
 * @param tokens - Original tokenizer output, including declaration delimiters.
 * @param sourceCode - Original source text and its location index.
 * @returns Well-formedness diagnostics in source order.
 */
export function validateDocument(
  document: DocumentNode,
  tokens: AnyToken[],
  sourceCode: SourceCode,
): ParseDiagnostic[] {
  const errors: ParseDiagnostic[] = []
  const startOffset = sourceCode.source.startsWith('\u{FEFF}') ? 1 : 0
  const declaration = document.children[0]
  const xml11 =
    declaration?.type === NodeTypes.XMLDeclaration &&
    declaration.range[0] === startOffset &&
    declaration.attributes[0]?.key?.value === 'version' &&
    declaration.attributes[0]?.value?.value === '1.1'
  const roots = document.children.filter(
    node => node.type === NodeTypes.Element,
  )
  const [root] = roots

  if (root) {
    for (const extraRoot of roots.slice(1)) {
      addError(
        errors,
        ParseErrorType.InvalidDocument,
        'An XML document cannot contain multiple root elements.',
        extraRoot,
        'The parser kept every root element in source order.',
      )
    }
  } else {
    addError(
      errors,
      ParseErrorType.InvalidDocument,
      'An XML document must contain exactly one root element.',
      document,
      'The parser returned the rootless document for inspection.',
    )
  }

  for (const node of document.children) {
    if (node.type === NodeTypes.Text && /[^\t\n\r ]/u.test(node.value)) {
      addError(
        errors,
        ParseErrorType.InvalidDocument,
        'Character data is not allowed outside the root element.',
        node,
        'The parser kept the top-level text node in the AST.',
      )
    } else if (node.type === NodeTypes.CDATA) {
      addError(
        errors,
        ParseErrorType.InvalidDocument,
        'CDATA sections are not allowed outside the root element.',
        node,
        'The parser kept the top-level CDATA node in the AST.',
      )
    } else if (node.type === NodeTypes.XMLDeclaration) {
      validateXMLDeclaration(node, errors)
    }
  }

  validateDeclarationTokens(tokens, root, startOffset, errors)

  for (const node of document.children) {
    if (node.type === NodeTypes.Doctype) {
      validateDoctype(node, root, errors)
    }
  }

  validateTree(document, errors)
  validateTokenSyntax(tokens, xml11, sourceCode, errors)

  return sortDiagnostics(errors)
}
