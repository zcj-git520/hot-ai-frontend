<template>
  <div class="prt-recruit">
    <header class="prt-recruit__head">
      <span class="kicker kicker--moss">招 聘 市 场</span>
      <span class="prt-recruit__count">
        <template v-if="loading && !loaded">
          <span class="seal-square seal-square--tilt-l">载</span>
        </template>
        <template v-else-if="total > 0">
          {{ total }} 个相邻岗位
        </template>
        <template v-else>
          暂无该职业的实时岗位
        </template>
      </span>
    </header>

    <div class="prt-recruit__body">
      <!-- 双栏：桌面 sticky 左 Insights / 右 jobs -->
      <aside class="prt-recruit__insights">
        <div class="kicker kicker--indigo">市 场 洞 察</div>
        <div v-if="insightsError && !stats" class="prt-recruit__insights-error">
          <p class="font-serif italic">洞察加载失败：{{ insightsError }}</p>
          <button class="btn btn--ghost btn--sm" @click="retry">重 试</button>
        </div>
        <MarketInsights v-else-if="loaded" :stats="stats" />
        <div v-else class="prt-recruit__insights-skeleton">
          <p class="font-serif italic">数据采集中…</p>
        </div>
      </aside>

      <div class="prt-recruit__jobs">
        <div v-if="loading && jobs.length === 0" class="prt-recruit__jobs-loading">
          <p class="font-serif italic">正在调阅真实招聘数据…</p>
        </div>
        <div v-else-if="error && jobs.length === 0" class="prt-recruit__jobs-error">
          <p class="font-serif">招 聘 数 据 加 载 失 败</p>
          <button class="btn btn--ink mt-5" @click="retry">点 此 重 试</button>
        </div>
        <div v-else-if="jobs.length === 0" class="prt-recruit__jobs-empty">
          <p class="font-serif">暂无该职业的实时岗位</p>
          <NuxtLink :to="allHref" class="btn btn--ink mt-5">查看全部门诊市场 →</NuxtLink>
        </div>
        <div v-else>
          <div class="prt-recruit__jobs-list">
            <JobCard v-for="job in jobs" :key="job.id" :job="job" />
          </div>
          <div class="prt-recruit__more">
            <NuxtLink :to="allHref" class="underline-draw">查看全部 {{ total }} 条 →</NuxtLink>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onActivated, onMounted } from 'vue'
import JobCard from '~/components/job/JobCard.vue'
import MarketInsights from '~/components/job/MarketInsights.vue'
import { fetchJobs, fetchJobsStats } from '~/lib/api/recruit'

const props = defineProps<{ professionId: number | string; allHref: string }>()

const jobs = ref<any[]>([])
const total = ref(0)
const stats = ref<any>(null)
const insightsError = ref<string | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)
let loaded = false
let loadSeq = 0

async function load() {
  const seq = ++loadSeq
  loading.value = true
  error.value = null
  try {
    const [jobsRes, st] = await Promise.all([
      fetchJobs({ profession_id: Number(props.professionId), limit: 5 }),
      fetchJobsStats(Number(props.professionId)).catch((e: unknown) => {
        insightsError.value = e instanceof Error ? e.message : '加载失败'
        return null
      }),
    ])
    if (seq !== loadSeq) return  // 防止旧的 fetch 覆盖新的状态
    jobs.value = jobsRes?.jobs || []
    total.value = jobsRes?.total ?? jobs.value.length
    stats.value = st
    insightsError.value = st ? null : insightsError.value
  } catch (e: any) {
    if (seq !== loadSeq) return
    error.value = e?.message || '加载失败'
  } finally {
    if (seq === loadSeq) {
      loading.value = false
      loaded = true
    }
  }
}

function resetState() {
  jobs.value = []
  total.value = 0
  stats.value = null
  insightsError.value = null
  error.value = null
  loaded = false
}

function retry() { resetState(); load() }

onMounted(() => { if (!loaded) load() })
onActivated(() => { /* 缓存命中 */ })

watch(() => props.professionId, (newId, oldId) => {
  if (newId !== oldId) {
    resetState()
    load()
  }
})

defineExpose({ reload: load })
</script>

<style scoped>
.prt-recruit { padding: 18px; }
.prt-recruit__head {
  display: flex; align-items: baseline; gap: 14px; padding: 0 0 14px; border-bottom: 1px solid var(--rule-soft, #C9C0B0);
}
.prt-recruit__count { font-family: 'IBM Plex Mono', monospace; font-size: 12px; color: var(--ink-mute, #7A6B5A); }

.prt-recruit__body {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 18px;
  margin-top: 14px;
}
.prt-recruit__insights {
  position: sticky;
  top: 16px;
  align-self: start;
  border: 1px solid var(--rule-soft, #C9C0B0);
  padding: 14px;
}
.prt-recruit__insights-skeleton { font-size: 13px; color: var(--ink-mute, #7A6B5A); margin-top: 8px; }
.prt-recruit__insights-error { font-size: 13px; color: var(--ink-mute, #7A6B5A); margin-top: 8px; }

.prt-recruit__jobs-list { display: grid; gap: 8px; }
.prt-recruit__more {
  text-align: right; padding-top: 10px;
  border-top: 1px dashed var(--rule-soft, #C9C0B0); margin-top: 10px;
}

.prt-recruit__jobs-loading, .prt-recruit__jobs-error, .prt-recruit__jobs-empty {
  text-align: center; padding: 24px;
  color: var(--ink-mute, #7A6B5A);
}

.kicker { font-family: 'IBM Plex Mono', monospace; font-size: 11px; letter-spacing: 0.18em; color: var(--ink-mute, #7A6B5A); }

@media (max-width: 960px) {
  .prt-recruit__body { grid-template-columns: 1fr; }
  .prt-recruit__insights { position: static; }
}
</style>