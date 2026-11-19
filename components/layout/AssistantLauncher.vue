<template>
  <button
    type="button"
    class="fixed bottom-6 right-6 z-40 flex h-12 w-12 items-center justify-center rounded-full border-2 border-ink bg-paper font-serif text-[13px] shadow-sm transition-transform hover:scale-105"
    aria-label="打开 AI 助手"
    @click="emit('toggle')"
  >
    问
  </button>
</template>

<script setup lang="ts">
const emit = defineEmits<{ (e: 'toggle'): void }>()
</script>
