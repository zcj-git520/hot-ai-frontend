<template>
  <div class="flex-1 overflow-y-auto px-5 py-5">
    <!-- 正在读的内容：让「这条」有明确所指 -->
    <div
      v-if="context && context.title"
      class="mb-5 border-l-2 border-vermillion bg-paper-soft/50 py-2 pl-3 pr-3"
    >
      <div class="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-mute">
        正在读
      </div>
      <p class="mt-1 font-serif text-[13px] leading-[1.6] text-ink">{{ context.title }}</p>
      <p
        v-if="contextSummary"
        class="mt-1 font-serif text-[11.5px] leading-[1.6] text-ink-mute"
      >
        {{ contextSummary }}
      </p>
    </div>

    <!-- 空态：推荐问题可点（06C） -->
    <div v-if="!messages.length && !streaming" class="py-12 text-center">
      <div class="mx-auto mb-5 w-9 h-9 flex items-center justify-center border-2 border-vermillion text-vermillion font-serif text-[15px] leading-none">
        问
      </div>
      <p class="font-serif font-bold text-[15px] tracking-[0.08em] text-ink">问问顾问</p>
      <p class="mt-3 font-serif text-[13px] leading-[1.9] text-ink-mute">
        它查的是站内数据 —— 职业风险指数、资讯、工具库
      </p>
      <div class="mt-5 flex flex-wrap justify-center gap-2 max-w-[22rem] mx-auto">
        <button
          v-for="q in SUGGESTIONS"
          :key="q"
          type="button"
          class="border border-rule-soft bg-paper-soft px-3 py-1.5 font-serif text-[13px] text-ink-soft transition-colors hover:border-vermillion hover:text-vermillion-deep"
          @click="emit('send', q)"
        >
          {{ q }}
        </button>
      </div>
    </div>

    <!-- 消息 -->
    <template v-for="(m, i) in messages" :key="i">
      <!-- 07A：前情摘要分隔条 —— 在 messages[summaryUpto] 之前 -->
      <template v-if="i === summaryAt">
        <div class="my-5 flex items-center gap-3 font-mono text-[10px] tracking-[0.16em] text-ink-mute">
          <span class="h-px flex-1 border-t border-dashed border-rule-soft" />
          以上已压缩为前情摘要
          <span class="h-px flex-1 border-t border-dashed border-rule-soft" />
        </div>
        <div class="mb-6 border border-dashed border-rule-soft px-3 py-2 font-serif text-[12.5px] leading-[1.8] text-ink-mute">
          <span class="font-semibold text-ink-soft">【前情摘要】</span>{{ summary }}
        </div>
      </template>

      <div class="mb-7 last:mb-0">
        <!-- 问 -->
        <div v-if="m.role === 'user'" class="flex gap-2.5">
          <span class="shrink-0 mt-[3px] font-mono text-[10px] uppercase tracking-[0.2em] text-ink-mute">问</span>
          <p class="font-serif text-[14.5px] leading-[1.85] font-bold text-ink">{{ m.content }}</p>
        </div>

        <!-- 答：过程 → 结论 -->
        <template v-else>
          <!-- 过程：查了什么、用了什么参数、查到了什么 -->
          <div v-if="m.steps && m.steps.length" class="mt-4 border-l-2 border-vermillion/40 pl-3.5">
            <div class="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-mute">
              查阅过程
            </div>
            <ol class="mt-2 space-y-2">
              <li
                v-for="(s, si) in m.steps"
                :key="si"
                class="font-serif text-[12.5px] leading-[1.7] text-ink-mute"
              >
                <!-- 05B：子代理委派 → 折叠组（子代理内部步骤在 children 里） -->
                <details v-if="s.children && s.children.length" class="grp">
                  <summary class="flex cursor-pointer list-none items-baseline gap-1.5">
                    <span class="mr-1 font-mono text-[11px] text-vermillion">{{ si + 1 }}</span>
                    <span class="text-ink">{{ toolLabel(s.name) }}</span>
                    <span v-if="subagentLabel(s)" class="grp__agent">{{ subagentLabel(s) }}</span>
                    <span class="grp__cnt">{{ s.children.length }} 步</span>
                    <span class="grp__chev">⌄</span>
                  </summary>
                  <ol class="grp__body">
                    <li v-for="(c, ci) in s.children" :key="ci" class="font-serif text-[12px] leading-[1.7] text-ink-mute">
                      <span class="mr-2 font-mono text-[11px] text-vermillion">·</span>
                      <span class="text-ink">{{ toolLabel(c.name) }}</span>
                      <span v-if="c.args_text" class="ml-1.5 font-mono text-[11px] text-ink-mute/80">{{ c.args_text }}</span>
                      <span v-if="c.summary" class="block ml-5 mt-0.5 text-ink-mute/85">→ {{ c.summary }}</span>
                    </li>
                  </ol>
                </details>

                <template v-else>
                  <span class="mr-2 font-mono text-[11px] text-vermillion">{{ si + 1 }}</span>
                  <span class="text-ink">{{ toolLabel(s.name) }}</span>
                  <span v-if="s.args_text" class="ml-1.5 font-mono text-[11px] text-ink-mute/80">{{ s.args_text }}</span>
                  <span v-if="s.summary" class="block ml-5 mt-0.5 text-ink-mute/85">→ {{ s.summary }}</span>
                </template>
              </li>
            </ol>
          </div>

          <hr class="rule-soft my-4" />

          <!-- 结论 -->
          <div class="flex gap-2.5">
            <span class="shrink-0 mt-[3px] font-mono text-[10px] uppercase tracking-[0.2em] text-vermillion">结论</span>
            <div class="min-w-0 flex-1">
              <p class="font-serif text-[14.5px] leading-[1.95] text-ink whitespace-pre-wrap">{{ m.content }}</p>
              <!-- 04C：harness 降级 → 这条回答来自旧内核 -->
              <p v-if="degraded" class="mt-1 font-mono text-[10px] tracking-[0.12em] text-ink-faint">备用引擎 · 非新内核</p>
            </div>
          </div>

          <!-- T21：助手查到的工具卡片（steps[].tools / children[].tools，按 slug 去重） -->
          <template v-if="messageTools(m.steps).length">
            <div class="mt-4 border-t border-rule-soft pt-3">
              <div class="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-mute">相关工具</div>
              <div class="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <NuxtLink
                  v-for="t in messageTools(m.steps)"
                  :key="t.slug"
                  :to="`/tools/${t.slug}`"
                  class="tool-card flex items-start gap-2.5 border border-rule-soft bg-paper-soft px-3 py-2 transition-colors hover:border-vermillion"
                >
                  <span class="shrink-0 mt-[1px] text-[16px] leading-none">{{ t.icon || '🔧' }}</span>
                  <span class="min-w-0">
                    <span class="block font-serif text-[13px] font-bold leading-snug text-ink">{{ t.name || t.slug }}</span>
                    <span v-if="t.description" class="mt-0.5 block font-serif text-[11.5px] leading-[1.6] text-ink-mute">{{ t.description }}</span>
                  </span>
                </NuxtLink>
              </div>
            </div>
          </template>
        </template>
      </div>
    </template>

    <!-- 摘要覆盖了全部消息（水位线 ≥ 条数）→ 分隔条放在最后 -->
    <template v-if="summary && summaryAt >= messages.length">
      <div class="my-5 flex items-center gap-3 font-mono text-[10px] tracking-[0.16em] text-ink-mute">
        <span class="h-px flex-1 border-t border-dashed border-rule-soft" />
        以上已压缩为前情摘要
        <span class="h-px flex-1 border-t border-dashed border-rule-soft" />
      </div>
      <div class="mb-6 border border-dashed border-rule-soft px-3 py-2 font-serif text-[12.5px] leading-[1.8] text-ink-mute">
        <span class="font-semibold text-ink-soft">【前情摘要】</span>{{ summary }}
      </div>
    </template>

    <!-- 正在生成 -->
    <div v-if="streaming" class="mb-7">
      <!-- 实时过程 -->
      <div v-if="liveSteps.length" class="border-l-2 border-vermillion/40 pl-3.5">
        <div class="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-mute">查阅过程</div>
        <ol class="mt-2 space-y-2">
          <li
            v-for="(s, si) in liveSteps"
            :key="si"
            class="font-serif text-[12.5px] leading-[1.7] text-ink-mute"
          >
            <span class="mr-2 font-mono text-[11px] text-vermillion">{{ si + 1 }}</span>
            <span class="text-ink">{{ toolLabel(s.name) }}</span>
            <span v-if="s.args_text" class="ml-1.5 font-mono text-[11px] text-ink-mute/80">{{ s.args_text }}</span>
            <span v-if="s.summary" class="block ml-5 mt-0.5 text-ink-mute/85">→ {{ s.summary }}</span>
          </li>
        </ol>
      </div>

      <hr class="rule-soft my-4" />

      <!-- 实时结论 -->
      <div class="flex gap-2.5">
        <span class="shrink-0 mt-[3px] font-mono text-[10px] uppercase tracking-[0.2em] text-vermillion">结论</span>
        <div class="min-w-0 flex-1">
          <p class="font-serif text-[14.5px] leading-[1.95] text-ink whitespace-pre-wrap">{{ streamingText }}</p>
          <span v-if="!streamingText" class="inline-block w-2 h-4 bg-vermillion/60 align-middle animate-pulse" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  toolLabel,
  type AssistantContext,
  type AssistantMessage,
  type AssistantStep,
  type AssistantToolCard
} from '~/composables/useAssistant'

