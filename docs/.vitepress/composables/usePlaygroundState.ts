import { createSharedComposable, useLocalStorage } from '@vueuse/core'
import { ParseError, parseForESLint } from 'svg-eslint-parser'
import { computed, shallowRef, watchEffect } from 'vue'
import { InputTab, OutputTab } from '../constants'
import { svgSample } from '../constants/sample'
import { packageName } from '../meta'
import { toEditorRange } from '../utils/editorRange'
import { summarizeDocument } from '../utils/summarizeDocument'
import type { ParseForESLintResult, Range } from 'svg-eslint-parser'

export function usePlaygroundState() {
  const code = useLocalStorage(`${packageName}:code`, svgSample)
  const parseResult = shallowRef<ParseForESLintResult | undefined>()
  const activeInputTab = shallowRef<InputTab>(InputTab.Code)
  const activeOutputTab = shallowRef<OutputTab>(OutputTab.Json)

  const importError = shallowRef('')
  const parseDurationMs = shallowRef(0)
  const parseError = shallowRef<string>()
  const errorRecovery = shallowRef(false)
  const errorRange = shallowRef<Range>()
  const selectedRange = shallowRef<Range>()
  const summary = computed(() => summarizeDocument(parseResult.value?.ast))
  const tokens = computed(() => parseResult.value?.ast.tokens ?? [])
  const diagnostics = computed(() => [
    ...(parseResult.value?.services.errors ?? []).map(error => ({
      ...error,
      severity: 'Error',
    })),
    ...(parseResult.value?.services.warnings ?? []).map(error => ({
      ...error,
      severity: 'Warning',
    })),
  ])
  const sourceSizeBytes = computed(
    () => new TextEncoder().encode(code.value).length,
  )
  const lineCount = computed(() => code.value.split(/\r\n|\r|\n/u).length)

  let importRequest = 0

  function selectRange(range: Range) {
    activeInputTab.value = InputTab.Code
    selectedRange.value = toEditorRange(code.value, range)
  }

  const parseResultJson = computed(() => {
    if (!parseResult.value) {
      return null
    }

    try {
      return JSON.stringify(parseResult.value, null, 2)
    } catch {
      return null
    }
  })
  const program = computed(() => parseResult.value?.ast)

  function resetPlayground() {
    importRequest++
    importError.value = ''
    code.value = svgSample
  }

  async function importFile(file: File) {
    const request = ++importRequest
    const sourceAtStart = code.value

    importError.value = ''

    if (!file.name.toLowerCase().endsWith('.svg')) {
      importError.value = 'Choose an SVG file.'

      return
    }

    try {
      const source = await file.text()

      if (request === importRequest && code.value === sourceAtStart) {
        code.value = source
      }
    } catch {
      if (request === importRequest) {
        importError.value =
          'Could not read this SVG. Try opening the file again.'
      }
    }
  }

  watchEffect(() => {
    const startTime = window.performance.now()

    selectedRange.value = undefined
    errorRange.value = undefined

    try {
      parseResult.value = parseForESLint(code.value, {
        errorRecovery: errorRecovery.value,
      })
      parseError.value = undefined
    } catch (error) {
      parseResult.value = undefined

      if (error instanceof ParseError) {
        errorRange.value = [error.index, error.index + 1]
      }

      parseError.value =
        error instanceof ParseError
          ? `Line ${error.lineNumber}, column ${error.column}: ${error.message}`
          : error instanceof Error
            ? error.message
            : String(error)
    } finally {
      parseDurationMs.value = window.performance.now() - startTime
    }
  })

  return {
    code,
    parseError,
    errorRecovery,
    errorRange,
    selectedRange,
    selectRange,
    summary,
    tokens,
    diagnostics,
    sourceSizeBytes,
    lineCount,

    parseResult,
    parseResultJson,
    program,

    parseDurationMs,

    activeInputTab,
    activeOutputTab,

    importError,
    importFile,
    resetPlayground,
  }
}

export const useSharedPlaygroundState =
  createSharedComposable(usePlaygroundState)
