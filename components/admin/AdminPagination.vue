<script setup lang="ts">
defineProps<{
  current: number
  total: number
  pages: (number | string)[]
}>()

defineEmits<{
  (e: 'prev'): void
  (e: 'next'): void
  (e: 'goto', page: number): void
}>()
</script>

<template>
  <div v-if="total > 1" class="pagination">
    <span class="pagination-info">
      第 <strong>{{ current }}</strong> 页 · 共 {{ total }} 页
    </span>
    <div class="pagination-controls">
      <button class="page-btn" :disabled="current === 1" @click="$emit('prev')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6"/></svg>
      </button>
      <button
        v-for="(p, i) in pages"
        :key="i"
        class="page-number"
        :class="{ active: p === current, ellipsis: p === '...' }"
        :disabled="p === '...'"
        @click="typeof p === 'number' && $emit('goto', p)"
      >
        {{ p }}
      </button>
      <button class="page-btn" :disabled="current === total" @click="$emit('next')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 1.5rem;
  margin-top: 1rem;
  border-top: 1px solid var(--rule-faint);
  flex-wrap: wrap;
  gap: 0.75rem;
}
.pagination-info {
  font-size: 0.75rem;
  color: var(--ink-mute);
  letter-spacing: 0.04em;
}
.pagination-info strong {
  color: var(--ink);
  font-family: 'Bricolage Grotesque', system-ui, sans-serif;
}
.pagination-controls {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}
.page-btn,
.page-number {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 2rem;
  height: 2rem;
  padding: 0 0.5rem;
  font: inherit;
  font-size: 0.8125rem;
  color: var(--ink-mute);
  background: var(--paper);
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
  cursor: pointer;
  transition: all 160ms ease;
}
.page-btn svg {
  width: 14px;
  height: 14px;
}
.page-btn:hover:not(:disabled),
.page-number:hover:not(:disabled):not(.ellipsis) {
  background: var(--paper-soft);
  border-color: var(--ink);
  color: var(--ink);
}
.page-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.page-number.active {
  background: var(--ink);
  border-color: var(--ink);
  color: var(--paper);
  font-weight: 600;
}
.page-number.ellipsis {
  border: none;
  background: transparent;
  cursor: default;
}
</style>