<template>
  <article class="job-card">
    <header class="job-card__head">
      <div class="job-card__title-row">
        <span class="job-card__company">{{ job.company }}</span>
        <span class="job-card__sep">·</span>
        <span class="job-card__title">{{ job.title }}</span>
      </div>
      <span class="job-card__platform" :class="`job-card__platform--${job.platform}`">
        {{ platformLabel }}
      </span>
    </header>

    <div class="job-card__meta">
      <span>{{ job.city || 'Location N/A' }}</span>
      <span class="job-card__sep">·</span>
      <span v-if="job.salary_min && job.salary_max">{{ salaryText }}</span>
      <span v-else class="job-card__muted">薪资未公开</span>
      <span class="job-card__sep">·</span>
      <span class="job-card__muted">抓取于 {{ crawledDate }}</span>
    </div>

    <div v-if="job.ai_keywords?.length" class="job-card__ai">
      <span v-for="kw in displayAI" :key="kw" class="job-card__ai-tag">{{ kw }}</span>
      <span v-if="job.ai_keywords.length > 3" class="job-card__ai-more">
        +{{ job.ai_keywords.length - 3 }}
      </span>
    </div>

    <p class="job-card__desc">{{ truncatedDesc }}</p>

    <div class="job-card__actions">
      <a v-if="job.url" :href="job.url" target="_blank" rel="noopener noreferrer"
         class="job-card__link">查看原文 ↗</a>
    </div>
  </article>
</template>

<script setup lang="ts">
import type { JobListItem } from '~/lib/api/recruit'
import { computed } from 'vue'

const props = defineProps<{ job: JobListItem }>()

const platformLabel = computed(() => {
  const m: Record<string, string> = {
    boss: 'BOSS直聘', zhilian: '智联招聘', liepin: '猎聘',
    jobicy: 'Jobicy', remotive: 'Remotive',
  }
  return m[props.job.platform] || props.job.platform
})

const CURRENCY_SYMBOL: Record<string, string> = {
  USD: '$', EUR: '€', GBP: '£', CNY: '¥', RMB: '¥', CAD: 'C$', AUD: 'A$',
}

const salaryText = computed(() => {
  const { salary_min, salary_max, salary_currency } = props.job
  if (!salary_min || !salary_max) return ''
  const code = (salary_currency || 'USD').toUpperCase()
  const sym = CURRENCY_SYMBOL[code] || ''
  const lo = Math.round(salary_min / 1000)
  const hi = Math.round(salary_max / 1000)
  const range = lo === hi ? `${lo}k` : `${lo}k-${hi}k`
  // annual figures from Jobicy/Remotive; suffix /yr to disambiguate
  return sym ? `${sym}${range}/yr` : `${range} ${code}/yr`
})

const crawledDate = computed(() => {
  if (!props.job.crawled_at) return '—'
  const d = new Date(props.job.crawled_at)
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
})

const displayAI = computed(() => (props.job.ai_keywords || []).slice(0, 3))

const truncatedDesc = computed(() => {
  const d = props.job.description || ''
  return d.length > 140 ? d.slice(0, 140) + '…' : d
})
</script>

<style scoped>
.job-card {
  border: 1px solid #e5e5e5;
  padding: 1.25rem 1.5rem;
  background: #faf9f4;
  transition: border-color 0.2s;
}
.job-card:hover { border-color: #1F3147; }

.job-card__head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 0.5rem;
}
.job-card__title-row { font-family: ui-serif, serif; }
.job-card__company { font-weight: 700; color: #1F3147; }
.job-card__sep { color: #B5202A; margin: 0 0.4rem; }
.job-card__title { color: #1F3147; }
.job-card__platform {
  font-family: ui-monospace, monospace;
  font-size: 10px;
  letter-spacing: 0.1em;
  padding: 2px 8px;
  border: 1px solid #1F3147;
  color: #1F3147;
}
.job-card__platform--boss { background: #1F3147; color: #faf9f4; }
.job-card__platform--jobicy { background: #1F3147; color: #faf9f4; }
.job-card__platform--remotive { background: #B5202A; color: #faf9f4; border-color: #B5202A; }

.job-card__meta {
  font-size: 13px;
  color: #1F3147;
  margin-bottom: 0.75rem;
  font-family: ui-serif, serif;
}
.job-card__muted { color: #8a8a8a; }

.job-card__ai { margin-bottom: 0.75rem; display: flex; gap: 0.4rem; flex-wrap: wrap; }
.job-card__ai-tag {
  font-size: 11px;
  padding: 2px 8px;
  background: #B5202A;
  color: #faf9f4;
  font-family: ui-monospace, monospace;
  letter-spacing: 0.05em;
}
.job-card__ai-more {
  font-size: 11px;
  color: #B5202A;
  font-family: ui-monospace, monospace;
}

.job-card__desc {
  font-size: 13.5px;
  color: #4a4a4a;
  line-height: 1.7;
  margin: 0 0 0.75rem 0;
  font-family: ui-serif, serif;
}

.job-card__actions { text-align: right; }
.job-card__link {
  font-size: 12px;
  color: #1F3147;
  text-decoration: none;
  font-family: ui-monospace, monospace;
  letter-spacing: 0.1em;
  border-bottom: 1px solid #1F3147;
  padding-bottom: 2px;
}
.job-card__link:hover { color: #B5202A; border-color: #B5202A; }
</style>