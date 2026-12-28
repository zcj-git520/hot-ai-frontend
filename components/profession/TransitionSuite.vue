<template>
  <section class="ts">
    <header class="ts__head">
      <span class="kicker kicker--ink">TRANSITION · 转型建议</span>
      <span class="ts__file">№ 02</span>
    </header>
    <hr class="rule" />

    <div v-if="advice" class="ts__body">
      <p v-if="advice.advice_summary" class="ts__summary">
        {{ advice.advice_summary }}
      </p>

      <div v-if="advice.recommended_skills && advice.recommended_skills.length" class="ts__row">
        <h3 class="ts__row-title">
          <span class="seal-square seal-square--tilt-l ts__row-seal ts__row-seal--ink">技</span>
          推 荐 技 能
        </h3>
        <ul class="ts__tags">
          <li v-for="s in advice.recommended_skills" :key="s" class="ts__tag">{{ s }}</li>
        </ul>
      </div>

      <div v-if="toolCards.length || (advice.recommended_tools && advice.recommended_tools.length)" class="ts__row">
        <h3 class="ts__row-title">
          <span class="seal-square seal-square--tilt-r ts__row-seal ts__row-seal--ink">具</span>
          推 荐 工 具
        </h3>
        <!-- 可点击工具卡（recommended_tool_cards）；为空时回落旧 recommended_tools 纯文本 -->
        <div v-if="toolCards.length" class="ts__tool-cards">
          <NuxtLink
            v-for="card in toolCards"
            :key="card.slug"
            :to="`/tools/${card.slug}`"
            class="ts__tool-card no-underline-on-hover"
          >
            <div class="ts__tool-top">
              <span class="ts__tool-icon" aria-hidden="true">{{ (card.icon || '').trim() || (card.name || '·').charAt(0) }}</span>
              <span class="ts__tool-name">{{ card.name }}</span>
              <span v-if="pricingLabel(card.pricing_model)" class="ts__tool-price">
                {{ pricingLabel(card.pricing_model) }}
              </span>
            </div>
            <p v-if="card.reason" class="ts__tool-reason">{{ card.reason }}</p>
            <div class="ts__tool-foot">
              <span class="ts__tool-rating">暂无评测</span>
              <span class="ts__tool-arrow">查看档案 →</span>
            </div>
          </NuxtLink>
        </div>
        <ul v-else class="ts__tags">
          <li v-for="s in advice.recommended_tools" :key="s" class="ts__tag ts__tag--tool">{{ s }}</li>
        </ul>
      </div>

      <div v-if="advice.transition_paths && advice.transition_paths.length" class="ts__row">
        <h3 class="ts__row-title">
          <span class="seal-square seal-square--tilt-l ts__row-seal ts__row-seal--vermillion">转</span>
          转 型 路 径
        </h3>
        <ol class="ts__paths">
          <li v-for="(s, idx) in advice.transition_paths" :key="s" class="ts__path">
            <span class="ts__path-num">{{ String(idx + 1).padStart(2, '0') }}</span>
            <span class="ts__path-label">{{ s }}</span>
          </li>
        </ol>
      </div>

      <hr class="rule-soft" />

      <div class="ts__cta">
        <button type="button" class="btn btn--ink btn--lg" @click="goLearning">
          开 始 学 习 路 径 <span class="arrow">→</span>
        </button>
        <button type="button" class="btn btn--ghost btn--lg" @click="goArticles">
          阅 读 相 关 资 讯 <span class="arrow">→</span>
        </button>
      </div>
    </div>

    <div v-else class="ts__empty">
      <span class="seal-square seal-square--tilt-l">空</span>
      <p class="font-serif italic mt-4">暂无转型建议。</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { PRICING_LABEL } from '~/app/lib/toolListState'

interface RecommendedToolCard {
  slug: string
  name: string
  icon?: string
  pricing_model?: string
  reason?: string
}

const props = defineProps<{
  // 职业 id 接口可能给 number 也可能给 string，调用方统一用 Number() 兜；这里允许缺省
  professionId?: number
  advice?: {
    transition_paths?: string[]
    recommended_skills?: string[]
    recommended_tools?: string[]
    recommended_tool_cards?: RecommendedToolCard[]
    related_articles?: number[]
    advice_summary?: string
  } | null
}>()

const toolCards = computed<RecommendedToolCard[]>(() => {
  const raw = props.advice?.recommended_tool_cards
  if (!Array.isArray(raw)) return []
  return raw.filter((c): c is RecommendedToolCard => !!c && typeof c === 'object' && !!c.slug && !!c.name)
})

