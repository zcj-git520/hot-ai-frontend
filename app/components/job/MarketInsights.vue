<template>
  <section class="insights">
    <header class="insights__head">
      <span class="kicker kicker--moss">招 聘 市 场 洞 察 · INSIGHTS</span>
      <span v-if="stats" class="insights__size">
        基于 {{ stats.sample_size }} 条真实在招岗位聚合
      </span>
      <span v-else class="insights__size insights__size--muted">数据采集中…</span>
    </header>

    <div v-if="!stats" class="insights__empty">
      <span class="seal-square seal-square--tilt-r">集</span>
      <p>招聘数据正在采集中，通常 1–3 天生成首次洞察。</p>
    </div>

    <div v-else class="insights__grid">
      <div class="insights__card">
        <div class="insights__card-title">招 聘 公 司 · TOP 5</div>
        <ul v-if="stats.top_companies?.length" class="insights__list">
          <li v-for="c in stats.top_companies" :key="c.company">
            <span class="insights__list-name">{{ c.company }}</span>
            <span class="insights__list-bar"><span :style="{ width: barWidth(c.count, maxCompany) }"></span></span>
            <span class="insights__list-val">{{ c.count }}</span>
          </li>
        </ul>
        <p v-else class="insights__empty-mini">暂无数据</p>
      </div>

      <div class="insights__card">
        <div class="insights__card-title">薪 资 区 间 分 布</div>
        <ul v-if="stats.salary_distribution?.length" class="insights__list">
          <li v-for="s in stats.salary_distribution" :key="s.bucket">
            <span class="insights__list-name">{{ s.bucket }}</span>
            <span class="insights__list-bar"><span :style="{ width: barWidth(s.count, maxSalary) }"></span></span>
            <span class="insights__list-val">{{ s.count }}</span>
          </li>
        </ul>
        <p v-else class="insights__empty-mini">暂无薪资数据</p>
      </div>

      <div class="insights__card">
        <div class="insights__card-title">城 市 分 布</div>
        <ul v-if="sortedCities.length" class="insights__list">
          <li v-for="c in sortedCities" :key="c.city">
            <span class="insights__list-name">{{ c.city }}</span>
            <span class="insights__list-bar"><span :style="{ width: (c.share * 100) + '%' }"></span></span>
            <span class="insights__list-val">{{ Math.round(c.share * 100) }}%</span>
          </li>
        </ul>
        <p v-else class="insights__empty-mini">暂无城市数据</p>
      </div>

      <div class="insights__card">
        <div class="insights__card-title">AI 关 键 词 · TOP 5</div>
        <ul v-if="stats.ai_keywords_top?.length" class="insights__list">
          <li v-for="k in stats.ai_keywords_top" :key="k.keyword">
            <span class="insights__list-name">{{ k.keyword }}</span>
            <span class="insights__list-bar"><span :style="{ width: barWidth(k.count, maxKeyword) }"></span></span>
            <span class="insights__list-val">{{ k.count }}</span>
          </li>
        </ul>
        <p v-else class="insights__empty-mini">暂无 AI 关键词命中</p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { JobStatsResponse } from '~/app/lib/api/recruit'

const props = defineProps<{ stats: JobStatsResponse | null }>()

const sortedCities = computed(() => {
  if (!props.stats?.city_distribution) return []
  return Object.entries(props.stats.city_distribution)
    .map(([city, share]) => ({ city, share }))
    .sort((a, b) => b.share - a.share)
    .slice(0, 5)
})

const maxCompany = computed(() =>
  Math.max(1, ...(props.stats?.top_companies || []).map(c => c.count)))
const maxSalary = computed(() =>
  Math.max(1, ...(props.stats?.salary_distribution || []).map(s => s.count)))
const maxKeyword = computed(() =>
  Math.max(1, ...(props.stats?.ai_keywords_top || []).map(k => k.count)))

function barWidth(v: number, max: number) {
  return max > 0 ? Math.round((v / max) * 100) + '%' : '0%'
}
</script>

<style scoped>
.insights {
  border-top: 2px solid #1F3147;
  border-bottom: 1px solid #e5e5e5;
  padding: 1.75rem 0 1.5rem;
}
.insights__head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 1.5rem;
}
.insights__size {
  font-family: ui-monospace, monospace;
  font-size: 11px;
  color: #1F3147;
  letter-spacing: 0.08em;
}
.insights__size--muted { color: #8a8a8a; font-style: italic; }

.insights__empty {
  text-align: center;
  padding: 2.5rem 0;
}
.insights__empty p {
  font-family: ui-serif, serif;
  color: #6a6a6a;
  font-size: 14px;
  line-height: 1.9;
  margin-top: 1rem;
}

.insights__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1.5rem;
}
.insights__card {
  border: 1px solid #e5e5e5;
  padding: 1.25rem;
  background: #faf9f4;
}
.insights__card-title {
  font-family: ui-monospace, monospace;
  font-size: 11px;
  letter-spacing: 0.1em;
  color: #1F3147;
  text-transform: uppercase;
  margin-bottom: 1rem;
}
.insights__list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.insights__list li {
  display: grid;
  grid-template-columns: 6rem 1fr 3rem;
  align-items: center;
  gap: 0.5rem;
  font-size: 12.5px;
}
.insights__list-name { font-family: ui-serif, serif; color: #1F3147; }
.insights__list-bar {
  height: 5px;
  background: #f0eee6;
  position: relative;
}
.insights__list-bar span {
  position: absolute;
  inset: 0 auto 0 0;
  background: #1F3147;
}
.insights__list-val {
  font-family: ui-monospace, monospace;
  font-size: 11px;
  color: #6a6a6a;
  text-align: right;
}
.insights__empty-mini {
  font-family: ui-serif, serif;
  color: #8a8a8a;
  font-style: italic;
  font-size: 13px;
}
</style>