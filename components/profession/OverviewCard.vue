<template>
  <NuxtLink
    :to="`/professions/${item.id}`"
    class="oc"
    :class="[`oc--${variant}`, `oc--${item.risk_level}`]"
    :style="{ '--oc-color': riskColor }"
  >
    <!-- 卷宗文件头 -->
    <div class="oc__mast">
      <span class="oc__num">№ 卷二·{{ String(item.id).padStart(3, '0') }}</span>
      <span class="seal-square seal-square--tilt-l oc__seal">
        {{ riskLabel }}
      </span>
      <span v-if="item.is_locked" class="oc__lock">🔒 解锁</span>
      <span class="oc__score" :title="`AI 冲击分 ${item.risk_score}`">
        <span class="oc__score-bar" aria-hidden="true">
          <span
            v-for="i in 10"
            :key="i"
            class="oc__score-cell"
            :class="{ 'is-on': i <= scoreCells }"
          />
        </span>
        <span class="oc__score-num">{{ item.risk_score }}</span>
      </span>
    </div>

    <!-- 职业名（卷宗标题） -->
    <h3 class="oc__name headline headline--md">
      {{ item.name }}
    </h3>

    <!-- 影响结论（卷宗摘要） -->
    <p v-if="variant === 'featured'" class="oc__quote">
      <span class="oc__qmark">「</span>
      {{ item.impact_summary || 'AI 对该职业的影响待评估。' }}
      <span class="oc__qmark">」</span>
    </p>
    <p v-else class="oc__deck">
      {{ item.impact_summary || 'AI 对该职业的影响待评估。' }}
    </p>

    <!-- 影响时间线 -->
    <div v-if="variant === 'featured'" class="oc__timeline">
      <span class="oc__timeline-label">影 响 时 间 线</span>
      <TimeWindowPills
        :timeline="item.impact_timeline"
        :risk-color="riskColor"
      />
    </div>
    <div v-else class="oc__timeline oc__timeline--compact">
      <TimeWindowPills
        :timeline="item.impact_timeline"
        :risk-color="riskColor"
        compact
      />
    </div>

    <!-- 卷宗落款 -->
    <div class="oc__foot">
      <span class="oc__cat">职业档案</span>
      <span class="oc__arrow">展 开 →</span>
    </div>
  </NuxtLink>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { ProfessionFeaturedView } from '~/types/api'
import TimeWindowPills from './TimeWindowPills.vue'

const props = withDefaults(defineProps<{
  item: ProfessionFeaturedView
  variant?: 'featured' | 'compact'
  index?: number
}>(), {
  variant: 'featured',
  index: 0,
})

const RISK_META: Record<string, { label: string; color: string }> = {
  extreme: { label: '极高', color: '#B5202A' },
  high:    { label: '高',   color: '#A87326' },
  medium:  { label: '中',   color: '#1A1714' },
  low:     { label: '低',   color: '#3F5D3A' },
}

const riskMeta = computed(() => RISK_META[props.item.risk_level] || RISK_META.medium)
const riskLabel = computed(() => riskMeta.value.label)
const riskColor = computed(() => riskMeta.value.color)
const scoreCells = computed(() => Math.min(10, Math.max(0, Math.round((props.item.risk_score ?? 0) / 10))))
</script>

<style scoped>
.oc {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  position: relative;
  padding: 1.6rem 1.5rem 1.2rem;
  background: var(--paper-soft);
  color: var(--ink);
  text-decoration: none;
  border-top: 2px solid var(--ink);
  border-bottom: 1px solid var(--rule-soft);
  transition:
    background-color var(--t-med) var(--ease),
    transform var(--t-med) var(--ease);
  font-family: 'Noto Serif SC', 'Source Serif 4', STSong, SimSun, serif;
  isolation: isolate;
  overflow: hidden;
}
.oc::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(181, 32, 42, 0.04) 0%, transparent 35%);
  pointer-events: none;
  z-index: 0;
}
.oc > * { position: relative; z-index: 1; }
.oc:hover {
  background: var(--paper);
  transform: translateY(-2px);
}
.oc:hover .oc__arrow { color: var(--oc-color); letter-spacing: 0.2em; }

