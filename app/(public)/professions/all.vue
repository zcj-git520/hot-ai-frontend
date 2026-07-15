<template>
  <div class="broadsheet pa-page">

    <!-- 卷首 -->
    <section class="pa-head">
      <div class="pa-head__kicker anim-rise">
        <span class="seal-square seal-square--tilt-l">卷二</span>
        <span class="kicker kicker--ink">CAREER INDEX · 全部职业</span>
      </div>

      <h1 class="headline headline--xl pa-head__title anim-rise anim-rise-1">
        全 部<br />
        <em class="pa-head__count">{{ items.length || '—' }}</em> 件
        <span class="pa-head__sub">职业卷宗</span>
      </h1>

      <p class="deck pa-head__deck anim-rise anim-rise-2">
        <button type="button" class="pa-back underline-draw" @click="goBack">← 返 回 速 览</button>
        <span class="ml-3">
          全部在册职业档案，按检索 / 风险等级实时筛选。
        </span>
      </p>
    </section>

    <hr class="rule" />

    <!-- 检索 / 筛选 -->
    <section class="pa-filter anim-rise anim-rise-2">
      <FilterBar
        v-model:keyword="keyword"
        v-model:riskLevel="riskFilter"
        v-model:timelineWindow="windowFilter"
      />
    </section>

    <hr class="rule-soft" />

    <!-- 错误 -->
    <section v-if="error" class="pa-state pa-state--error">
      <span class="seal-square seal-square--tilt-l">故</span>
      <p class="mt-5 font-serif italic">数据加载失败。</p>
      <button type="button" class="btn btn--ink btn--sm" @click="load">点此重试</button>
    </section>

    <!-- 加载 -->
    <section v-else-if="loading" class="pa-state">
      <span class="seal-square seal-square--tilt-l">载</span>
      <p class="mt-5 font-serif italic">卷宗调阅中…</p>
    </section>

    <!-- 列表 -->
    <template v-else-if="filtered.length > 0">
      <section class="pa-section">
        <header class="pa-section__head">
          <span class="pa-section__rule"></span>
          <h2 class="pa-section__title">
            <span class="kicker kicker--mute">筛 选 结 果</span>
            <span class="pa-section__count">{{ filtered.length }} 件</span>
          </h2>
          <span class="pa-section__byline">第 1 页</span>
        </header>

        <div class="pa-grid">
          <NuxtLink
            v-for="(p, idx) in filtered"
            :key="p.id"
            :to="`/professions/${p.id}`"
            class="pa-card"
            :class="`pa-card--${p.risk_level}`"
            :style="{ '--pa-color': getRiskColor(p.risk_level) }"
          >
            <div class="pa-card__mast">
              <span class="pa-card__num">№ {{ String(idx + 1).padStart(3, '0') }}</span>
              <span class="seal-square seal-square--tilt-l pa-card__seal">
                {{ getRiskLabel(p.risk_level) }}
              </span>
            </div>
            <h3 class="pa-card__name">{{ p.name }}</h3>
            <p class="pa-card__desc">
              <span class="pa-card__qmark">「</span>
              {{ truncate(p.description, 90) || 'AI 对该职业的影响待评估。' }}
              <span class="pa-card__qmark">」</span>
            </p>
            <div class="pa-card__foot">
              <span class="pa-card__cat">职业档案</span>
              <span class="pa-card__arrow">展 开 →</span>
            </div>
          </NuxtLink>
        </div>
      </section>
    </template>

    <!-- 空 -->
    <section v-else class="pa-state">
      <span class="seal-square seal-square--tilt-l">空</span>
      <p class="mt-5 font-serif italic">本条件下尚无匹配的卷宗。</p>
    </section>

    <hr class="rule" />
    <section class="pa-foot">
      <button type="button" class="btn btn--ghost" @click="goBack">
        返 回 速 览 <span class="arrow">←</span>
      </button>
    </section>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { professionApi } from '~/app/lib/api'
import FilterBar from '~/components/profession/FilterBar.vue'

definePageMeta({ layout: 'default', title: '全部职业 · 职业' })

const router = useRouter()
const items = ref<any[]>([])
const loading = ref(true)
const error = ref<string | null>(null)
const keyword = ref('')
const riskFilter = ref('all')
const windowFilter = ref('all')

const RISK_META: Record<string, { label: string; color: string }> = {
  extreme: { label: '极高', color: '#B5202A' },
  high:    { label: '高',   color: '#A87326' },
  medium:  { label: '中',   color: '#1A1714' },
  low:     { label: '低',   color: '#3F5D3A' },
}
function getRiskMeta(level: string) { return RISK_META[level] || RISK_META.medium }
function getRiskLabel(level: string) { return getRiskMeta(level).label }
function getRiskColor(level: string) { return getRiskMeta(level).color }

function truncate(s: string | undefined, n: number) {
  if (!s) return ''
  return s.length > n ? s.slice(0, n) + '…' : s
}

async function load() {
  loading.value = true
  error.value = null
  try {
    const resp: any = await professionApi.getList({ page: 1, pageSize: 100 })
    items.value = (resp?.data?.professions || resp?.professions || []) as any[]
  } catch (e: any) {
    error.value = e?.message || '加载失败'
  } finally {
    loading.value = false
  }
}