function pricingLabel(model?: string): string {
  if (!model) return ''
  return (PRICING_LABEL as Record<string, string>)[model] || model
}

function goLearning() {
  if (typeof window !== 'undefined') {
    window.location.href = `/learning-paths?profession=${props.professionId ?? ''}`
  }
}
function goArticles() {
  if (typeof window !== 'undefined') {
    window.location.href = `/articles?profession=${props.professionId ?? ''}`
  }
}
</script>

<style scoped>
.ts {
  padding-block: clamp(2rem, 4vw, 3rem);
  font-family: 'Noto Serif SC', 'Source Serif 4', STSong, SimSun, serif;
  color: var(--ink);
}
.ts__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 1rem;
}
.ts__file {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--ink-mute);
  text-transform: uppercase;
}

.ts__body {
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
  margin-block: 1.5rem;
}

/* 导语 —— advice_summary（先说建议是什么，再列具体路径） */
.ts__summary {
  margin: 0;
  font-family: 'Noto Serif SC', serif;
  font-size: 15px;
  line-height: 1.9;
  color: var(--ink);
  padding-left: 1rem;
  border-left: 2px solid var(--vermillion);
}

.ts__row { display: flex; flex-direction: column; gap: 0.75rem; }
.ts__row-title {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin: 0;
  font-family: 'Noto Serif SC', serif;
  font-weight: 700;
  font-size: 15px;
  letter-spacing: 0.12em;
  color: var(--ink);
}
.ts__row-seal {
  font-size: 11px;
  padding: 0.3rem 0.55rem;
}
.ts__row-seal--ink       { background: var(--ink); }
.ts__row-seal--vermillion { background: var(--vermillion); }

.ts__tags {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.ts__tag {
  font-family: 'Noto Serif SC', serif;
  font-size: 13px;
  letter-spacing: 0.04em;
  padding: 0.4rem 0.85rem;
  border: 1px solid var(--ink);
  background: transparent;
  color: var(--ink);
  line-height: 1;
}
.ts__tag--tool { border-color: var(--ink); }

/* 推荐工具卡（recommended_tool_cards） */
.ts__tool-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 0.9rem;
}
.ts__tool-card {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  padding: 0.85rem 0.95rem;
  border: 1px solid var(--rule-soft);
  border-top: 2px solid var(--ink);
  border-radius: 3px;
  background: var(--paper-soft);
  color: var(--ink);
  transition: border-color 160ms ease, transform 160ms ease;
}
.ts__tool-card:hover {
  border-color: var(--ink);
  transform: translateY(-1px);
}
.ts__tool-top {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}
.ts__tool-icon {
  flex-shrink: 0;
  width: 1.85rem;
  height: 1.85rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--ink);
  font-size: 0.95rem;
  line-height: 1;
}
.ts__tool-name {
  font-family: 'Noto Serif SC', serif;
  font-weight: 700;
  font-size: 14px;
  letter-spacing: 0.03em;
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ts__tool-price {
  margin-left: auto;
  flex-shrink: 0;
  padding: 0.1rem 0.4rem;
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 10px;
  letter-spacing: 0.06em;
  border: 1px solid var(--rule-soft);
  border-radius: 2px;
  color: var(--ink-mute);
  white-space: nowrap;
}
.ts__tool-reason {
  margin: 0;
  font-family: 'Noto Serif SC', serif;
  font-size: 12.5px;
  line-height: 1.7;
  color: var(--ink-soft);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.ts__tool-foot {
  margin-top: auto;
  padding-top: 0.45rem;
  border-top: 1px dotted var(--rule-faint);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 10.5px;
  letter-spacing: 0.04em;
}
.ts__tool-rating { color: var(--ink-mute); }
.ts__tool-arrow { color: var(--vermillion); }

.ts__paths {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  border-top: 1px solid var(--rule-soft);
}
.ts__path {
  display: flex;
  align-items: baseline;
  gap: 1.25rem;
  padding: 0.85rem 0;
  border-bottom: 1px solid var(--rule-soft);
}
.ts__path-num {
  font-family: 'Noto Serif SC', serif;
  font-weight: 900;
  font-size: 1.25rem;
  color: var(--vermillion);
  letter-spacing: 0.04em;
  line-height: 1;
}
.ts__path-label {
  font-family: 'Noto Serif SC', serif;
  font-size: 14.5px;
  color: var(--ink);
  letter-spacing: 0.04em;
}

.ts__cta {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  padding-top: 0.5rem;
}

.ts__empty {
  text-align: center;
  padding-block: 3rem;
  color: var(--ink-mute);
}
</style>