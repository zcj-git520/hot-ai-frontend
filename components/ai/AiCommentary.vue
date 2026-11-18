<template>
  <section v-if="points.length" class="border-t-2 border-ink pt-4 mt-8">
    <button
      type="button"
      class="flex w-full items-center justify-between text-left font-serif font-bold tracking-[0.22em] text-[13px] uppercase hover:text-vermillion transition-colors"
      :aria-expanded="open"
      @click="open = !open"
    >
      <span>编 辑 按 语</span>
      <span class="text-[11px] tracking-normal font-mono text-ink-mute">
        {{ open ? '收起 ▲' : '展开 ▼' }}
      </span>
    </button>
    <ol v-if="open" class="mt-4 space-y-2">
      <li
        v-for="(point, i) in points"
        :key="i"
        class="flex gap-3 font-serif text-[15px] leading-[1.75] text-ink"
      >
        <span class="shrink-0 font-mono text-ink-mute">{{ i + 1 }}</span>
        <span>{{ point }}</span>
      </li>
    </ol>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

const props = defineProps<{ points?: string[] }>()

const open = ref(false)

// 最多 3 条
const points = computed(() => (props.points || []).filter(Boolean).slice(0, 3))
</script>
