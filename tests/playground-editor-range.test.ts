import { describe, expect, it } from 'vitest'
import { toEditorRange } from '../docs/.vitepress/utils/editorRange'
import type { Range } from '../src'

describe('Playground editor ranges', () => {
  it.each<[Range, Range]>([
    [
      [0, 1],
      [0, 1],
    ],
    [
      [0, 2],
      [0, 2],
    ],
    [
      [0, 3],
      [0, 2],
    ],
    [
      [3, 7],
      [2, 6],
    ],
    [
      [10, 12],
      [8, 10],
    ],
    [
      [12, 12],
      [10, 10],
    ],
  ])('maps the source range %j to %j', (range, expected) => {
    expect(toEditorRange('a\r\nb\rc\nd\r\n😀', range)).toEqual(expected)
  })
})
