<template>
  <div class="broadsheet pi-page">

    <!-- ============================================================
         卷首
         ============================================================ -->
    <section class="pi-head">
      <div class="pi-head__kicker anim-rise">
        <span class="seal-square seal-square--tilt-l">卷二</span>
        <span class="kicker kicker--indigo">CAREER INDEX · 职业卷宗</span>
      </div>

      <h1 class="headline headline--xl pi-head__title anim-rise anim-rise-1">
        本期<br />
        收录 <em class="pi-head__count">{{ items.length || '—' }}</em> 件
        <span class="pi-head__sub">职业卷宗</span>
      </h1>

      <p class="deck pi-head__deck anim-rise anim-rise-2">
        本卷逐件建立 <em class="zhupi">职业档案</em>：判定 AI 冲击等级，
        标注关键时间窗口，附风险要点与转型建议。
        <span class="quote-cn">每件卷宗皆可展开细阅</span>。
      </p>
    </section>

    <hr class="rule" />

    <!-- ============================================================
         检索 / 筛选
         ============================================================ -->
    <section class="pi-filter anim-rise anim-rise-2">
      <FilterBar
        v-model:keyword="filterKeyword"
        v-model:riskLevel="filterRisk"
        v-model:timelineWindow="filterWindow"
      />
    </section>

    <hr class="rule-soft" />

    <!-- ============================================================
         错误 / 加载 / 空态
         ============================================================ -->
    <section v-if="error" class="pi-state pi-state--error">
      <span class="seal-square seal-square--tilt-l">故</span>
      <p class="mt-5 font-serif italic">数据加载失败。</p>
      <button type="button" class="btn btn--ink btn--sm" @click="load">点此重试</button>
    </section>

    <section v-else-if="loading" class="pi-state">
      <span class="seal-square seal-square--tilt-l">载</span>
      <p class="mt-5 font-serif italic">卷宗调阅中…</p>
    </section>

    <!-- ============================================================
         本期速览 — featured 2x2
         ============================================================ -->
    <section v-else-if="items.length > 0" class="pi-section">
      <header class="pi-section__head">
        <span class="pi-section__rule"></span>
        <h2 class="pi-section__title">
          <span class="kicker">本 期 速 览</span>
          <span class="pi-section__count">{{ featuredItems.length }} 件</span>
        </h2>
        <span class="pi-section__byline">卷二 · 头版</span>
      </header>

      <div v-if="featuredItems.length > 0" class="pi-grid pi-grid--featured">
        <OverviewCard
          v-for="(item, idx) in featuredItems"
          :key="`top-${item.id}`"
          :item="item"
          :index="idx"
          variant="featured"
          class="anim-rise"
          :class="`anim-rise-${(idx % 4) + 1}`"
        />
      </div>
    </section>

    <!-- ============================================================
         其余职业 — compact 3-col
         ============================================================ -->
    <section v-if="items.length > 0 && restItems.length > 0" class="pi-section">
      <header class="pi-section__head">
        <span class="pi-section__rule"></span>
        <h2 class="pi-section__title">
          <span class="kicker kicker--mute">其 余 职 业</span>
          <span class="pi-section__count">{{ restItems.length }} 件</span>
        </h2>
        <span class="pi-section__byline">卷二 · 续页</span>
      </header>

      <div class="pi-grid pi-grid--compact">
        <OverviewCard
          v-for="(item, idx) in restItems"
          :key="`all-${item.id}`"
          :item="item"
          :index="idx + featuredItems.length"
          variant="compact"
        />
      </div>
    </section>

    <!-- ============================================================
         空态
         ============================================================ -->
    <section v-else-if="!loading && !error && items.length > 0" class="pi-state">
      <span class="seal-square seal-square--tilt-l">空</span>
      <p class="mt-5 font-serif italic">本条件下尚无匹配的卷宗。</p>
    </section>

    <section v-else-if="!loading && !error" class="pi-state">
      <span class="seal-square seal-square--tilt-l">空</span>
      <p class="mt-5 font-serif italic">本期暂无职业卷宗，请稍后再来。</p>
    </section>

    <!-- ============================================================
         底部 — 进入全部职业
         ============================================================ -->
    <hr class="rule" />
    <section class="pi-foot">
      <NuxtLink to="/professions/all" class="btn btn--ink btn--lg">
        进 入「全 部 职 业」
        <span class="arrow">→</span>
      </NuxtLink>
      <p class="pi-foot__hint font-serif">
        分页浏览 · 风险筛选 · 完整档案
      </p>
    </section>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { professionApi } from '~/app/lib/api'
import type { ProfessionFeaturedView } from '~/types/api'
import OverviewCard from '~/components/profession/OverviewCard.vue'
import FilterBar from '~/components/profession/FilterBar.vue'