/**
 * 汇总一条回答里所有步骤（含子代理 children）的工具卡片，按 slug 去重。
 * 旧消息 / 旧帧没有 tools 键 → 返回空数组，不渲染卡片区。
 */
function messageTools(steps?: AssistantStep[]): AssistantToolCard[] {
  if (!Array.isArray(steps) || !steps.length) return []
  const seen = new Set<string>()
  const out: AssistantToolCard[] = []
  const visit = (s: AssistantStep) => {
    if (!s) return
    if (Array.isArray(s.tools)) {
      for (const t of s.tools) {
        if (!t || !t.slug || seen.has(t.slug)) continue
        seen.add(t.slug)
        out.push(t)
      }
    }
    if (Array.isArray(s.children)) s.children.forEach(visit)
  }
  steps.forEach(visit)
  return out
}

const SUGGESTIONS = [
  '交互设计师这个岗位危险吗？',
  '学 AI 产品经理要多久？先学哪门？',
  '最近有什么值得看的 AI 资讯？'
]

/** 子代理的显示名（task 那一步的 args.subagent_type） */
const SUBAGENT_LABELS: Record<string, string> = {
  'profession-analyst': '职业分析师',
  'learning-planner': '学习规划师',
  'general-purpose': '通用子代理'
}

function subagentLabel(s: AssistantStep): string {
  const t = s.args?.subagent_type
  if (!t) return ''
  return SUBAGENT_LABELS[String(t)] || String(t)
}