/* 文件头 */
.oc__mast {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.55rem 0.85rem;
  font-family: 'IBM Plex Mono', monospace;
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ink-mute);
}
.oc__num {
  font-family: 'Noto Serif SC', serif;
  font-weight: 700;
  font-size: 14px;
  letter-spacing: 0.06em;
  color: var(--ink);
  text-transform: none;
}
.oc__seal {
  font-size: 12px;
  padding: 0.35rem 0.6rem;
}
.oc--extreme .oc__seal { background: var(--vermillion); }
.oc--high    .oc__seal { background: #A87326; }
.oc--medium  .oc__seal { background: var(--ink); }
.oc--low     .oc__seal { background: #3F5D3A; }
.oc__lock {
  font-family: 'Noto Serif SC', serif;
  font-weight: 500;
  font-size: 11px;
  letter-spacing: 0.04em;
  color: var(--vermillion);
  border: 1px solid var(--vermillion);
  padding: 0.15rem 0.5rem;
  text-transform: none;
}
.oc__score {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}
.oc__score-bar {
  display: inline-flex;
  gap: 2px;
}
.oc__score-cell {
  width: 4px;
  height: 14px;
  background: var(--rule-faint);
  transition: background-color var(--t-fast) var(--ease);
}
.oc__score-cell.is-on { background: var(--oc-color); }
.oc__score-num {
  font-family: 'Noto Serif SC', serif;
  font-weight: 700;
  font-size: 14px;
  color: var(--oc-color);
  letter-spacing: 0;
}

/* 名称 */
.oc__name {
  margin: 0;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--ink);
  line-height: 1.18;
}

/* 引文 (featured) */
.oc__quote {
  font-family: 'Noto Serif SC', serif;
  font-size: 14.5px;
  line-height: 1.85;
  color: var(--ink-soft);
  margin: 0;
  letter-spacing: 0.04em;
}
.oc__qmark {
  font-weight: 700;
  color: var(--oc-color);
  margin: 0 0.05em;
}

/* 简短摘要 (compact) */
.oc__deck {
  font-family: 'Noto Serif SC', serif;
  font-size: 13.5px;
  line-height: 1.75;
  color: var(--ink-soft);
  margin: 0;
  letter-spacing: 0.02em;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* 时间线 */
.oc__timeline {
  margin-top: 0.25rem;
  padding-top: 0.85rem;
  border-top: 1px dashed var(--rule-soft);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.oc__timeline-label {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 10.5px;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--ink-mute);
}
.oc__timeline--compact { border-top: none; padding-top: 0; margin-top: auto; }

/* 落款 */
.oc__foot {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  font-family: 'IBM Plex Mono', monospace;
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ink-mute);
  padding-top: 0.4rem;
  border-top: 1px solid var(--rule-faint);
}
.oc__arrow {
  font-family: 'Noto Serif SC', serif;
  font-weight: 600;
  font-size: 12.5px;
  letter-spacing: 0.04em;
  color: var(--ink);
  text-transform: none;
  transition: letter-spacing var(--t-fast) var(--ease), color var(--t-fast) var(--ease);
}

/* featured variant 高度更阔 */
.oc--featured {
  padding: 1.85rem 1.75rem 1.35rem;
  gap: 1rem;
}
.oc--featured .oc__name {
  font-size: clamp(1.7rem, 1.6vw + 0.6rem, 2.15rem);
}
/* compact variant 收得更紧 */
.oc--compact {
  gap: 0.65rem;
  padding: 1.25rem 1.25rem 0.95rem;
}
.oc--compact .oc__name {
  font-size: 1.2rem;
  line-height: 1.25;
}
</style>