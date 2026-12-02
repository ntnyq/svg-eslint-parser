<script lang="ts" setup>
defineProps<{
  className?: string
  expanded: boolean
  value?: string
}>()
const emit = defineEmits<{
  click: [event: MouseEvent]
}>()
</script>

<template>
  <PropertyLink
    @click="emit('click', $event)"
    :class="[className]"
    :expanded
    class="property-name"
  >
    {{ value }}
  </PropertyLink>
</template>
