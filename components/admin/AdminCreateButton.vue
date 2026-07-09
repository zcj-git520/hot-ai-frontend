<script setup lang="ts">
defineProps<{
  label: string
}>()
defineEmits<{
  (e: 'click'): void
}>()
</script>

<template>
  <button class="btn-create" type="button" @click="$emit('click')">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
    <span>{{ label }}</span>
  </button>
</template>

<style scoped>
.btn-create {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1.125rem;
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--paper);
  background: var(--vermillion);
  border: 1px solid var(--vermillion);
  border-radius: 3px;
  cursor: pointer;
  transition: all 200ms ease;
}
.btn-create svg {
  width: 14px;
  height: 14px;
}
.btn-create:hover {
  background: var(--vermillion-deep);
  border-color: var(--vermillion-deep);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(181, 32, 42, 0.25);
}
</style>