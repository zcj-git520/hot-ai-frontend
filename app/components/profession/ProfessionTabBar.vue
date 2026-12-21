<template>
  <div class="pt-tab-bar" role="tablist">
    <button
      v-for="t in tabs"
      :key="t.key"
      type="button"
      role="tab"
      :aria-selected="active === t.key"
      :class="['pt-tab-bar__btn', { 'pt-tab-bar__btn--active': active === t.key }]"
      @click="onClick(t.key)"
    >
      <span class="pt-tab-bar__label">{{ t.label }}</span>
      <span v-if="typeof t.count === 'number'" class="pt-tab-bar__count">({{ t.count }})</span>
    </button>
  </div>
</template>

<script setup lang="ts">
type TabKey = 'risk' | 'learning' | 'recruit' | 'ai'
interface Tab { key: TabKey; label: string; count?: number }

defineProps<{
  active: TabKey
  tabs: Tab[]
}>()
const emit = defineEmits<{ (e: 'change', k: TabKey): void }>()
function onClick(k: TabKey) { emit('change', k) }
</script>

<style scoped>
.pt-tab-bar {
  display: grid;
  /* 01A 加了「AI 解读」页签 → 4 列；原来 3 列时第 4 个会折到第二行 */
  grid-template-columns: repeat(4, 1fr);
  border-bottom: 2px solid var(--ink, #1A1714);
  background: var(--paper, #FAF7F0);
}
.pt-tab-bar__btn {
  padding: 14px 24px;
  font-family: 'Noto Serif SC', serif;
  text-align: center;
  border-right: 1px solid var(--rule-soft, #C9C0B0);
  background: transparent;
  color: var(--ink, #1A1714);
  cursor: pointer;
  transition: background 120ms, color 120ms;
}
.pt-tab-bar__btn:last-child { border-right: 0; }
.pt-tab-bar__btn--active {
  background: var(--ink, #1A1714);
  color: var(--paper-soft, #FAF7F0);
}
.pt-tab-bar__count {
  color: var(--ink-mute, #7A6B5A);
  font-family: 'IBM Plex Mono', monospace;
  font-size: 11px;
}
.pt-tab-bar__btn--active .pt-tab-bar__count { color: var(--paper-soft, #FAF7F0); }
@media (max-width: 600px) {
  .pt-tab-bar__btn { padding: 10px 14px; font-size: 13px; }
}
</style>