<script lang="ts" setup>
import { EditorView } from '@codemirror/view'
import { computed } from 'vue'
import { useSharedPlaygroundState } from '../../composables/usePlaygroundState'

const props = defineProps<{ wrap: boolean }>()
const { code, selectedRange } = useSharedPlaygroundState()
const extensions = computed(() => (props.wrap ? [EditorView.lineWrapping] : []))
</script>

<template>
  <div class="relative h-full w-full">
    <Editor
      v-model="code"
      :selection="selectedRange"
      :extensions
      label="SVG source code"
      language="xml"
    />
  </div>
</template>
