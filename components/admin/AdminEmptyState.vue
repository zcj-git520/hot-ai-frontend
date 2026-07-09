<script setup lang="ts">
defineProps<{
  title: string
  hint?: string
  showAction?: boolean
  actionLabel?: string
}>()

defineEmits<{
  (e: 'action'): void
}>()
</script>

<template>
  <div class="empty-state">
    <div class="empty-mark">
      <svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
        <circle cx="60" cy="60" r="50" stroke="currentColor" stroke-width="1" stroke-dasharray="4 4" opacity="0.3" />
        <path d="M60 30v60M30 60h60" stroke="currentColor" stroke-width="1.5" opacity="0.5" />
        <circle cx="60" cy="60" r="20" stroke="currentColor" stroke-width="1.5" opacity="0.3" />
      </svg>
    </div>
    <h3 class="empty-title">{{ title }}</h3>
    <p v-if="hint" class="empty-hint">{{ hint }}</p>
    <button v-if="showAction" class="empty-action" type="button" @click="$emit('action')">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 5v14M5 12h14" />
      </svg>
      {{ actionLabel || '新建' }}
    </button>
  </div>
</template>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4rem 1.5rem;
  text-align: center;
  background: var(--paper-soft);
  border: 1px dashed var(--rule-soft);
  border-radius: 4px;
  color: var(--ink-mute);
}
.empty-mark {
  width: 80px;
  height: 80px;
  color: var(--ink-faint);
  margin-bottom: 1rem;
}
.empty-title {
  margin: 0 0 0.375rem;
  font-family: 'Noto Serif SC', serif;
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--ink);
}
.empty-hint {
  margin: 0 0 1.25rem;
  font-size: 0.8125rem;
  color: var(--ink-mute);
}
.empty-action {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--paper);
  background: var(--ink);
  border: 1px solid var(--ink);
  border-radius: 3px;
  cursor: pointer;
  transition: all 200ms ease;
}
.empty-action svg {
  width: 14px;
  height: 14px;
}
.empty-action:hover {
  background: var(--vermillion);
  border-color: var(--vermillion);
}
</style>