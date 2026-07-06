<template>
  <section class="ms">
    <header class="ms__head">
      <span class="kicker kicker--ink">MARKET · 市场数据</span>
      <span class="ms__file">№ 03</span>
    </header>
    <hr class="rule" />

    <div v-if="loading" class="ms__state">
      <span class="seal-square seal-square--tilt-l">载</span>
      <p class="font-serif italic mt-4">市场数据加载中…</p>
    </div>

    <div v-else-if="error" class="ms__state ms__state--error">
      <span class="seal-square seal-square--tilt-l">故</span>
      <p class="font-serif italic mt-4">招聘数据加载失败。</p>
      <button type="button" class="btn btn--ink btn--sm" @click="$emit('retry')">点 此 重 试</button>
    </div>

    <div v-else class="ms__body">
      <MarketPulse :pulse="enrichedPulse" :synthesized="synthesized" />
      <hr class="rule-soft" />
      <MarketInsights :stats="stats" />
      <hr class="rule-soft" />
      <JobListings :profession-id="professionId" />
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import axios from 'axios'
import MarketPulse from '~/components/MarketPulse.vue'
import MarketInsights from '~/components/job/MarketInsights.vue'
import JobListings from '~/components/job/JobListings.vue'
import {
  fetchJobsStats,
  type MarketPulse as MarketPulseT,
  type JobStatsResponse,
} from '~/lib/api/recruit'

const props = defineProps<{
  professionId: number
  loading: boolean
  error: string | null
}>()
defineEmits<{ (e: 'retry'): void }>()

const pulse = ref<MarketPulseT | null>(null)
const stats = ref<JobStatsResponse | null>(null)
const localLoading = ref(false)
const localError = ref<string | null>(null)

const loading = computed(() => props.loading || localLoading.value)
const error = computed(() => props.error || localError.value)

const SALARY_MIDPOINT: Record<string, number> = {
  '<$40k': 30000,
  '$40-60k': 50000,
  '$60-80k': 70000,
  '$80-100k': 90000,
  '$100-150k': 125000,
  '$150k+': 180000,
}

const synthesized = computed(() => {
  if (!pulse.value) return false
  if (pulse.value.data_freshness !== 'missing') return false
  if (!stats.value || stats.value.sample_size === 0) return false
  return true
})

const enrichedPulse = computed<MarketPulseT | null>(() => {
  const p = pulse.value
  if (!p) return null
  if (!synthesized.value) return p
  const s = stats.value!

  let salaryMedian: number | null = null
  if (s.salary_distribution?.length) {
    const top = s.salary_distribution.slice().sort((a, b) => b.count - a.count)[0]
    salaryMedian = SALARY_MIDPOINT[top.bucket] ?? null
  }

  let aiPenetration: number | null = null
  if (s.sample_size > 0 && s.ai_keywords_top?.length) {
    const aiJobs = s.ai_keywords_top.reduce((acc, k) => acc + k.count, 0)
    aiPenetration = aiJobs / s.sample_size
  }

  return {
    ...p,
    data_freshness: 'fresh',
    market_confidence_score: 50,
    job_count: s.sample_size,
    salary_median: salaryMedian,
    ai_penetration_rate: aiPenetration,
    geo_distribution: s.city_distribution || null,
    last_metrics_date: new Date().toISOString(),
    metric_window: p.metric_window || '30d',
  }
})

async function load() {
  localLoading.value = true
  localError.value = null
  try {
    // 直接调 API — 不要走 fetchMarketPulse（它会在 missing 时返回 null，丢失合成所需源数据）
    const [pulseRes, s] = await Promise.all([
      axios.get(`/api/recruit/pulse/${props.professionId}`).catch(() => null),
      fetchJobsStats(props.professionId),
    ])
    pulse.value = (pulseRes?.data as MarketPulseT) || null
    stats.value = s
  } catch (e: any) {
    localError.value = e?.message || '加载失败'
  } finally {
    localLoading.value = false
  }
}

watch(() => props.professionId, load, { immediate: true })
onMounted(load)
</script>

<style scoped>
.ms {
  padding-block: clamp(2rem, 4vw, 3rem);
  font-family: 'Noto Serif SC', 'Source Serif 4', STSong, SimSun, serif;
  color: var(--ink);
}
.ms__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 1rem;
}
.ms__file {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--ink-mute);
  text-transform: uppercase;
}

.ms__body {
  margin-top: 1.5rem;
  display: flex;
  flex-direction: column;
}

.ms__state {
  text-align: center;
  padding-block: 3rem;
  color: var(--ink-mute);
}
.ms__state--error button { margin-top: 1.25rem; }
</style>