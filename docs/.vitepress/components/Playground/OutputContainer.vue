<script lang="ts" setup>
import { useClipboard } from '@vueuse/core'
import { defineAsyncComponent, shallowRef, useId, watch } from 'vue'
import { useSharedPlaygroundState } from '../../composables/usePlaygroundState'
import { OutputTab } from '../../constants'
import type { TabOption } from '../ui/tabOption'

const TreeContainer = defineAsyncComponent(() => import('./TreeContainer.vue'))
const JsonContainer = defineAsyncComponent(() => import('./JsonContainer.vue'))
const TokensContainer = defineAsyncComponent(
  () => import('./TokensContainer.vue'),
)

const {
  activeOutputTab,
  parseError,
  parseResultJson,
  parseResult,
  parseDurationMs,
  errorRecovery,
  summary,
} = useSharedPlaygroundState()

const { copy, copied } = useClipboard({ legacy: true })
const copyError = shallowRef('')
const panelId = useId()

watch(parseResult, () => {
  copyError.value = ''
})

async function copyParserResult() {
  const json = parseResultJson.value

  if (!json) {
    copyError.value = 'This AST could not be serialized to JSON.'

    return
  }

  copyError.value = ''

  try {
    await copy(json)
  } catch {
    copyError.value = 'Could not copy the parser result.'
  }
}

const outputTabOptions: TabOption<OutputTab>[] = [
  { name: OutputTab.Tree, title: 'Tree' },
  { name: OutputTab.Json, title: 'JSON' },
  { name: OutputTab.Tokens, title: 'Tokens' },
]
</script>

<template>
  <section
    aria-label="Parser output"
    class="relative h-full min-w-0 flex flex-col"
  >
    <div class="pg-panel-heading">
      <Tabs
        v-model="activeOutputTab"
        :options="outputTabOptions"
        :panel-id
        label="Output view"
      />
      <button
        @click="copyParserResult"
        :disabled="
          !parseResult ||
          (activeOutputTab === OutputTab.Json && !parseResultJson)
        "
        :aria-label="copied ? 'Copied JSON' : 'Copy parser result as JSON'"
        :title="copied ? 'Copied JSON' : 'Copy parser result as JSON'"
        type="button"
        class="pg-button mr-2 !px-2"
      >
        <span
          :class="copied ? 'i-lucide:check' : 'i-lucide:copy'"
          aria-hidden="true"
        />
      </button>
    </div>
    <p
      v-if="copyError"
      class="px-3 py-2 text-xs text-$vp-c-danger-1"
      role="status"
    >
      {{ copyError }}
    </p>
    <div
      v-if="parseError"
      :aria-labelledby="`${panelId}-${activeOutputTab}`"
      :id="panelId"
      class="min-h-0 flex-1 overflow-auto p-6"
      role="tabpanel"
    >
      <div
        class="mb-4 i-lucide:file-warning text-2xl text-$vp-c-danger-1"
        aria-hidden="true"
      />
      <h2 class="mb-2 text-sm font-semibold">Parsing stopped</h2>
      <p class="break-words text-sm text-$vp-c-text-2">{{ parseError }}</p>
      <button
        @click="errorRecovery = true"
        v-if="!errorRecovery"
        class="pg-button mt-4 bg-$vp-c-brand-soft text-$vp-c-brand-1"
        type="button"
      >
        Try error recovery
      </button>
    </div>
    <div
      v-else
      :aria-labelledby="`${panelId}-${activeOutputTab}`"
      :id="panelId"
      class="min-h-0 flex-1"
      role="tabpanel"
    >
      <JsonContainer v-if="activeOutputTab === OutputTab.Json" />
      <TreeContainer v-else-if="activeOutputTab === OutputTab.Tree" />
      <TokensContainer v-else-if="activeOutputTab === OutputTab.Tokens" />
    </div>
    <footer class="pg-panel-footer">
      <span>{{
        parseResult ? `${summary.nodes} document nodes` : 'No AST available'
      }}</span>
      <span>{{ parseDurationMs.toFixed(2) }} ms</span>
    </footer>
  </section>
</template>
