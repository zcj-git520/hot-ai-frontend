<template>
  <span v-if="pulse" class="trend-indicator" :class="`trend-indicator--${tone}`" :title="tooltip">
    <span class="trend-indicator__dot"></span>
    <span class="trend-indicator__label">{{ label }}</span>
    <span v-if="pulse.market_confidence_score != null" class="trend-indicator__score">{{ pulse.market_confidence_score }}</span>
  </span>
</template>

<script setup lang="ts">
import type { MarketPulse } from '~/app/lib/api/recruit'

const props = defineProps<{ pulse: MarketPulse | null }>()

const tone = computed(() => {
  if (!props.pulse || props.pulse.market_confidence_score == null) return 'muted'
  const s = props.pulse.market_confidence_score
  if (s >= 70) return 'up'
  if (s <= 30) return 'down'
  return 'flat'
})

const label = computed(() => {
  if (!props.pulse) return ''
  if (props.pulse.market_confidence_score == null) return ''
  const s = props.pulse.market_confidence_score
  if (s >= 70) return '市场向上'
  if (s <= 30) return '市场向下'
  return '市场平稳'
})

const tooltip = computed(() => {
  if (!props.pulse) return ''
  const parts: string[] = []
  if (props.pulse.market_confidence_score != null) {
    parts.push(`市场信心 ${props.pulse.market_confidence_score}/100`)
  }
  if (props.pulse.job_count != null) {
    parts.push(`今日岗位 ${props.pulse.job_count}`)
  }
  if (props.pulse.salary_median != null) {
    parts.push(`薪资中位数 ¥${Math.round(props.pulse.salary_median / 1000)}k`)
  }
  if (props.pulse.last_metrics_date) {
    parts.push(`更新于 ${props.pulse.last_metrics_date.slice(0, 10)}`)
  }
  return parts.join(' · ')
})
</script>

<style scoped>
.trend-indicator {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.15rem 0.55rem;
  font-family: var(--font-mono, ui-monospace, monospace);
  font-size: 10.5px;
  letter-spacing: 0.06em;
  border: 1px solid currentColor;
  border-radius: 2px;
  line-height: 1;
  text-transform: uppercase;
}
.trend-indicator__dot {
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 50%;
  background: currentColor;
}
.trend-indicator__score {
  font-weight: 700;
  margin-left: 0.2rem;
}
.trend-indicator--up   { color: #B5202A; }
.trend-indicator--down { color: #3F5D3A; }
.trend-indicator--flat { color: #1F3147; }
.trend-indicator--muted { color: #8a8a8a; opacity: 0.7; }
</style>