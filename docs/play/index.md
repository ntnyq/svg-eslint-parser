---
layout: page
outline: false
aside: false
sidebar: false
pageClass: page-playground
---

<script setup lang="ts">
import { defineAsyncComponent } from 'vue'

// Keep the shared Playground state outside VitePress's page-module variants.
const Playground = defineAsyncComponent(
  () => import('../.vitepress/components/Playground/index.vue'),
)
</script>

<Playground />
