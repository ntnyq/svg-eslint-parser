import { describe, expect, it } from 'vitest'
import { Chars } from '../src/tokenizer/chars'
import { CharsBuffer } from '../src/tokenizer/charsBuffer'

describe('tokenizer character buffers', () => {
  it('compares the combined text after appending adjacent characters', () => {
    const chars = new Chars('<', [2, 3])

    chars.append(new Chars('g', [3, 4]))

    expect(chars.equals('<g')).toBe(true)
    expect(chars.equals('<')).toBe(false)
    expect(chars.range).toEqual([2, 4])
  })

  it('removes the outer chunks without changing the remaining source range', () => {
    const buffer = new CharsBuffer()
    const content = new CharsBuffer()
    const end = new CharsBuffer()

    buffer.concat(new Chars('"', [5, 6]))
    content.concat(new Chars('value', [6, 11]))
    end.concat(new Chars('"', [11, 12]))
    buffer.concatBuffer(content)
    buffer.concatBuffer(end)

    buffer.removeFirst()
    buffer.removeLast()

    expect(buffer.value()).toBe('value')
    expect(buffer.first().range).toEqual([6, 11])
    expect(buffer.length()).toBe(5)
  })
})
