<template>
  <div class="broadsheet">
    <nav class="pt-8 pb-3 text-[11px] font-mono tracking-[0.18em] uppercase text-ink-mute flex items-center gap-2 flex-wrap">
      <NuxtLink to="/" class="underline-draw">头版</NuxtLink>
      <span class="text-vermillion">·</span>
      <span>招 聘 市 场 · LIVE JOB BOARD</span>
    </nav>

    <hr class="rule-soft" />

    <header class="py-10">
      <span class="kicker kicker--moss">招 聘 数 据 集 散 地</span>
      <h1 class="headline headline--xl mt-5 text-balance">
        看 看 现 在 谁 在 招 人
      </h1>
      <p class="deck mt-5 max-w-[40rem] text-pretty">
        以下数据来自 Boss 直聘、智联招聘、猎聘三个公开招聘平台的实时聚合，
        每条岗位都附带原始链接，可直接前往投递。
      </p>
    </header>

    <hr class="rule" />

    <section class="py-8">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        <div class="lg:col-span-3">
          <label class="label">职 业</label>
          <select v-model="filterProfession" @change="reload" class="field">
            <option value="">全 部</option>
            <option v-for="p in professionOptions" :key="p.id" :value="p.id">{{ p.name }}</option>
          </select>
        </div>
        <div class="lg:col-span-3">
          <label class="label">城 市</label>
          <select v-model="filterCity" @change="reload" class="field">
            <option value="">全 部</option>
            <option v-for="c in cities" :key="c" :value="c">{{ c }}</option>
          </select>
        </div>
        <div class="lg:col-span-3">
          <label class="label">最 低 薪 资</label>
          <select v-model.number="filterMinSalary" @change="reload" class="field">
            <option :value="0">不 限</option>
            <option :value="10000">10k+</option>
            <option :value="20000">20k+</option>
            <option :value="30000">30k+</option>
            <option :value="50000">50k+</option>
          </select>
        </div>
        <div class="lg:col-span-3 flex items-center gap-3">
          <label class="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" v-model="filterHasAI" @change="reload" />
            <span class="text-[12.5px] font-mono tracking-[0.06em]">只 看 含 AI</span>
          </label>
        </div>
      </div>
      <div class="mt-5 text-[11.5px] font-mono tracking-[0.12em] uppercase text-ink-mute">
        当 前 条 件 下 共 {{ total }} 条 岗 位 · 显 示 {{ shown }}
      </div>
    </section>

    <hr class="rule-soft" />

    <section class="py-10">
      <div v-if="loading && jobs.length === 0" class="text-center py-20">
        <span class="seal-square seal-square--tilt-l">载</span>
        <p class="mt-5 font-serif italic text-ink-mute">正在调阅真实招聘数据…</p>
      </div>

      <div v-else-if="error" class="text-center py-20">
        <p class="font-serif text-ink-mute text-base">招 聘 数 据 加 载 失 败</p>
        <button @click="reload" class="btn btn--ink mt-5">点 此 重 试</button>
      </div>

      <div v-else-if="jobs.length === 0" class="text-center py-20">
        <p class="font-serif text-ink-mute text-base">暂无该筛选条件下的岗位。</p>
        <button @click="clearFilters" class="btn btn--ink mt-5">清 除 筛 选</button>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <JobCard v-for="job in jobs" :key="job.id" :job="job" />
      </div>

      <div v-if="hasMore" class="text-center mt-10">
        <button @click="loadMore" :disabled="loading" class="btn btn--ink">
          {{ loading ? '加载中…' : '加 载 更 多' }}
          <span class="arrow">→</span>
        </button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import JobCard from '~/app/components/job/JobCard.vue'
import { fetchJobs, type JobListItem, type FetchJobsParams } from '~/app/lib/api/recruit'
import { professionApi } from '~/app/lib/api'

definePageMeta({ layout: 'default' })

const jobs = ref<JobListItem[]>([])
const total = ref(0)
const loading = ref(false)
const error = ref(false)
const offset = ref(0)
const pageSize = 20

const filterProfession = ref<number | ''>('')
const filterCity = ref('')
const filterMinSalary = ref(0)
const filterHasAI = ref(false)

const cities = ['上海', '北京', '深圳', '杭州', '广州', '成都']
const professionOptions = ref<{ id: number; name: string }[]>([])

const shown = computed(() => jobs.value.length)
const hasMore = computed(() => jobs.value.length < total.value)

function buildParams(): FetchJobsParams {
  const p: FetchJobsParams = { limit: pageSize, offset: offset.value }
  if (filterProfession.value) p.profession_id = Number(filterProfession.value)
  if (filterCity.value) p.city = filterCity.value
  if (filterMinSalary.value) p.min_salary = filterMinSalary.value
  if (filterHasAI.value) p.has_ai = true
  return p
}

async function reload() {
  offset.value = 0
  jobs.value = []
  syncURL()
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
  filterProfession.value = ''
  filterCity.value = ''
  filterMinSalary.value = 0
  filterHasAI.value = false
  reload()
}

function syncURL() {
  if (typeof window === 'undefined') return
  const q: Record<string, string> = {}
  if (filterProfession.value) q.profession_id = String(filterProfession.value)
  if (filterCity.value) q.city = filterCity.value
  if (filterMinSalary.value) q.min_salary = String(filterMinSalary.value)
  if (filterHasAI.value) q.has_ai = 'true'
  const search = new URLSearchParams(q).toString()
  const url = search ? `${window.location.pathname}?${search}` : window.location.pathname
  window.history.replaceState(null, '', url)
}

function loadFromURL() {
  if (typeof window === 'undefined') return
  const q = new URLSearchParams(window.location.search)
  if (q.get('profession_id')) filterProfession.value = Number(q.get('profession_id'))
  if (q.get('city')) filterCity.value = q.get('city')!
  if (q.get('min_salary')) filterMinSalary.value = Number(q.get('min_salary'))
  if (q.get('has_ai')) filterHasAI.value = true
}

async function loadProfessions() {
  try {
    const res: any = await professionApi.getList({ page: 1, pageSize: 100 })
    const list = res?.professions || res?.list || res?.data?.list || []
    professionOptions.value = list.map((p: any) => ({ id: p.id, name: p.name }))
  } catch (e) {
    console.error('load professions:', e)
  }
}

onMounted(async () => {
  loadFromURL()
  await loadProfessions()
  await reload()
})
</script>