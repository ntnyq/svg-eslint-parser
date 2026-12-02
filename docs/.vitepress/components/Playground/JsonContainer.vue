<script lang="ts" setup>
import { useSharedPlaygroundState } from '../../composables/usePlaygroundState'

const { parseResultJson } = useSharedPlaygroundState()
</script>

<template>
  <div class="relative h-full w-full">
    <Editor
      v-if="parseResultJson"
      :model-value="parseResultJson"
      label="Parser result JSON"
      language="json"
      disabled
    />
    <p
      v-else
      role="status"
      class="p-6 text-sm text-$vp-c-text-2"
    >
      This AST could not be serialized to JSON. Use the Tree or Tokens view to
      inspect it.
    </p>
  </div>
</template>
