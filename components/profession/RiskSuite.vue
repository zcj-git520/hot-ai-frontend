<template>
  <section class="rs">
    <header class="rs__head">
      <span class="kicker kicker--ink">RISK FILE · 风险档案</span>
      <span class="rs__file">№ 01</span>
    </header>
    <hr class="rule" />

    <!-- 三联指标 -->
    <div class="rs__stats">
      <div class="rs__stat">
        <span class="byline">AI 冲击分</span>
        <div class="rs__stat-readout" :style="{ color: riskColor }">
          {{ profession.risk_score ?? '—' }}
        </div>
        <div class="risk-bar__caption">SCORE / 100</div>
      </div>
      <div class="rs__stat">
        <span class="byline">风险等级</span>
        <div class="rs__stat-readout" :style="{ color: riskColor }">
          {{ riskLabel }}
        </div>
        <div class="risk-bar__caption">RISK LEVEL</div>
      </div>
      <div class="rs__stat">
        <span class="byline">自动化率</span>
        <div class="rs__stat-readout">
          {{ profession.automation_rate ?? '—' }}<span v-if="profession.automation_rate != null" class="rs__stat-unit">%</span>
        </div>
        <div class="risk-bar__caption">AUTOMATION</div>
      </div>
    </div>

    <hr class="rule-soft" />

    <!-- 任务 / 技能 -->
    <div v-if="impact" class="rs__lists">
      <div v-if="impact.affected_tasks && impact.affected_tasks.length" class="rs__row">
        <h3 class="rs__row-title">
          <span class="seal-square seal-square--tilt-l rs__row-seal rs__row-seal--bad">危</span>
          受 影 响 任 务
        </h3>
        <ul class="rs__tags">
          <li v-for="t in impact.affected_tasks" :key="t" class="rs__tag rs__tag--bad">
            {{ t }}
          </li>
        </ul>
      </div>

      <div v-if="impact.safe_tasks && impact.safe_tasks.length" class="rs__row">
        <h3 class="rs__row-title">
          <span class="seal-square seal-square--tilt-r rs__row-seal rs__row-seal--good">安</span>
          安 全 任 务
        </h3>
        <ul class="rs__tags">
          <li v-for="t in impact.safe_tasks" :key="t" class="rs__tag rs__tag--good">
            {{ t }}
          </li>
        </ul>
      </div>

      <div v-if="impact.safe_skills && impact.safe_skills.length" class="rs__row">
        <h3 class="rs__row-title">
          <span class="seal-square seal-square--tilt-r rs__row-seal rs__row-seal--good">保</span>
          保 留 技 能
        </h3>
        <ul class="rs__tags">
          <li v-for="t in impact.safe_skills" :key="t" class="rs__tag rs__tag--good">
            {{ t }}
          </li>
        </ul>
      </div>
    </div>

    <!-- 时间线 -->
    <div v-if="timelineVisible" class="rs__timeline">
      <h3 class="rs__row-title">
        <span class="seal-square seal-square--tilt-l rs__row-seal rs__row-seal--ink">时</span>
        影 响 时 间 线
      </h3>
      <div class="rs__timeline-body">
        <TimeWindowPills :timeline="timelineRaw" :risk-color="riskColor" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import TimeWindowPills from './TimeWindowPills.vue'

const props = defineProps<{
  // 字段全部可选 —— 接口返回的职业数据是稀疏的（缺字段是常态，不是异常）
  profession: {
    name?: string
    risk_level?: string
    risk_score?: number
    automation_rate?: number
    impact_analysis?: {
      affected_tasks?: string[]
      safe_tasks?: string[]
      safe_skills?: string[]
      impact_timeline?: Record<string, string>
      impact_summary?: string
    } | null
  }
}>()

const RISK_META: Record<string, { label: string; color: string }> = {
  extreme: { label: '极高', color: '#B5202A' },
  high:    { label: '高',   color: '#A87326' },
  medium:  { label: '中',   color: '#1A1714' },
  low:     { label: '低',   color: '#3F5D3A' },
}

const riskMeta = computed(() => RISK_META[props.profession.risk_level ?? ''] || RISK_META.medium)
const riskLabel = computed(() => riskMeta.value.label)
const riskColor = computed(() => riskMeta.value.color)

const impact = computed(() => props.profession.impact_analysis || null)
const timelineRaw = computed(() => impact.value?.impact_timeline || {})
const timelineVisible = computed(() => Object.values(timelineRaw.value).some(v => !!v))
</script>

<style scoped>
.rs {
  padding-block: clamp(2rem, 4vw, 3rem);
  font-family: 'Noto Serif SC', 'Source Serif 4', STSong, SimSun, serif;
  color: var(--ink);
}

.rs__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 1rem;
}
.rs__file {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--ink-mute);
  text-transform: uppercase;
}

/* 三联指标 */
.rs__stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0;
  margin-block: 1.75rem;
  border-top: 1px solid var(--rule-faint);
  border-bottom: 1px solid var(--rule-faint);
}
.rs__stat {
  padding: 1.5rem 1rem;
  text-align: center;
  border-right: 1px solid var(--rule-faint);
}
.rs__stat:last-child { border-right: 0; }
.rs__stat-readout {
  font-family: 'Noto Serif SC', serif;
  font-weight: 900;
  font-size: clamp(2.4rem, 3vw, 3.2rem);
  line-height: 1.05;
  letter-spacing: 0.02em;
  margin-block: 0.5rem 0.75rem;
}
.rs__stat-unit {
  font-size: 0.55em;
  font-weight: 700;
  margin-left: 0.05em;
  color: var(--ink-mute);
}

@media (max-width: 640px) {
  .rs__stats { grid-template-columns: 1fr; }
  .rs__stat { border-right: 0; border-bottom: 1px solid var(--rule-faint); }
  .rs__stat:last-child { border-bottom: 0; }
}

/* lists */
.rs__lists {
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
  margin-block: 1.5rem;
}
.rs__row {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.rs__row-title {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin: 0;
  font-family: 'Noto Serif SC', serif;
  font-weight: 700;
  font-size: 15px;
  letter-spacing: 0.12em;
  color: var(--ink);
}
.rs__row-seal {
  font-size: 11px;
  padding: 0.3rem 0.55rem;
}
.rs__row-seal--bad  { background: var(--vermillion); }
.rs__row-seal--good { background: #3F5D3A; }
.rs__row-seal--ink  { background: var(--ink); }

.rs__tags {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.rs__tag {
  font-family: 'Noto Serif SC', serif;
  font-size: 13px;
  letter-spacing: 0.04em;
  padding: 0.4rem 0.85rem;
  border: 1px solid;
  background: transparent;
  position: relative;
  line-height: 1;
}
.rs__tag::before {
  content: '·';
  position: absolute;
  left: 0.35rem;
  top: 50%;
  transform: translateY(-50%);
  font-weight: 700;
}
.rs__tag--bad  {
  color: var(--vermillion);
  border-color: var(--vermillion);
  padding-left: 1.05rem;
}
.rs__tag--good {
  color: #3F5D3A;
  border-color: #3F5D3A;
  padding-left: 1.05rem;
}

/* timeline */
.rs__timeline {
  margin-top: 1.75rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--rule-soft);
}
.rs__timeline-body {
  margin-top: 0.85rem;
}
</style>