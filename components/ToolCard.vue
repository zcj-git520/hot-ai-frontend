<template>
  <NuxtLink
    :to="`/tools/${tool.slug}`"
    class="group no-underline-on-hover block h-full border-t-2 border-ink pt-7"
  >
    <div class="h-full flex flex-col">
      <!-- 头部：icon + 名称 + 分类 -->
      <div class="flex items-start gap-3 mb-4">
        <span
          class="shrink-0 w-12 h-12 flex items-center justify-center border border-ink font-serif font-black text-vermillion text-[1.5rem] leading-none"
          aria-hidden="true"
        >
          {{ iconText }}
        </span>
        <div class="min-w-0">
          <h3 class="font-serif font-bold text-[18px] text-ink group-hover:text-vermillion transition-colors tracking-[0.04em] leading-tight">
            {{ tool.name }}
          </h3>
          <p
            v-if="tool.category_name"
            class="text-[11px] text-ink-mute font-mono tracking-[0.16em] uppercase mt-1"
          >
            {{ tool.category_name }}
          </p>
        </div>
      </div>

      <!-- 一句话描述（2 行截断） -->
      <p class="font-serif text-[14px] text-ink-soft leading-[1.85] mb-4 line-clamp-2 text-pretty">
        {{ tool.description }}
      </p>

      <!-- 价格模式 / 难度 / 评分区（P0 固定「暂无评测」，不展示假数） -->
      <div class="flex flex-wrap items-center gap-2 mb-3 text-[11px] font-mono tracking-[0.12em]">
        <span
          v-if="pricingLabel"
          class="inline-flex items-center px-1.5 py-0.5 border"
          :class="pricingClass"
        >
          {{ pricingLabel }}
        </span>
        <span
          v-if="difficultyLabel"
          class="inline-flex items-center px-1.5 py-0.5 border border-rule-soft text-ink-soft"
        >
          {{ difficultyLabel }}
        </span>
        <span class="text-ink-mute">暂无评测</span>
      </div>

      <!-- 标签（前 3 个） -->
      <div v-if="topTags.length" class="flex flex-wrap gap-1.5 mb-3">
        <span
          v-for="(tag, i) in topTags"
          :key="`${tag}-${i}`"
          class="inline-flex items-center px-1.5 py-0.5 border border-rule-faint bg-paper-soft font-serif text-[11.5px] text-ink-soft"
        >
          # {{ tag }}
        </span>
      </div>

      <!-- 适用职业（前 3 个，不足 3 个有多少显示多少） -->
      <div v-if="topProfessions.length" class="flex flex-wrap items-center gap-1.5 mb-4">
        <span class="font-mono text-[10.5px] tracking-[0.16em] text-ink-mute">适用</span>
        <span
          v-for="p in topProfessions"
          :key="p.id"
          class="inline-flex items-center px-1.5 py-0.5 border font-serif text-[11.5px]"
          :style="{ color: riskColor(p.risk_level), borderColor: riskColor(p.risk_level) }"
        >
          {{ p.name }}
        </span>
      </div>

      <!-- 底部：查看提示 + 收藏按钮 -->
      <div class="mt-auto pt-4 border-t border-rule-faint flex items-center justify-between gap-3">
        <span class="text-[11px] font-mono tracking-[0.16em] uppercase text-ink-mute">
          工具档案 <span class="text-vermillion">→</span>
        </span>
        <button
          type="button"
          class="inline-flex items-center gap-1 border px-2.5 py-1 font-serif text-[12px] tracking-[0.06em] transition-colors"
          :class="favorited
            ? 'border-vermillion bg-vermillion text-paper-soft'
            : 'border-rule-soft text-ink-soft hover:border-vermillion hover:text-vermillion'"
          :aria-pressed="favorited ? 'true' : 'false'"
          :aria-label="favorited ? `取消收藏 ${tool.name}` : `收藏 ${tool.name}`"
          @click.stop.prevent="onToggleFavorite"
        >
          {{ favorited ? '★ 已收藏' : '☆ 收藏' }}
        </button>
      </div>
    </div>
  </NuxtLink>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Tool, ProfessionChip } from '~/types/tool'
import { PRICING_LABEL, DIFFICULTY_LABEL } from '~/app/lib/toolListState'

const props = withDefaults(
  defineProps<{
    tool: Tool
    favorited?: boolean
  }>(),
  { favorited: false }
)

const emit = defineEmits<{
  (e: 'toggle-favorite', tool: Tool): void
}>()

/** 风险等级配色 —— 与 components/profession/RiskSuite.vue 的 RISK_META 一致 */
const RISK_COLOR: Record<string, string> = {
  extreme: '#B5202A',
  high: '#A87326',
  medium: '#1A1714',
  low: '#3F5D3A',
}

const iconText = computed(() => {
  const icon = (props.tool.icon || '').trim()
  if (icon) return icon
  return (props.tool.name || '').charAt(0) || '·'
})

const pricingLabel = computed(() => {
  const key = props.tool.pricing_model
  return key ? PRICING_LABEL[key] || key : ''
})

const pricingClass = computed(() => {
  switch (props.tool.pricing_model) {
    case 'free':
      return 'border-moss text-moss'
    case 'freemium':
      return 'border-indigo text-indigo'
    case 'paid':
      return 'border-vermillion text-vermillion'
    case 'opensource':
      return 'border-ink text-ink'
    default:
      return 'border-rule-soft text-ink-mute'
  }
})

const difficultyLabel = computed(() => {
  const key = props.tool.difficulty
  return key ? DIFFICULTY_LABEL[key] || key : ''
})

const topTags = computed(() => {
  const tags = Array.isArray(props.tool.tags) ? props.tool.tags : []
  return tags.filter((t) => !!t).slice(0, 3)
})

const topProfessions = computed<ProfessionChip[]>(() => {
  const chips = Array.isArray(props.tool.profession_chips) ? props.tool.profession_chips : []
  return chips.slice(0, 3)
})

const riskColor = (level?: string) => {
  return (level && RISK_COLOR[level]) || RISK_COLOR.medium
}

const onToggleFavorite = () => {
  emit('toggle-favorite', props.tool)
}
</script>

<style scoped>
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
