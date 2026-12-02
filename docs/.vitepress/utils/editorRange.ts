import type { Range } from 'svg-eslint-parser'

export function toEditorRange(source: string, [start, end]: Range): Range {
  let editorStart = start
  let editorEnd = end

  // CodeMirror represents each CRLF pair as one document position.
  for (const { index } of source.matchAll(/\r\n/gu)) {
    if (index + 1 >= end) {
      break
    }

    editorEnd--

    if (index + 1 < start) {
      editorStart--
    }
  }

  return [editorStart, editorEnd]
}