const filtered = computed(() => {
  let list = items.value
  if (riskFilter.value !== 'all') {
    list = list.filter((p: any) => p.risk_level === riskFilter.value)
  }
  if (keyword.value.trim()) {
    const kw = keyword.value.trim().toLowerCase()
    list = list.filter((p: any) => (p.name || '').toLowerCase().includes(kw))
  }
  return list
})

function goBack() {
  router.push('/professions')
}

onMounted(load)
</script>

<style scoped>
.pa-page {
  font-family: 'Noto Serif SC', 'Source Serif 4', STSong, SimSun, serif;
  color: var(--ink);
}

/* 卷首 */
.pa-head { padding-block: clamp(3rem, 5vw, 5rem); }
.pa-head__kicker {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  margin-bottom: 1.75rem;
}
.pa-head__title {
  margin: 0;
  text-wrap: balance;
}
.pa-head__count {
  font-style: normal;
  color: var(--vermillion);
  font-weight: 900;
  font-size: 1.2em;
  padding: 0 0.1em;
}
.pa-head__sub {
  display: block;
  font-size: 0.42em;
  letter-spacing: 0.32em;
  font-weight: 600;
  color: var(--ink-mute);
  margin-top: 0.7em;
  text-transform: uppercase;
  font-family: 'IBM Plex Mono', monospace;
}
.pa-head__deck {
  margin: 1.75rem 0 0;
  max-width: 44rem;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.5rem;
}
.pa-back {
  font-family: 'Noto Serif SC', serif;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.1em;
  color: var(--ink);
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
}

/* 筛选 */
.pa-filter { padding-block: 1.75rem; }

/* section head */
.pa-section { padding-block: clamp(2.25rem, 3.5vw, 3rem); }
.pa-section__head {
  display: flex;
  align-items: baseline;
  gap: 1.25rem;
  margin-bottom: 1.5rem;
  padding-bottom: 0.85rem;
  border-bottom: 1px solid var(--ink);
}
.pa-section__rule {
  flex: 1;
  height: 1px;
  background: var(--rule-soft);
}
.pa-section__title {
  display: flex;
  align-items: baseline;
  gap: 1rem;
  margin: 0;
  font-family: 'Noto Serif SC', serif;
}
.pa-section__count {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--ink-mute);
  text-transform: uppercase;
}
.pa-section__byline {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--ink-mute);
  text-transform: uppercase;
  margin-left: auto;
}

/* grid */
.pa-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.25rem;
}
@media (max-width: 960px) { .pa-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 600px) { .pa-grid { grid-template-columns: 1fr; } }

/* card */
.pa-card {
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  padding: 1.25rem 1.25rem 1rem;
  background: var(--paper-soft);
  border-top: 2px solid var(--ink);
  border-bottom: 1px solid var(--rule-soft);
  color: var(--ink);
  text-decoration: none;
  transition: background-color var(--t-med) var(--ease), transform var(--t-med) var(--ease);
  font-family: 'Noto Serif SC', 'Source Serif 4', STSong, SimSun, serif;
}
.pa-card:hover { background: var(--paper); transform: translateY(-2px); }
.pa-card:hover .pa-card__arrow { color: var(--pa-color); letter-spacing: 0.2em; }
.pa-card__mast {
  display: flex;
  align-items: center;
  gap: 0.55rem 0.85rem;
  flex-wrap: wrap;
  font-family: 'IBM Plex Mono', monospace;
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ink-mute);
}
.pa-card__num {
  font-family: 'Noto Serif SC', serif;
  font-weight: 700;
  font-size: 13px;
  letter-spacing: 0.06em;
  color: var(--ink);
  text-transform: none;
}
.pa-card__seal {
  font-size: 11.5px;
  padding: 0.3rem 0.55rem;
}
.pa-card--extreme .pa-card__seal { background: var(--vermillion); }
.pa-card--high    .pa-card__seal { background: #A87326; }
.pa-card--medium  .pa-card__seal { background: var(--ink); }
.pa-card--low     .pa-card__seal { background: #3F5D3A; }
.pa-card__name {
  margin: 0;
  font-family: 'Noto Serif SC', serif;
  font-weight: 700;
  font-size: 1.2rem;
  line-height: 1.25;
  letter-spacing: 0.02em;
}
.pa-card__desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.75;
  color: var(--ink-soft);
  letter-spacing: 0.02em;
}
.pa-card__qmark {
  color: var(--pa-color);
  font-weight: 700;
  margin: 0 0.05em;
}
.pa-card__foot {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-top: auto;
  padding-top: 0.5rem;
  border-top: 1px solid var(--rule-faint);
  font-family: 'IBM Plex Mono', monospace;
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--ink-mute);
  text-transform: uppercase;
}
.pa-card__arrow {
  font-family: 'Noto Serif SC', serif;
  font-weight: 600;
  font-size: 12.5px;
  letter-spacing: 0.04em;
  color: var(--ink);
  text-transform: none;
  transition: letter-spacing var(--t-fast) var(--ease), color var(--t-fast) var(--ease);
}

/* state */
.pa-state {
  padding-block: clamp(3rem, 6vw, 5rem);
  text-align: center;
  font-family: 'Noto Serif SC', serif;
  color: var(--ink-mute);
}
.pa-state--error button { margin-top: 1.25rem; }

/* foot */
.pa-foot {
  padding-block: clamp(2.5rem, 5vw, 4rem) clamp(3rem, 5vw, 5rem);
  text-align: center;
}

.ml-3 { margin-left: 0.75rem; }
</style>