definePageMeta({ layout: 'default', title: 'AI 影响速览 · 职业' })

const items = ref<ProfessionFeaturedView[]>([])
const loading = ref(true)
const error = ref<string | null>(null)
const filterKeyword = ref('')
const filterRisk = ref<string>('all')
const filterWindow = ref<string>('all')

async function load() {
  loading.value = true
  error.value = null
  try {
    const data: any = await professionApi.getFeatured()
    items.value = (data?.data || data || []) as ProfessionFeaturedView[]
  } catch (e: any) {
    error.value = e?.message || '加载失败'
  } finally {
    loading.value = false
  }
}
onMounted(load)

const filtered = computed(() => {
  let list = items.value
  if (filterRisk.value !== 'all') {
    list = list.filter(p => p.risk_level === filterRisk.value)
  }
  if (filterKeyword.value.trim()) {
    const kw = filterKeyword.value.trim().toLowerCase()
    list = list.filter(p =>
      p.name.toLowerCase().includes(kw) ||
      (p.impact_summary || '').toLowerCase().includes(kw)
    )
  }
  if (filterWindow.value !== 'all') {
    list = list.filter(p => {
      const t = p.impact_timeline || {}
      return !!t[filterWindow.value]
    })
  }
  return list
})

// 顶部速览取过滤后前 4 张；其余职业排除掉速览里出现过的 id，避免重复
const FEATURED_LIMIT = 4
const featuredItems = computed(() => filtered.value.slice(0, FEATURED_LIMIT))
const restItems = computed(() => filtered.value.slice(FEATURED_LIMIT))
</script>

<style scoped>
.pi-page {
  font-family: 'Noto Serif SC', 'Source Serif 4', STSong, SimSun, serif;
  color: var(--ink);
}

/* ===== 卷首 ===== */
.pi-head {
  padding-block: clamp(3rem, 5vw, 5rem);
}
.pi-head__kicker {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  margin-bottom: 1.75rem;
}
.pi-head__title {
  margin: 0;
  font-family: 'Noto Serif SC', serif;
  color: var(--ink);
  text-wrap: balance;
}
.pi-head__count {
  font-style: normal;
  color: var(--vermillion);
  font-weight: 900;
  font-size: 1.2em;
  padding: 0 0.1em;
}
.pi-head__sub {
  display: block;
  font-size: 0.42em;
  letter-spacing: 0.32em;
  font-weight: 600;
  color: var(--ink-mute);
  margin-top: 0.7em;
  text-transform: uppercase;
  font-family: 'IBM Plex Mono', monospace;
}
.pi-head__deck {
  margin: 1.75rem 0 0;
  max-width: 44rem;
}

/* ===== 筛选 ===== */
.pi-filter {
  padding-block: 1.75rem;
}

/* ===== 区块 ===== */
.pi-section { padding-block: clamp(2.25rem, 3.5vw, 3rem); }
.pi-section__head {
  display: flex;
  align-items: baseline;
  gap: 1.25rem;
  margin-bottom: 1.5rem;
  padding-bottom: 0.85rem;
  border-bottom: 1px solid var(--ink);
}
.pi-section__rule {
  flex: 1;
  height: 1px;
  background: var(--rule-soft);
  order: 2;
}
.pi-section__title {
  display: flex;
  align-items: baseline;
  gap: 1rem;
  margin: 0;
  font-family: 'Noto Serif SC', serif;
}
.pi-section__count {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--ink-mute);
  text-transform: uppercase;
}
.pi-section__byline {
  margin-left: auto;
  font-family: 'IBM Plex Mono', monospace;
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--ink-mute);
  text-transform: uppercase;
  order: 3;
}

/* ===== 网格 ===== */
.pi-grid { display: grid; gap: 1.5rem; }
.pi-grid--featured {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.pi-grid--compact {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
@media (max-width: 960px) {
  .pi-grid--featured { grid-template-columns: 1fr; }
  .pi-grid--compact { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 600px) {
  .pi-grid--compact { grid-template-columns: 1fr; }
}

/* ===== 空 / 错 ===== */
.pi-state {
  padding-block: clamp(3rem, 6vw, 5rem);
  text-align: center;
  font-family: 'Noto Serif SC', serif;
  color: var(--ink-mute);
}
.pi-state--error button { margin-top: 1.25rem; }

/* ===== 底栏 ===== */
.pi-foot {
  padding-block: clamp(3rem, 5vw, 4rem) clamp(3rem, 5vw, 5rem);
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.85rem;
}
.pi-foot__hint {
  font-size: 12.5px;
  color: var(--ink-mute);
  letter-spacing: 0.08em;
}
</style>