const props = defineProps<{
  messages: AssistantMessage[]
  streaming: boolean
  streamingText: string
  liveSteps: AssistantStep[]
  context?: AssistantContext | null
  /** 04C：harness 降级（旧内核在答） */
  degraded?: boolean
  /** 07A：前情摘要 + 水位线（覆盖到第几条消息） */
  summary?: string
  summaryUpto?: number
}>()

const emit = defineEmits<{ (e: 'send', text: string): void }>()

/** 摘要分隔条插在 messages[summaryAt] 之前（水位线大于条数时就放最后） */
const summaryAt = computed(() => {
  if (!props.summary || !props.summaryUpto) return -1
  return Math.min(props.summaryUpto, props.messages.length)
})

/** 上下文摘要：一行说明这篇是什么，AI 速读 + 影响的职业 */
const contextSummary = computed(() => {
  const c = props.context
  if (!c) return ''
  const parts: string[] = []
  if (c.depth_level) {
    const labels: Record<string, string> = {
      surface: '表层快讯',
      technical: '技术解析',
      research: '研究级'
    }
    if (labels[c.depth_level]) parts.push(labels[c.depth_level])
  }
  if (c.profession_impacts?.length) {
    parts.push(
      '影响 ' +
        c.profession_impacts
          .slice(0, 3)
          .map((i) => i.profession)
          .join(' · ')
    )
  }
  return parts.join(' · ')
})
</script>

<style scoped>
.grp { width: 100%; }
.grp__agent {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 10px;
  border: 1px solid var(--rule-soft, #C8BBA0);
  padding: 0 5px;
  color: var(--ink-mute, #6B6155);
}
.grp__cnt { font-size: 11.5px; color: var(--ink-mute, #6B6155); }
.grp__chev { margin-left: auto; font-family: 'IBM Plex Mono', monospace; font-size: 11px; }
.grp[open] .grp__chev { transform: rotate(180deg); }
.grp__body {
  margin: 4px 0 0 1.4em;
  padding-left: 12px;
  border-left: 2px solid var(--rule-soft, #C8BBA0);
  list-style: none;
}
</style>
