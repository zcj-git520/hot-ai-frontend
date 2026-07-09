<template>
  <div class="kpi">
    <div class="kpi__en">{{ en }}</div>
    <div class="kpi__val" :style="accent ? { color: accent } : undefined">
      <template v-if="display !== null">{{ display }}<span v-if="unit" class="kpi__unit">{{ unit }}</span></template>
      <template v-else>—</template>
    </div>
    <div class="kpi__label">{{ label }}</div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  value?: number | null
  label: string
  en?: string
  unit?: string
  accent?: string
  /** when true, format 12500 → 1.2万 */
  compact?: boolean
}>(), {
  value: null,
  en: '',
  unit: '',
  accent: '',
  compact: true,
})

const display = computed(() => {
  const v = props.value
  if (v === null || v === undefined || Number.isNaN(v)) return null
  if (!props.compact) return v.toLocaleString('en-US')
  if (v >= 10000) return (v / 10000).toFixed(v >= 100000 ? 0 : 1).replace(/\.0$/, '') + ' 万'
  if (v >= 1000) return (v / 1000).toFixed(1).replace(/\.0$/, '') + ' 千'
  return String(v)
})
</script>

<style scoped>
.kpi {
  border-top: 2px solid var(--ink);
  padding-top: 0.7rem;
}
.kpi__en {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 10px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ink-faint, #9A8E7E);
  min-height: 0.9rem;
}
.kpi__val {
  font-family: 'Noto Serif SC', serif;
  font-weight: 900;
  font-size: clamp(1.6rem, 2.4vw, 2.1rem);
  line-height: 1;
  color: var(--ink);
  margin: 0.35rem 0 0.4rem;
  letter-spacing: 0.01em;
}
.kpi__unit {
  font-size: 0.85rem;
  font-weight: 400;
  color: var(--ink-mute);
  margin-left: 0.2rem;
}
.kpi__label {
  font-family: 'Noto Serif SC', serif;
  font-size: 12px;
  letter-spacing: 0.14em;
  color: var(--ink-mute);
}
</style>
