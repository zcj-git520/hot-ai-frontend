<template>
  <span class="ctb" :class="[`ctb--${meta.key}`, size === 'sm' ? 'ctb--sm' : '']">
    <span class="ctb__glyph">{{ meta.glyph }}</span>
    <span class="ctb__label">{{ meta.label }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{ type?: string; size?: 'sm' | 'md' }>(), {
  type: 'article',
  size: 'md',
})

const TABLE: Record<string, { key: string; glyph: string; label: string }> = {
  article: { key: 'article', glyph: '文', label: '文 章' },
  video: { key: 'video', glyph: '影', label: '视 频' },
  practice: { key: 'practice', glyph: '练', label: '实 践' },
  external: { key: 'external', glyph: '链', label: '外 链' },
}

const meta = computed(() => TABLE[props.type] || { key: 'article', glyph: '文', label: props.type })
</script>

<style scoped>
.ctb {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  border: 1px solid var(--rule-soft);
  padding: 0.2rem 0.55rem 0.2rem 0.2rem;
  font-family: 'Noto Serif SC', serif;
  line-height: 1;
  white-space: nowrap;
  background: var(--paper-soft, #F7F1E0);
}
.ctb__glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.35rem;
  height: 1.35rem;
  font-weight: 900;
  font-size: 0.82rem;
  color: var(--paper-soft, #F7F1E0);
}
.ctb__label {
  font-size: 11px;
  letter-spacing: 0.08em;
  color: var(--ink-soft);
}
.ctb--sm { padding: 0.12rem 0.45rem 0.12rem 0.12rem; }
.ctb--sm .ctb__glyph { width: 1.1rem; height: 1.1rem; font-size: 0.72rem; }
.ctb--sm .ctb__label { font-size: 10px; }

/* per-type accent — the glyph tile carries the color, label stays ink for legibility */
.ctb--article  .ctb__glyph { background: var(--moss, #3F5D3A); }
.ctb--video    .ctb__glyph { background: var(--vermillion, #B5202A); }
.ctb--practice .ctb__glyph { background: var(--ochre, #A87326); }
.ctb--external .ctb__glyph { background: var(--indigo, #1F3147); }
</style>
