<template>
  <button
    type="button"
    class="group fixed bottom-6 right-6 z-40 flex items-center gap-2"
    aria-label="打开 AI 助手"
    @click="emit('toggle')"
  >
    <!-- 悬停时从左侧滑出的标签：平时收起，靠悬停才显形 -->
    <span
      class="pointer-events-none translate-x-1 opacity-0 whitespace-nowrap border border-ink bg-paper px-2.5 py-1 font-serif text-[13px] tracking-[0.16em] text-ink transition-all duration-200 ease-out group-hover:translate-x-0 group-hover:opacity-100"
    >
      问 AI
    </span>

    <!-- 未落墨的圆印：朱红描边，悬停时「盖下去」填满 -->
    <span
      class="flex h-12 w-12 items-center justify-center rounded-full border-2 border-vermillion bg-paper font-serif text-[14px] text-vermillion transition-all duration-200 ease-out group-hover:bg-vermillion group-hover:text-paper-soft"
    >
      问
    </span>
  </button>
</template>

<script setup lang="ts">
const emit = defineEmits<{ (e: 'toggle'): void }>()
</script>
