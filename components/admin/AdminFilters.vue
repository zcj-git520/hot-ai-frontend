<script setup lang="ts">
const props = defineProps<{
  searchValue: string
  searchPlaceholder?: string
  hasActiveFilters?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:searchValue', value: string): void
  (e: 'search'): void
  (e: 'clear'): void
}>()

function onInput(e: Event) {
  emit('update:searchValue', (e.target as HTMLInputElement).value)
}
</script>

<template>
  <div class="filters-bar">
    <div class="search-wrap">
      <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.35-4.35" />
      </svg>
      <input
        :value="props.searchValue"
        type="search"
        class="search-input"
        :placeholder="searchPlaceholder || '搜索…'"
        @input="onInput"
        @keyup.enter="$emit('search')"
      />
    </div>

    <div class="filter-group">
      <slot name="filters" />
    </div>

    <div class="action-group">
      <button class="btn-apply" type="button" @click="$emit('search')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M22 3 2 3l8 9.46V19l4 2v-8.54L22 3z" />
        </svg>
        <span>应用筛选</span>
      </button>
      <button
        v-if="hasActiveFilters"
        class="btn-clear"
        type="button"
        @click="$emit('clear')"
      >
        清 除
      </button>
    </div>
  </div>
</template>

<style scoped>
.filters-bar {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  padding: 1rem 1.125rem;
  margin-bottom: 1.5rem;
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-top: 2px solid var(--ink);
  border-radius: 4px;
  flex-wrap: wrap;
}
.search-wrap {
  position: relative;
  flex: 1 1 240px;
  min-width: 200px;
}
.search-icon {
  position: absolute;
  top: 50%;
  left: 0.875rem;
  transform: translateY(-50%);
  width: 16px;
  height: 16px;
  color: var(--ink-mute);
  pointer-events: none;
}
.search-input {
  width: 100%;
  padding: 0.625rem 0.875rem 0.625rem 2.5rem;
  font: inherit;
  font-size: 0.875rem;
  color: var(--ink);
  background: var(--paper);
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
  transition: all 200ms ease;
}
.search-input:focus {
  outline: none;
  border-color: var(--ink);
  box-shadow: 0 0 0 2px var(--ink-faint);
}
.search-input::placeholder {
  color: var(--ink-faint);
}
.filter-group {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  flex-wrap: wrap;
}
.filter-group :deep(select) {
  padding: 0.5rem 2rem 0.5rem 0.875rem;
  font: inherit;
  font-size: 0.8125rem;
  color: var(--ink);
  background: var(--paper) url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%231A1714' stroke-width='2'><polyline points='6 9 12 15 18 9'/></svg>") no-repeat right 0.625rem center / 14px;
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
  appearance: none;
  cursor: pointer;
  transition: all 200ms ease;
}
.filter-group :deep(select:hover) {
  border-color: var(--ink);
}
.filter-group :deep(select:focus) {
  outline: none;
  border-color: var(--ink);
  box-shadow: 0 0 0 2px var(--ink-faint);
}
.action-group {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-left: auto;
}
.btn-apply {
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
.btn-apply svg {
  width: 14px;
  height: 14px;
}
.btn-apply:hover {
  background: var(--vermillion);
  border-color: var(--vermillion);
}
.btn-clear {
  padding: 0.5rem 0.875rem;
  font: inherit;
  font-size: 0.8125rem;
  color: var(--ink-mute);
  background: transparent;
  border: 1px dashed var(--rule-soft);
  border-radius: 3px;
  cursor: pointer;
  letter-spacing: 0.08em;
  transition: all 200ms ease;
}
.btn-clear:hover {
  color: var(--vermillion);
  border-color: var(--vermillion);
}
</style>