<script lang="ts" setup>
import { useEventListener } from '@vueuse/core'
import { onMounted, ref } from 'vue'
import { useSharedPlaygroundState } from '../composables/usePlaygroundState'

const { importFile } = useSharedPlaygroundState()

const isDragging = ref(false)

let dragCounter = 0

function isFileDrag(evt: DragEvent) {
  return evt.dataTransfer?.types && evt.dataTransfer.types.includes('Files')
}

function onDragEnter(evt: DragEvent) {
  if (!isFileDrag(evt)) {
    return
  }

  evt.preventDefault()
  dragCounter++
  isDragging.value = true
}

function onDragLeave(evt: DragEvent) {
  if (!isFileDrag(evt)) {
    return
  }

  evt.preventDefault()
  dragCounter = Math.max(0, dragCounter - 1)

  if (dragCounter <= 0) {
    isDragging.value = false
  }
}

function onDragOver(evt: DragEvent) {
  if (isFileDrag(evt)) {
    evt.preventDefault()
  }
}

function onDrop(evt: DragEvent) {
  if (!isFileDrag(evt)) {
    return
  }

  evt.preventDefault()
  isDragging.value = false
  dragCounter = 0

  const file = evt.dataTransfer?.files[0]

  if (file) {
    importFile(file)
  }
}

onMounted(() => {
  useEventListener('dragenter', onDragEnter)
  useEventListener('dragleave', onDragLeave)
  useEventListener('dragover', onDragOver)
  useEventListener('drop', onDrop)
})
</script>

<template>
  <div
    v-if="isDragging"
    class="z-dropzone pointer-events-auto fixed inset-0 p-10 backdrop-blur-5"
  >
    <div
      class="border-dashed- border-base h-full w-full flex flex-col items-center justify-center border-3 rounded-2xl bg-white/50 dark:bg-black:50"
    >
      <p class="text-xl">Drop SVG file here</p>
    </div>
  </div>
</template>
