<template>
  <section class="market-pulse">
    <header class="market-pulse__header">
      <span class="kicker kicker--moss">MARKET PULSE · 市场脉搏</span>
      <span v-if="pulse?.last_metrics_date" class="market-pulse__date">
        数据截止 {{ pulse.last_metrics_date.slice(0, 10) }}
      </span>
      <span v-else class="market-pulse__date market-pulse__date--muted">数据采集中…</span>
    </header>

    <div v-if="!pulse || pulse.market_confidence_score == null" class="market-pulse__empty">
      <span class="seal-square seal-square--tilt-l">集</span>
      <p class="market-pulse__empty-msg">
        招聘平台数据正在采集中，<br />
        通常需要 1–3 天生成首次指标。
      </p>
    </div>

    <div v-else class="market-pulse__body">
      <div class="market-pulse__row">
        <div class="market-pulse__metric">
          <div class="market-pulse__metric-label">市 场 信 心 指 数</div>
          <div class="market-pulse__metric-value" :style="{ color: scoreColor }">
            {{ pulse.market_confidence_score }}<span class="market-pulse__metric-unit">/100</span>
          </div>
          <div class="market-pulse__metric-bar">
            <div class="market-pulse__metric-bar-fill" :style="{ width: pulse.market_confidence_score + '%', background: scoreColor }"></div>
          </div>
        </div>

        <div class="market-pulse__metric">
          <div class="market-pulse__metric-label">今 日 在 招 岗 位</div>
          <div class="market-pulse__metric-value">{{ pulse.job_count ?? '—' }}</div>
        </div>

        <div class="market-pulse__metric">
          <div class="market-pulse__metric-label">薪 资 中 位 数</div>
          <div class="market-pulse__metric-value">
            <template v-if="pulse.salary_median != null">¥{{ Math.round(pulse.salary_median / 1000) }}<span class="market-pulse__metric-unit">k</span></template>
            <template v-else>—</template>
          </div>
        </div>

        <div class="market-pulse__metric">
          <div class="market-pulse__metric-label">AI 关 键 词 密 度</div>
          <div class="market-pulse__metric-value">{{ formatAI(pulse.ai_penetration_rate) }}</div>
        </div>
      </div>

      <div v-if="topCities.length > 0" class="market-pulse__cities">
        <div class="kicker kicker--ink market-pulse__cities-title">城 市 分 布 · TOP CITIES</div>
        <ul class="market-pulse__cities-list">
          <li v-for="c in topCities" :key="c.city" class="market-pulse__city">
            <span class="market-pulse__city-name">{{ c.city }}</span>
            <span class="market-pulse__city-bar">
              <span class="market-pulse__city-bar-fill" :style="{ width: (c.share * 100) + '%' }"></span>
            </span>
            <span class="market-pulse__city-pct">{{ Math.round(c.share * 100) }}%</span>
          </li>
        </ul>
      </div>

      <p class="market-pulse__note">
        本数据基于 {{ pulse.metric_window || '30d' }} 的招聘岗位聚合。
        综合考虑需求变化、薪资波动、AI 关键词密度与地理集中度。
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { MarketPulse } from '~/app/lib/api/recruit'

const props = defineProps<{ pulse: MarketPulse | null }>()

const scoreColor = computed(() => {
  const s = props.pulse?.market_confidence_score
  if (s == null) return '#1F3147'
  if (s >= 70) return '#B5202A'
  if (s <= 30) return '#3F5D3A'
  return '#1F3147'
})

const topCities = computed(() => {
  if (!props.pulse?.geo_distribution) return []
  return Object.entries(props.pulse.geo_distribution)
    .map(([city, share]) => ({ city, share: Number(share) }))
    .sort((a, b) => b.share - a.share)
    .slice(0, 5)
})

function formatAI(rate: number | null) {
  if (rate == null) return '—'
  return rate.toFixed(2)
}
</script>

<style scoped>
.market-pulse {
  border-top: 2px solid #1F3147;
  border-bottom: 1px solid #e5e5e5;
  padding: 1.75rem 0 1.5rem;
}
.market-pulse__header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 1.5rem;
}
.market-pulse__date {
  font-family: ui-monospace, monospace;
  font-size: 11px;
  color: #1F3147;
  letter-spacing: 0.08em;
}
.market-pulse__date--muted { color: #8a8a8a; font-style: italic; }

.market-pulse__empty {
  text-align: center;
  padding: 2.5rem 0;
}
.market-pulse__empty-msg {
  font-family: ui-serif, serif;
  color: #6a6a6a;
  font-size: 14px;
  line-height: 1.9;
  margin-top: 1rem;
}

.market-pulse__row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 2rem;
  margin-bottom: 2rem;
}
.market-pulse__metric-label {
  font-family: ui-monospace, monospace;
  font-size: 11px;
  letter-spacing: 0.1em;
  color: #6a6a6a;
  text-transform: uppercase;
  margin-bottom: 0.5rem;
}
.market-pulse__metric-value {
  font-family: ui-serif, serif;
  font-size: 28px;
  font-weight: 700;
  color: #1F3147;
  line-height: 1.1;
}
.market-pulse__metric-unit {
  font-size: 14px;
  color: #8a8a8a;
  font-weight: 400;
  margin-left: 0.2rem;
}
.market-pulse__metric-bar {
  margin-top: 0.5rem;
  height: 3px;
  background: #f0eee6;
  position: relative;
}
.market-pulse__metric-bar-fill {
  position: absolute;
  inset: 0 auto 0 0;
  transition: width 0.4s ease;
}

.market-pulse__cities { margin-bottom: 1.5rem; }
.market-pulse__cities-title { margin-bottom: 0.75rem; }
.market-pulse__cities-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}
.market-pulse__city {
  display: grid;
  grid-template-columns: 4rem 1fr 3rem;
  align-items: center;
  gap: 0.75rem;
  font-size: 13px;
}
.market-pulse__city-name { font-family: ui-serif, serif; }
.market-pulse__city-bar {
  height: 6px;
  background: #f0eee6;
  position: relative;
}
.market-pulse__city-bar-fill {
  position: absolute;
  inset: 0 auto 0 0;
  background: #1F3147;
}
.market-pulse__city-pct {
  font-family: ui-monospace, monospace;
  font-size: 11px;
  text-align: right;
  color: #6a6a6a;
}

.market-pulse__note {
  font-family: ui-serif, serif;
  font-size: 12.5px;
  color: #8a8a8a;
  font-style: italic;
  line-height: 1.7;
  margin: 0;
}
</style>