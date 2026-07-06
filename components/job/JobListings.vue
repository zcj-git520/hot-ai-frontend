<template>
  <section class="job-listings">
    <header class="job-listings__head">
      <span class="kicker kicker--moss">真 实 在 招 岗 位 · LIVE JOB LISTINGS</span>
      <span class="job-listings__count" v-if="!loading && total > 0">
        共 {{ total }} 条 · 当前显示 {{ shown }}
      </span>
    </header>

    <div class="job-listings__filters">
      <label>
        <span>城 市</span>
        <select v-model="filterCity" @change="reload">
          <option value="">全部</option>
          <option v-for="c in cities" :key="c" :value="c">{{ c }}</option>
        </select>
      </label>
      <label class="job-listings__check">
        <input type="checkbox" v-model="filterHasAI" @change="reload" />
        <span>只 看 含 AI 关 键 词</span>
      </label>
    </div>

    <div v-if="loading && jobs.length === 0" class="job-listings__loading">
      <span class="seal-square seal-square--tilt-l">载</span>
      <p>正在调阅真实招聘数据…</p>
    </div>

    <div v-else-if="error" class="job-listings__error">
      <p>招 聘 数 据 加 载 失 败</p>
      <button @click="reload" class="job-listings__retry">点 此 重 试</button>
    </div>

    <div v-else-if="jobs.length === 0" class="job-listings__empty">
      <p>暂无该筛选条件下的岗位。</p>
      <button @click="clearFilters" class="job-listings__retry">清 除 筛 选</button>
    </div>

    <div v-else class="job-listings__grid">
      <JobCard v-for="job in jobs" :key="job.id" :job="job" />
    </div>

    <div v-if="hasMore" class="job-listings__more">
      <button @click="loadMore" :disabled="loading" class="job-listings__more-btn">
        {{ loading ? '加载中…' : '加 载 更 多' }}
        <span class="arrow">→</span>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import JobCard from '~/components/job/JobCard.vue'
import { fetchJobs, fetchJobsStats, type JobListItem, type FetchJobsParams } from '~/lib/api/recruit'

const props = defineProps<{
  professionId: number
  pageSize?: number
}>()

const pageSize = computed(() => props.pageSize || 8)
const jobs = ref<JobListItem[]>([])
const total = ref(0)
const loading = ref(false)
const error = ref(false)
const offset = ref(0)
const filterCity = ref('')
const filterHasAI = ref(false)
const cities = ref<string[]>([])

async function loadCities() {
  const stats = await fetchJobsStats(props.professionId)
  if (stats?.city_distribution) {
    cities.value = Object.entries(stats.city_distribution)
      .sort((a, b) => b[1] - a[1])
      .map(([city]) => city)
  }
}

const shown = computed(() => jobs.value.length)
const hasMore = computed(() => jobs.value.length < total.value)

function buildParams(): FetchJobsParams {
  const p: FetchJobsParams = { limit: pageSize.value, offset: offset.value }
  if (props.professionId) p.profession_id = props.professionId
  if (filterCity.value) p.city = filterCity.value
  if (filterHasAI.value) p.has_ai = true
  return p
}

async function reload() {
  offset.value = 0
  jobs.value = []
  await loadPage()
}

async function loadPage() {
  loading.value = true
  error.value = false
  try {
    const res = await fetchJobs(buildParams())
    jobs.value = jobs.value.concat(res.jobs)
    total.value = res.total
  } catch (e) {
    console.error('fetchJobs error:', e)
    error.value = true
  } finally {
    loading.value = false
  }
}

async function loadMore() {
  offset.value = jobs.value.length
  await loadPage()
}

function clearFilters() {
  filterCity.value = ''
  filterHasAI.value = false
  reload()
}

onMounted(() => {
  loadCities()
  reload()
})
</script>

<style scoped>
.job-listings {
  border-top: 2px solid #1F3147;
  border-bottom: 1px solid #e5e5e5;
  padding: 1.75rem 0 1.5rem;
}
.job-listings__head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 1rem;
}
.job-listings__count {
  font-family: ui-monospace, monospace;
  font-size: 11px;
  color: #1F3147;
  letter-spacing: 0.08em;
}
.job-listings__filters {
  display: flex;
  gap: 1.5rem;
  align-items: center;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
}
.job-listings__filters label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-family: ui-monospace, monospace;
  font-size: 11px;
  color: #6a6a6a;
  letter-spacing: 0.1em;
}
.job-listings__filters select {
  font-family: ui-serif, serif;
  font-size: 13px;
  padding: 0.3rem 0.5rem;
  border: 1px solid #1F3147;
  background: #faf9f4;
  color: #1F3147;
}
.job-listings__check { cursor: pointer; }

.job-listings__loading,
.job-listings__error,
.job-listings__empty {
  text-align: center;
  padding: 2.5rem 0;
}
.job-listings__loading p,
.job-listings__error p,
.job-listings__empty p {
  font-family: ui-serif, serif;
  color: #6a6a6a;
  font-size: 14px;
  line-height: 1.9;
  margin: 1rem 0;
}
.job-listings__retry {
  font-family: ui-monospace, monospace;
  font-size: 12px;
  padding: 0.5rem 1.5rem;
  background: transparent;
  border: 1px solid #1F3147;
  color: #1F3147;
  cursor: pointer;
  letter-spacing: 0.1em;
}
.job-listings__retry:hover { background: #1F3147; color: #faf9f4; }

.job-listings__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.job-listings__more { text-align: center; }
.job-listings__more-btn {
  font-family: ui-monospace, monospace;
  font-size: 12px;
  padding: 0.7rem 2rem;
  background: transparent;
  border: 1px solid #1F3147;
  color: #1F3147;
  cursor: pointer;
  letter-spacing: 0.1em;
}
.job-listings__more-btn:hover:not(:disabled) { background: #1F3147; color: #faf9f4; }
.job-listings__more-btn:disabled { opacity: 0.5; cursor: not-allowed; }
</style>