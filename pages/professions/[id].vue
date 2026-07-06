<template>
  <div class="broadsheet pd-page">

    <!-- 返回 -->
    <div class="pd-back">
      <button type="button" class="pd-back__btn underline-draw" @click="goBack">
        ← 返 回 速 览
      </button>
    </div>

    <!-- 加载 -->
    <section v-if="loading" class="pd-state">
      <span class="seal-square seal-square--tilt-l">载</span>
      <p class="mt-5 font-serif italic">卷宗调阅中…</p>
    </section>

    <template v-else-if="profession">
      <!-- 卷首 -->
      <header class="pd-head">
        <div class="pd-head__kicker anim-rise">
          <span class="seal-square seal-square--tilt-l">卷二</span>
          <span class="kicker kicker--ink">CAREER DOSSIER · 职业卷宗</span>
          <span class="pd-head__file">№ {{ String(profession.id).padStart(3, '0') }}</span>
        </div>

        <h1 class="headline headline--xl pd-head__name anim-rise anim-rise-1">
          {{ profession.name }}
        </h1>

        <div class="pd-head__meta anim-rise anim-rise-2">
          <span class="pd-head__badge" :style="{ background: riskColor }">
            {{ riskLabel }}风险
          </span>
          <span class="pd-head__score">
            <span class="byline">AI 冲击分</span>
            <span class="pd-head__score-num" :style="{ color: riskColor }">
              {{ profession.risk_score }}
            </span>
            <span class="byline">/ 100</span>
          </span>
        </div>
      </header>

      <hr class="rule" />

      <!-- 摘要 -->
      <section v-if="impactSummary" class="pd-quote anim-rise anim-rise-3">
        <p class="pull-quote">{{ impactSummary }}</p>
      </section>

      <hr v-if="impactSummary" class="rule-soft" />

      <!-- 锁定 -->
      <section v-if="isLocked" class="pd-locked">
        <LockNotice
          content-type="profession"
          :required-level="profession.required_level || 1"
          :title="profession.locked?.title"
          :message="profession.locked?.message"
        />
      </section>

      <template v-else>
        <!-- 风险档案 -->
        <RiskSuite :profession="profession" />

        <!-- 转型建议 -->
        <TransitionSuite :profession-id="profession.id" :advice="transitionAdvice" />

        <!-- 市场数据 -->
        <MarketSuite
          :profession-id="profession.id"
          :loading="marketLoading"
          :error="marketError"
          @retry="loadMarket"
        />
      </template>
    </template>

    <section v-else class="pd-state pd-state--error">
      <span class="seal-square seal-square--tilt-l">无</span>
      <p class="mt-5 font-serif italic">卷宗不存在或已下线。</p>
      <button type="button" class="btn btn--ink btn--sm" @click="goBack">返 回 速 览</button>
    </section>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { professionApi } from '~/lib/api'
import { fetchMarketPulse, fetchJobsStats } from '~/lib/api/recruit'
import RiskSuite from '~/components/profession/RiskSuite.vue'
import TransitionSuite from '~/components/profession/TransitionSuite.vue'
import MarketSuite from '~/components/profession/MarketSuite.vue'
import LockNotice from '~/components/article/LockNotice.vue'

definePageMeta({ layout: 'default' })

const route = useRoute()
const router = useRouter()
const id = computed(() => String(route.params.id || ''))

const profession = ref<any>(null)
const loading = ref(true)
const marketLoading = ref(false)
const marketError = ref<string | null>(null)

const RISK_META: Record<string, { label: string; color: string }> = {
  extreme: { label: '极高', color: '#B5202A' },
  high:    { label: '高',   color: '#A87326' },
  medium:  { label: '中',   color: '#1A1714' },
  low:     { label: '低',   color: '#3F5D3A' },
}
const riskMeta = computed(() => RISK_META[profession.value?.risk_level] || RISK_META.medium)
const riskLabel = computed(() => riskMeta.value.label)
const riskColor = computed(() => riskMeta.value.color)

const impactSummary = computed(() => profession.value?.impact_analysis?.impact_summary || '')
const timelineRaw = computed(() => profession.value?.impact_analysis?.impact_timeline || {})
const transitionAdvice = computed(() => profession.value?.transition_advice || null)
const isLocked = computed(() => profession.value?.is_locked === true || !!profession.value?.locked)

async function loadProfession() {
  loading.value = true
  try {
    const data: any = await professionApi.getById(id.value)
    profession.value = data?.data || data
  } catch (e) {
    profession.value = null
  } finally {
    loading.value = false
  }
}

async function loadMarket() {
  marketLoading.value = true
  marketError.value = null
  try {
    await Promise.allSettled([
      fetchMarketPulse(Number(id.value)),
      fetchJobsStats(Number(id.value)),
    ])
  } catch (e: any) {
    marketError.value = e?.message || '加载失败'
  } finally {
    marketLoading.value = false
  }
}

function goBack() {
  router.push('/professions')
}

onMounted(() => {
  loadProfession()
  loadMarket()
})
</script>

<style scoped>
.pd-page {
  font-family: 'Noto Serif SC', 'Source Serif 4', STSong, SimSun, serif;
  color: var(--ink);
}

.pd-back { padding-block: 1.5rem 0; }
.pd-back__btn {
  font-family: 'Noto Serif SC', serif;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.1em;
  color: var(--ink-mute);
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
}
.pd-back__btn:hover { color: var(--ink); }

/* 卷首 */
.pd-head { padding-block: 1.5rem clamp(2rem, 4vw, 3rem); }
.pd-head__kicker {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  margin-bottom: 1.5rem;
}
.pd-head__file {
  margin-left: auto;
  font-family: 'IBM Plex Mono', monospace;
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--ink-mute);
  text-transform: uppercase;
}
.pd-head__name {
  margin: 0 0 1.5rem;
  font-family: 'Noto Serif SC', serif;
  color: var(--ink);
  text-wrap: balance;
}
.pd-head__meta {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 1.5rem 2.5rem;
  padding-top: 1rem;
  border-top: 1px solid var(--ink);
}
.pd-head__badge {
  font-family: 'Noto Serif SC', serif;
  font-weight: 700;
  font-size: 14px;
  letter-spacing: 0.16em;
  padding: 0.4rem 0.85rem;
  color: var(--paper-soft);
}
.pd-head__score {
  display: inline-flex;
  align-items: baseline;
  gap: 0.5rem;
}
.pd-head__score-num {
  font-family: 'Noto Serif SC', serif;
  font-weight: 900;
  font-size: clamp(2.4rem, 3vw, 3rem);
  line-height: 1;
  letter-spacing: 0.02em;
}

/* pull quote */
.pd-quote { padding-block: clamp(2rem, 4vw, 3rem); }

/* state */
.pd-state {
  padding-block: clamp(4rem, 8vw, 7rem);
  text-align: center;
  font-family: 'Noto Serif SC', serif;
  color: var(--ink-mute);
}
.pd-state--error button { margin-top: 1.25rem; }
.pd-locked { padding-block: clamp(2rem, 4vw, 3rem); }
</style>