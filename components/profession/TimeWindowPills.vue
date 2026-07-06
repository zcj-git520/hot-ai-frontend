<template>
  <ol v-if="visible" class="tw" :class="{ 'tw--compact': compact }">
    <li
      v-for="item in items"
      :key="item.key"
      class="tw__row"
      :style="{ '--tw-color': item.color }"
    >
      <span class="tw__bracket tw__bracket--l">「</span>
      <span class="tw__period">{{ item.period }}</span>
      <span class="tw__sep">·</span>
      <span class="tw__label">{{ item.label }}</span>
      <span class="tw__bracket tw__bracket--r">」</span>
    </li>
  </ol>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  timeline: Record<string, string> | null | undefined
  riskColor?: string
  /** compact 时省略括号、缩小字号，用于卡片内 */
  compact?: boolean
}>()

const RISK_COLORS: Record<string, string> = {
  extreme: '#B5202A',
  high:    '#A87326',
  medium:  '#1A1714',
  low:     '#3F5D3A',
}

const DEFAULT_COLOR = '#1A1714'

const PERIOD_LABELS: Record<string, string> = {
  short_term: '3 年内',
  mid_term:   '5 年内',
  long_term:  '10 年内',
}

interface PillItem {
  key: string
  period: string
  label: string
  color: string
}

const items = computed<PillItem[]>(() => {
  if (!props.timeline) return []
  const baseColor = props.riskColor || DEFAULT_COLOR
  return Object.entries(props.timeline)
    .filter(([_, label]) => !!label && label.length > 0)
    .map(([key, label]) => ({
      key,
      period: PERIOD_LABELS[key] || key,
      label,
      color: baseColor,
    }))
})

const visible = computed(() => items.value.length > 0)
</script>

<style scoped>
.tw {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0 1.4rem;
  font-family: 'Noto Serif SC', 'Source Serif 4', STSong, SimSun, serif;
}
.tw__row {
  position: relative;
  display: inline-flex;
  align-items: baseline;
  gap: 0.35rem;
  font-size: 13px;
  line-height: 1.7;
  color: var(--ink);
  padding-left: 0.85rem;
}
.tw__row::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0.55em;
  width: 0.4rem;
  height: 1px;
  background: var(--tw-color, var(--ink));
}
.tw__bracket {
  font-family: 'Noto Serif SC', serif;
  font-weight: 700;
  font-size: 14px;
  color: var(--tw-color, var(--ink));
  line-height: 1;
  transform: translateY(1px);
}
.tw__period {
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--tw-color, var(--ink));
}
.tw__sep {
  color: var(--ink-faint);
  font-weight: 400;
}
.tw__label {
  color: var(--ink-soft);
}

/* compact — 卡片内省略括号、缩字号 */
.tw--compact .tw__row {
  font-size: 11.5px;
  padding-left: 0.7rem;
  gap: 0.25rem;
}
.tw--compact .tw__bracket { display: none; }
.tw--compact .tw__period { font-weight: 600; }
</style>