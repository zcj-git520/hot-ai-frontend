<script setup lang="ts">
interface StatItem {
  label: string
  value: number | string
  icon?: string     // 单字符印章, 例如 「全」「低」「中」「高」
  hint?: string     // 副说明文字
  accent?: 'ink' | 'vermillion' | 'moss' | 'ochre' | 'indigo'
  active?: boolean  // 当前选中态, 加深印章背景
}

defineProps<{
  items: StatItem[]
}>()

defineEmits<{
  (e: 'click', index: number): void
}>()
</script>

<template>
  <div class="stats-grid">
    <button
      v-for="(item, idx) in items"
      :key="idx"
      class="stat-card"
      :class="[`stat-card--${item.accent || 'ink'}`, { 'is-active': item.active }]"
      type="button"
      @click="$emit('click', idx)"
    >
      <span class="stat-seal">{{ item.icon || '·' }}</span>
      <div class="stat-body">
        <span class="stat-value">{{ item.value }}</span>
        <span class="stat-label">{{ item.label }}</span>
        <span v-if="item.hint" class="stat-hint">{{ item.hint }}</span>
      </div>
    </button>
  </div>
</template>

<style scoped>
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 1rem;
  margin-bottom: 2rem;
}
.stat-card {
  display: flex;
  align-items: stretch;
  gap: 0.875rem;
  padding: 1.125rem 1.25rem;
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-radius: 4px;
  cursor: pointer;
  transition: all 200ms ease;
  text-align: left;
  font: inherit;
  color: inherit;
  position: relative;
}
.stat-card::before {
  content: '';
  position: absolute;
  inset: 0;
  border-top: 2px solid var(--ink);
  pointer-events: none;
  opacity: 0.4;
}
.stat-card:hover {
  background: var(--paper);
  border-color: var(--ink);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(26, 23, 20, 0.06);
}
.stat-card.is-active {
  background: var(--paper);
  border-color: var(--ink);
  box-shadow: 0 0 0 2px var(--ink) inset;
}
.stat-seal {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  flex-shrink: 0;
  border: 1.5px solid var(--ink);
  font-family: 'Noto Serif SC', serif;
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--ink);
  background: var(--paper);
}
.stat-card--vermillion .stat-seal { color: var(--vermillion); border-color: var(--vermillion); }
.stat-card--moss .stat-seal       { color: var(--moss);       border-color: var(--moss); }
.stat-card--ochre .stat-seal      { color: var(--ochre);      border-color: var(--ochre); }
.stat-card--indigo .stat-seal     { color: var(--indigo);     border-color: var(--indigo); }
.stat-card.is-active .stat-seal {
  background: var(--ink);
  color: var(--paper);
}
.stat-card--vermillion.is-active .stat-seal { background: var(--vermillion); border-color: var(--vermillion); color: var(--paper); }
.stat-card--moss.is-active .stat-seal       { background: var(--moss);       border-color: var(--moss);       color: var(--paper); }
.stat-card--ochre.is-active .stat-seal      { background: var(--ochre);      border-color: var(--ochre);      color: var(--paper); }
.stat-card--indigo.is-active .stat-seal     { background: var(--indigo);     border-color: var(--indigo);     color: var(--paper); }
.stat-body {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  flex: 1;
  min-width: 0;
}
.stat-value {
  font-family: 'Bricolage Grotesque', system-ui, sans-serif;
  font-size: 1.75rem;
  font-weight: 700;
  line-height: 1;
  color: var(--ink);
}
.stat-label {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ink-mute);
}
.stat-hint {
  font-size: 0.7rem;
  color: var(--ink-faint);
  margin-top: 0.125rem;
}
</style>