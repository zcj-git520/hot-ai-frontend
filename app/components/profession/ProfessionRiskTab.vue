<template>
  <div class="prt">
    <div v-if="!profession" class="prt__empty">暂无风险数据</div>
    <template v-else>
      <!-- Pull quote -->
      <section v-if="impactSummary" class="prt__quote">
        <p class="pull-quote">{{ impactSummary }}</p>
      </section>
      <hr v-if="impactSummary" class="rule-soft" />

      <RiskSuite v-if="profession" :profession="profession" />

      <TransitionSuite
        v-if="profession && profession.transition_advice"
        :profession-id="Number(profession.id)"
        :advice="profession.transition_advice"
      />

      <div class="prt__grid">
        <!-- 主列 -->
        <div class="prt__main">
          <div class="kicker kicker--moss">壹 · 风 险 诊 断</div>
          <p class="prt__lede">{{ diagnosis }}</p>

          <hr class="rule-soft" />
          <div class="kicker kicker--moss">贰 · 时 间 窗 口</div>
          <div class="prt__timeline">
            <div v-for="(label, key) in timeline" :key="key" class="prt__timeline-row">
              <span class="prt__timeline-key">{{ key }}</span>
              <span class="prt__timeline-val">{{ label }}</span>
            </div>
            <div v-if="!hasTimeline" class="prt__empty-mini">暂无时间线数据</div>
          </div>

          <hr class="rule-soft" />
          <div class="kicker kicker--moss">叁 · 具 体 风 险 工 作 流</div>
          <ol v-if="riskItems.length" class="prt__list">
            <li v-for="(it, i) in riskItems" :key="i">{{ it }}</li>
          </ol>
          <div v-else class="prt__empty-mini">暂无具体工作流</div>
        </div>

        <!-- 侧栏 -->
        <aside class="prt__side">
          <div class="kicker kicker--ink">关 键 时 间 节 点</div>
          <ul v-if="timelineList.length" class="prt__side-list">
            <li v-for="(t, i) in timelineList" :key="i">· {{ t }}</li>
          </ul>
          <div v-else class="prt__empty-mini">暂无</div>

          <div class="kicker kicker--ink prt__side-kicker">推 荐 转 型 方 向</div>
          <ul v-if="transitionList.length" class="prt__side-list">
            <li v-for="(t, i) in transitionList" :key="i">· {{ t }}</li>
          </ul>
          <div v-else class="prt__empty-mini">暂无</div>
        </aside>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import RiskSuite from '~/components/profession/RiskSuite.vue'
import TransitionSuite from '~/components/profession/TransitionSuite.vue'

interface ProfessionLike {
  id?: number
  name?: string
  risk_level?: string
  risk_score?: number
  automation_rate?: number
  impact_analysis?: {
    impact_summary?: string
    impact_timeline?: Record<string, string>
    affected_tasks?: string[]
    safe_tasks?: string[]
    safe_skills?: string[]
  } | null
  risk_items?: string[]
  impact_timeline?: Record<string, string>
  transition_advice?: {
    transition_paths?: string[]
    recommended_skills?: string[]
    recommended_tools?: string[]
    /** 推荐工具卡（≥3，恒存在可 []）；缺省时组件回落旧 recommended_tools 纯文本 */
    recommended_tool_cards?: Array<{
      slug: string
      name: string
      icon?: string
      pricing_model?: string
      reason?: string
    }>
    related_articles?: number[]
    advice_summary?: string
    /** 早期字段 —— 当前接口不返回这两项，侧栏按 transition_paths → directions → recommendations 顺序兜底 */
    directions?: string[]
    recommendations?: string[]
  } | null
}

const props = defineProps<{ profession: ProfessionLike | null }>()

const impactSummary = computed(() => props.profession?.impact_analysis?.impact_summary ?? '')
const timeline = computed(() => {
  const raw = props.profession?.impact_analysis?.impact_timeline ?? props.profession?.impact_timeline ?? {}
  return raw && typeof raw === 'object' ? raw : {}
})
const hasTimeline = computed(() => Object.keys(timeline.value).length > 0)
const timelineList = computed(() => Object.values(timeline.value).filter(Boolean))
const diagnosis = computed(() => impactSummary.value || '请参考时间线与具体工作流。')

const riskItems = computed<string[]>(() => {
  const ri = props.profession?.risk_items
  if (Array.isArray(ri)) return ri
  return []
})

const transitionList = computed<string[]>(() => {
  const ta = props.profession?.transition_advice
  if (!ta) return []
  // 线上真实字段是 transition_paths；directions / recommendations 是早期字段，保留兜底
  if (Array.isArray(ta.transition_paths)) return ta.transition_paths
  if (Array.isArray(ta.directions)) return ta.directions
  if (Array.isArray(ta.recommendations)) return ta.recommendations
  return []
})
</script>

<style scoped>
.prt__empty { padding: 32px; text-align: center; color: var(--ink-mute, #7A6B5A); }
.prt__grid {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 32px;
  padding: 32px;
}
.prt__lede { font-size: 18px; line-height: 1.85; margin-top: 12px; font-family: 'Noto Serif SC', serif; }
.prt__quote { padding: 24px 32px; }
.prt__timeline { margin-top: 14px; font-size: 14px; line-height: 2; display: grid; gap: 6px; }
.prt__timeline-row { display: grid; grid-template-columns: 110px 1fr; gap: 12px; }
.prt__timeline-key { font-family: 'IBM Plex Mono', monospace; color: var(--ink-mute); font-size: 12px; }
.prt__list { padding-left: 20px; line-height: 1.9; font-family: 'Noto Serif SC', serif; }
.prt__side { border-left: 1px solid var(--rule-soft, #C9C0B0); padding-left: 24px; font-size: 13px; line-height: 1.8; }
.prt__side-kicker { margin-top: 24px; }
.prt__side-list {
  list-style: none;
  padding-left: 0;
}
.prt__side-list > * { font-family: 'Noto Serif SC', serif; }
.prt__empty-mini { color: var(--ink-mute, #7A6B5A); font-style: italic; }
hr.rule-soft { border: 0; border-top: 1px solid var(--rule-soft, #C9C0B0); margin: 24px 0; }
.prt .kicker { margin-bottom: 6px; }
.pull-quote {
  font-family: 'Noto Serif SC', serif;
  font-size: 18px;
  line-height: 1.85;
  font-weight: 400;
  color: inherit;
  border: 0;
  padding: 0;
  margin: 0;
  position: static;
  letter-spacing: normal;
}
.pull-quote::before, .pull-quote::after { content: none; }
@media (max-width: 960px) {
  .prt__grid { grid-template-columns: 1fr; }
  .prt__side { border-left: 0; padding-left: 0; border-top: 1px solid var(--rule-soft, #C9C0B0); padding-top: 24px; }
}
</style>
