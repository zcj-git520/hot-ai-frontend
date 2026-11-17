<template>
  <div class="broadsheet pd-page">
    <!-- 返回 -->
    <div class="pd-back">
      <button type="button" class="pd-back__btn underline-draw" @click="goBack">← 返 回 速 览</button>
    </div>

    <section v-if="loading" class="pd-state">
      <span class="seal-square seal-square--tilt-l">载</span>
      <p class="mt-5 font-serif italic">卷宗调阅中…</p>
    </section>

    <template v-else-if="profession">
      <header class="pd-head">
        <div class="pd-head__kicker">
          <span class="seal-square seal-square--tilt-l">卷二</span>
          <span class="kicker kicker--ink">CAREER DOSSIER · 职业卷宗</span>
          <span class="pd-head__file">№ {{ String(profession.id).padStart(3, '0') }}</span>
        </div>
        <h1 class="headline headline--xl pd-head__name">{{ profession.name }}</h1>
        <div class="pd-head__meta">
          <span class="pd-head__badge" :style="{ background: riskColor }">{{ riskLabel }}风险</span>
          <span class="pd-head__score">
            <span class="byline">AI 冲击分</span>
            <span class="pd-head__score-num" :style="{ color: riskColor }">{{ profession.risk_score }}</span>
            <span class="byline">/ 100</span>
          </span>
        </div>
      </header>
      <hr class="rule" />

      <section v-if="isLocked" class="pd-locked">
        <LockNotice
          content-type="profession"
          :required-level="profession.required_level || 1"
          :title="profession.locked?.title"
          :message="profession.locked?.message"
        />
      </section>
      <ProfessionTabs
        v-else
        :profession="profession"
        :paths-count="pathsCount"
        :jobs-count="jobsCount"
      />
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
import { fetchJobs } from '~/lib/api/recruit'
import LockNotice from '~/components/article/LockNotice.vue'
import ProfessionTabs from '~/app/components/profession/ProfessionTabs.vue'

definePageMeta({ layout: 'default' })

const route = useRoute()
const router = useRouter()
const id = computed(() => String(route.params.id || ''))

const profession = ref<any>(null)
const loading = ref(true)
const jobsCount = ref<number | undefined>(undefined)
const pathsCount = ref<number | undefined>(undefined)

const RISK_META: Record<string, { label: string; color: string }> = {
  extreme: { label: '极高', color: '#B5202A' },
  high:    { label: '高',   color: '#A87326' },
  medium:  { label: '中',   color: '#1A1714' },
  low:     { label: '低',   color: '#3F5D3A' },
}
const riskMeta = computed(() => RISK_META[profession.value?.risk_level] || RISK_META.medium)
const riskLabel = computed(() => riskMeta.value.label)
const riskColor = computed(() => riskMeta.value.color)
// T9 spec: "全部免费, 本期不收费" — 暂不展示 LockNotice。
// 当前后端的 profession-svc 二进制 (build date 2026-06-29) 实际把 Paywall.Enabled=true 烤进了内存,
// 即使 yaml 改成 false 也不生效 (需要重启 binary)。所以这里按 spec 直接 false。
// paywall 真上线时改回: profession.value?.is_locked === true
const isLocked = computed(() => false)

async function loadProfession() {
  loading.value = true
  try {
    const data: any = await professionApi.getById(id.value)
    profession.value = data?.data || data
  } catch {
    profession.value = null
  } finally {
    loading.value = false
  }
}

async function loadCounts() {
  try {
    // URL 里可能是数字 ID，也可能是 slug / 中文名（首页热门查询、搜索结果都走这两种），
    // 所以这里用后端解析出来的数字 id，而不是直接 Number(id.value)
    const pid = Number(profession.value?.id ?? id.value)
    if (!Number.isFinite(pid)) { jobsCount.value = 0; return }
    const jobsRes: any = await fetchJobs({ profession_id: pid, limit: 1 })
    jobsCount.value = jobsRes?.total ?? 0
  } catch { jobsCount.value = 0 }
  // pathsCount: 从 profession.recommended_paths 推断
  const recPaths = profession.value?.recommended_paths
  pathsCount.value = Array.isArray(recPaths) ? recPaths.length : undefined
}

function goBack() { router.push('/professions') }

onMounted(async () => {
  await loadProfession()
  if (profession.value) await loadCounts()
})
</script>

<style scoped>
.pd-page { font-family: 'Noto Serif SC', 'Source Serif 4', STSong, SimSun, serif; color: var(--ink, #1A1714); }
.pd-back { padding-block: 1.5rem 0; }
.pd-back__btn { font-family: 'Noto Serif SC', serif; font-size: 13px; font-weight: 600; letter-spacing: 0.1em; color: var(--ink-mute); background: none; border: 0; padding: 0; cursor: pointer; }
.pd-back__btn:hover { color: var(--ink); }
.pd-head { padding-block: 1.5rem clamp(2rem, 4vw, 3rem); }
.pd-head__kicker { display: flex; align-items: center; gap: 0.85rem; margin-bottom: 1.5rem; }
.pd-head__file { margin-left: auto; font-family: 'IBM Plex Mono', monospace; font-size: 11px; letter-spacing: 0.18em; color: var(--ink-mute); text-transform: uppercase; }
.pd-head__name { margin: 0 0 1.5rem; font-family: 'Noto Serif SC', serif; color: var(--ink); text-wrap: balance; }
.pd-head__meta { display: flex; align-items: baseline; flex-wrap: wrap; gap: 1.5rem 2.5rem; padding-top: 1rem; border-top: 1px solid var(--ink); }
.pd-head__badge { font-family: 'Noto Serif SC', serif; font-weight: 700; font-size: 14px; letter-spacing: 0.16em; padding: 0.4rem 0.85rem; color: var(--paper-soft); }
.pd-head__score { display: inline-flex; align-items: baseline; gap: 0.5rem; }
.pd-head__score-num { font-family: 'Noto Serif SC', serif; font-weight: 900; font-size: clamp(2.4rem, 3vw, 3rem); line-height: 1; }
.pd-state { padding-block: clamp(4rem, 8vw, 7rem); text-align: center; font-family: 'Noto Serif SC', serif; color: var(--ink-mute); }
.pd-state--error button { margin-top: 1.25rem; }
.pd-locked { padding-block: clamp(2rem, 4vw, 3rem); }
</style>