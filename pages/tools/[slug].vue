<template>
  <div class="broadsheet">

    <!-- 面包屑 -->
    <nav
      class="pt-8 pb-3 text-[11px] font-mono tracking-[0.18em] uppercase text-ink-mute flex items-center gap-2 flex-wrap"
      aria-label="面包屑"
    >
      <NuxtLink to="/" class="underline-draw">头版</NuxtLink>
      <span class="text-vermillion">·</span>
      <NuxtLink to="/tools" class="underline-draw">卷四 · 工具</NuxtLink>
      <span class="text-vermillion">·</span>
      <span class="text-ink truncate max-w-[28rem]">{{ tool?.name || '工具详情' }}</span>
    </nav>

    <hr class="rule-soft" />

    <!-- 加载状态 -->
    <div v-if="loading" class="py-24 text-center" aria-busy="true">
      <span class="seal-square seal-square--tilt-l">载</span>
      <p class="mt-5 font-serif italic text-ink-mute">正在调阅工具档案…</p>
    </div>

    <!-- 404 / 下线：友好空态，不显示旧内容 -->
    <div v-else-if="notFound" class="py-24 text-center" data-testid="tool-not-found">
      <span class="seal-square seal-square--tilt-r">无</span>
      <h2 class="headline headline--md mt-7 text-balance">该工具已不在卷中</h2>
      <p class="font-serif text-[15px] text-ink-mute mt-4 max-w-[28rem] mx-auto text-pretty">
        该工具可能不存在或已下线——这条工具档案可能已被合并、调整，或链接已失效。你可以回到工具库看看其他工具。
      </p>
      <div class="mt-9">
        <NuxtLink to="/tools" class="btn btn--ink">
          查看工具库
          <span class="arrow">→</span>
        </NuxtLink>
      </div>
    </div>

    <!-- 网络 / 服务错误：可重试 -->
    <div v-else-if="error" class="py-24 text-center" data-testid="tool-error">
      <span class="seal-square seal-square--tilt-r">错</span>
      <p class="mt-5 font-serif italic text-ink-mute">{{ error }}</p>
      <button type="button" class="btn btn--ghost mt-6" @click="fetchTool">重试</button>
    </div>

    <!-- ============================================================
         工具详情
         ============================================================ -->
    <div v-else-if="tool" class="pt-10 pb-16">

      <!-- ① 头部 -->
      <header data-testid="tool-header" class="detail-head anim-rise">
        <div class="detail-head__main">
          <div class="flex items-center gap-3 flex-wrap mb-5">
            <span class="seal-square seal-square--tilt-l">工具</span>
            <span class="kicker kicker--indigo">TOOL DOSSIER</span>
            <span v-if="tool.category_name" class="kicker kicker--ink">{{ tool.category_name }}</span>
            <span v-if="difficultyLabel(tool.difficulty)" class="kicker kicker--mute">
              难度 · {{ difficultyLabel(tool.difficulty) }}
            </span>
          </div>

          <div class="flex items-start gap-4">
            <span class="detail-icon" aria-hidden="true">{{ iconText }}</span>
            <h1 class="headline headline--lg text-balance">{{ tool.name }}</h1>
          </div>

          <p class="deck mt-5 max-w-[40rem] text-pretty">{{ tool.description }}</p>

          <div class="mt-4 flex flex-wrap items-center gap-2">
            <span v-if="pricingModelLabel(tool.pricing_model)" class="detail-badge">
              {{ pricingModelLabel(tool.pricing_model) }}
            </span>
            <span v-for="tag in toolTags" :key="tag" class="detail-tag"># {{ tag }}</span>
          </div>

          <div class="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              class="btn btn--ghost"
              :class="{ 'is-favorited': favorited }"
              :aria-pressed="favorited ? 'true' : 'false'"
              @click="handleToggleFavorite"
            >
              {{ favorited ? '★ 已收藏' : '☆ 收藏' }}
            </button>
            <a
              v-if="tool.official_url"
              :href="tool.official_url"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn--cinnabar"
            >
              访问官网
              <span class="arrow">→</span>
            </a>
            <a
              v-if="tool.documentation_url"
              :href="tool.documentation_url"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn--ghost"
            >
              查看文档
            </a>
          </div>

          <!-- 未登录点收藏 → 登录引导 -->
          <div
            v-if="showLoginHint"
            class="mt-4 border border-vermillion/60 bg-paper-soft px-4 py-3 flex flex-wrap items-center gap-3"
            role="status"
          >
            <span class="font-serif text-[13px] text-ink">请先登录，再收藏到我的工具箱</span>
            <NuxtLink to="/login" class="btn btn--cinnabar btn--sm">
              去登录 <span class="arrow">→</span>
            </NuxtLink>
            <button
              type="button"
              class="ml-auto font-serif text-[12px] text-ink-mute underline-draw"
              @click="showLoginHint = false"
            >
              关闭
            </button>
          </div>
        </div>

        <aside class="detail-head__aside">
          <span class="kicker kicker--ink">评 分</span>
          <div class="rating-placeholder">暂无评测</div>
          <p class="detail-note">评测功能 P1 上线</p>

          <hr class="rule-soft my-5" />

          <span class="kicker kicker--ink">价 格 模 式</span>
          <p class="mt-2 font-serif font-bold text-[15px] text-ink">
            {{ pricingModelLabel(tool.pricing_model) || '—' }}
          </p>

          <hr class="rule-soft my-5" />

          <dl class="detail-facts">
            <div><dt>分 类</dt><dd>{{ tool.category_name || '未分类' }}</dd></div>
            <div><dt>难 度</dt><dd>{{ difficultyLabel(tool.difficulty) || '—' }}</dd></div>
            <div><dt>收 录 日</dt><dd>{{ formatToolDate(tool.created_at) }}</dd></div>
          </dl>
        </aside>
      </header>

      <hr class="rule" />

      <!-- ② 概览 -->
      <section data-testid="tool-overview" class="py-10">
        <div class="section-kicker">01 · 概览</div>
        <h2 class="section-title">它是什么，适不适合我</h2>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 mt-6">
          <div class="lg:col-span-7 space-y-7">
            <div>
              <h3 class="sub-title">介绍</h3>
              <p class="font-serif text-[15px] leading-[1.9] text-ink-soft text-pretty">
                {{ tool.description }}
              </p>
            </div>

            <!-- 适用场景 -->
            <div v-if="useCases.length">
              <h3 class="sub-title">适用场景</h3>
              <div class="flex flex-wrap gap-2">
                <span
                  v-for="uc in useCases"
                  :key="uc"
                  class="px-3 py-1.5 text-[13px] font-serif border border-ink text-ink"
                >
                  {{ uc }}
                </span>
              </div>
            </div>

            <!-- 价格明细：pricing JSON → 可读方案；空/非法 JSON 不显示该小节 -->
            <div v-if="pricingPlans.length">
              <h3 class="sub-title">价格明细</h3>
              <div class="price-table-wrap">
                <table class="price-table">
                  <thead>
                    <tr>
                      <th>方案</th>
                      <th>价格</th>
                      <th>包含</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="plan in pricingPlans" :key="plan.key">
                      <td>
                        <span class="font-serif font-bold text-[13.5px] text-ink">{{ plan.label }}</span>
                        <span v-if="plan.available === false" class="price-flag price-flag--off">暂不可用</span>
                        <span v-if="plan.limit" class="price-limit">{{ plan.limit }}</span>
                        <span v-if="plan.trial" class="price-limit">试用：{{ plan.trial }}</span>
                      </td>
                      <td class="font-mono text-[12.5px] text-ink-soft whitespace-nowrap">
                        {{ plan.price || '—' }}
                      </td>
                      <td>
                        <ul v-if="plan.features.length" class="price-features">
                          <li v-for="(feature, i) in plan.features" :key="i">{{ feature }}</li>
                        </ul>
                        <span v-else class="text-ink-faint">—</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p
                v-if="tool.pricing_description"
                class="mt-3 font-serif text-[13.5px] text-ink-mute leading-[1.8]"
              >
                {{ tool.pricing_description }}
              </p>
            </div>
          </div>

          <aside class="lg:col-span-5 space-y-8">
            <!-- 适合谁（适用职业，全量 chips → /professions/:id） -->
            <div>
              <h3 class="sub-title">适合谁</h3>
              <div v-if="relatedProfessions.length" class="flex flex-wrap gap-2">
                <NuxtLink
                  v-for="p in relatedProfessions"
                  :key="p.id"
                  :to="`/professions/${p.id}`"
                  class="prof-chip no-underline-on-hover"
                  :style="{ color: riskColor(p.risk_level), borderColor: riskColor(p.risk_level) }"
                >
                  <span class="font-serif font-bold text-[13px]">{{ p.name }}</span>
                  <span class="prof-chip__risk">风险{{ riskLabel(p.risk_level) }}</span>
                </NuxtLink>
              </div>
              <p v-else class="empty-text">暂无适用职业</p>
            </div>

            <!-- 基本信息 -->
            <div>
              <h3 class="sub-title">基本信息</h3>
              <dl class="detail-facts">
                <div><dt>分 类</dt><dd>{{ tool.category_name || '未分类' }}</dd></div>
                <div><dt>难 度</dt><dd>{{ difficultyLabel(tool.difficulty) || '—' }}</dd></div>
                <div><dt>收 录 日</dt><dd>{{ formatToolDate(tool.created_at) }}</dd></div>
              </dl>
            </div>
          </aside>
        </div>
      </section>

      <hr class="rule-soft" />

      <!-- ③ 怎么用（D1 用法卡：懒加载 + 骨架屏 + 降级） -->
      <section data-testid="tool-usage" class="py-10">
        <div class="section-kicker">02 · 怎么用</div>
        <h2 class="section-title">{{ usageHeading }}</h2>

        <div class="usage-card">
          <!-- 骨架屏（首屏渲染后异步加载，不阻塞其它区块） -->
          <div
            v-if="usageStatus === 'idle' || usageStatus === 'loading'"
            class="usage-skeleton"
            data-testid="tool-usage-skeleton"
            aria-busy="true"
          >
            <div class="usage-skeleton__line">
              <div class="skel-block skel-w-24"></div>
              <div class="skel-block skel-w-16"></div>
            </div>
            <div class="skel-block skel-w-90"></div>
            <div class="skel-block skel-w-80"></div>
            <div class="skel-block skel-w-85"></div>
            <div class="usage-skeleton__prompt">
              <div class="skel-block skel-w-24"></div>
              <div class="skel-block skel-w-95"></div>
            </div>
            <span class="sr-only">AI 用法加载中…</span>
          </div>

          <template v-else>
            <div class="usage-card__head">
              <span class="font-serif font-bold text-[14px] tracking-[0.06em]">AI 用法卡</span>
              <span v-if="usageBadge" class="usage-badge usage-badge--profession">{{ usageBadge }}</span>
              <span
                v-if="isDegraded"
                class="usage-badge usage-badge--degraded"
                data-testid="tool-usage-degraded"
              >
                {{ USAGE_DEGRADED_NOTICE }}
              </span>
            </div>

            <div class="usage-card__body">
              <ol v-if="displayTips.length" class="usage-tips">
                <li v-for="(tip, i) in displayTips" :key="i">{{ tip }}</li>
              </ol>

              <div v-if="displayStarterPrompt" class="starter-box">
                <span class="kicker kicker--ink">起 手 提 示 词</span>
                <p class="starter-prompt">{{ displayStarterPrompt }}</p>
                <button
                  type="button"
                  class="btn btn--ghost btn--sm"
                  @click="copyPrompt(displayStarterPrompt)"
                >
                  复制
                </button>
              </div>

              <div v-if="usageStatus === 'static'" class="mt-4">
                <button type="button" class="btn btn--ghost btn--sm" @click="retryUsage">
                  重试
                </button>
              </div>
            </div>
          </template>
        </div>
      </section>

      <hr class="rule-soft" />

      <!-- ④ 评测（P0 仅占位，不展示假数、无写评测入口） -->
      <section data-testid="tool-reviews" class="py-10">
        <div class="section-kicker">03 · 评测</div>
        <h2 class="section-title">真实用户怎么说</h2>
        <div class="reviews-placeholder">
          <div class="reviews-placeholder__big">暂无评测</div>
          <p class="detail-note">评测功能 P1 上线</p>
        </div>
      </section>

      <hr class="rule-soft" />

      <!-- ⑤ 相关（全部来自详情接口，不再额外发请求） -->
      <section data-testid="tool-related" class="py-10">
        <div class="section-kicker">04 · 相关</div>
        <h2 class="section-title">从这里继续</h2>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-10 mt-6">
          <div class="space-y-8">
            <!-- 相关资讯 -->
            <div>
              <h3 class="sub-title">相关资讯</h3>
              <ul v-if="relatedArticles.length" class="link-list">
                <li v-for="article in relatedArticles" :key="article.id">
                  <NuxtLink :to="`/articles/${article.id}`" class="link-list__title">
                    {{ article.title }}
                  </NuxtLink>
                  <span class="link-list__meta">
                    {{ article.source_name || '—' }} · {{ formatToolDate(article.published_at) }}
                  </span>
                </li>
              </ul>
              <p v-else class="empty-text">暂无相关资讯</p>
            </div>

            <!-- 相关学习 -->
            <div>
              <h3 class="sub-title">相关学习</h3>
              <template v-if="relatedPaths.length || relatedChapters.length">
                <ul v-if="relatedPaths.length" class="link-list">
                  <li v-for="path in relatedPaths" :key="`path-${path.id}`">
                    <NuxtLink :to="`/learning-paths/${path.id}`" class="link-list__title">
                      路径 · {{ path.title }}
                    </NuxtLink>
                    <span v-if="path.note" class="link-list__meta">{{ path.note }}</span>
                  </li>
                </ul>
                <ul v-if="relatedChapters.length" class="link-list">
                  <li v-for="chapter in relatedChapters" :key="`chapter-${chapter.id}`">
                    <NuxtLink
                      :to="`/learning-paths/${chapter.path_id}/chapters/${chapter.id}`"
                      class="link-list__title"
                    >
                      {{ chapter.path_title || `路径 #${chapter.path_id}` }} · {{ chapter.title }}
                    </NuxtLink>
                    <span v-if="chapter.note" class="link-list__meta">{{ chapter.note }}</span>
                  </li>
                </ul>
              </template>
              <p v-else class="empty-text">暂无相关学习内容</p>
            </div>
          </div>

          <!-- 适用职业（全量） -->
          <div>
            <h3 class="sub-title">适用职业</h3>
            <div v-if="relatedProfessions.length" class="flex flex-wrap gap-2">
              <NuxtLink
                v-for="p in relatedProfessions"
                :key="p.id"
                :to="`/professions/${p.id}`"
                class="prof-chip no-underline-on-hover"
                :style="{ color: riskColor(p.risk_level), borderColor: riskColor(p.risk_level) }"
              >
                <span class="font-serif font-bold text-[13px]">{{ p.name }}</span>
                <span class="prof-chip__risk">风险{{ riskLabel(p.risk_level) }}</span>
                <span v-if="p.scene_label" class="prof-chip__scene">{{ p.scene_label }}</span>
              </NuxtLink>
            </div>
            <p v-else class="empty-text">暂无适用职业</p>
          </div>
        </div>

        <!-- 相关工具（仅 tool_relations，无同分类伪关联） -->
        <div class="mt-10">
          <h3 class="sub-title">相关工具</h3>
          <div
            v-if="relatedTools.length"
            class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8"
          >
            <NuxtLink
              v-for="rt in relatedTools"
              :key="rt.id"
              :to="`/tools/${rt.slug}`"
              class="rel-tool-card group no-underline-on-hover"
            >
              <div class="flex items-center gap-2.5">
                <span class="rel-tool-icon" aria-hidden="true">{{ (rt.icon || '').trim() || (rt.name || '·').charAt(0) }}</span>
                <h4 class="font-serif font-bold text-[15.5px] text-ink group-hover:text-vermillion transition-colors">
                  {{ rt.name }}
                </h4>
                <span class="rel-type">{{ formatRelationType(rt.relation_type) }}</span>
              </div>
              <p class="font-serif text-[13px] leading-[1.8] text-ink-soft line-clamp-2 text-pretty">
                {{ rt.description }}
              </p>
              <p v-if="rt.note" class="rel-tool-note">{{ rt.note }}</p>
              <div class="rel-tool-meta">
                <span v-if="pricingModelLabel(rt.pricing_model)">{{ pricingModelLabel(rt.pricing_model) }}</span>
                <span class="ml-auto text-vermillion">查看档案 →</span>
              </div>
            </NuxtLink>
          </div>
          <p v-else class="empty-text">暂无相关工具</p>
        </div>
      </section>

      <hr class="rule" />

      <!-- ⑥ 问 AI -->
      <section class="ask-ai-bar" data-testid="tool-ask-ai">
        <div>
          <div class="font-serif font-bold text-[16px] text-ink">还有疑问？问 AI</div>
          <p class="mt-1 text-[12px] font-mono tracking-[0.1em] text-ink-mute">
            已带入当前工具上下文 · 正在读：{{ tool.name }}
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <NuxtLink to="/tools" class="btn btn--ghost">返回工具库</NuxtLink>
          <button type="button" class="btn btn--cinnabar" @click="askAi">
            问 AI
            <span class="arrow" aria-hidden="true">→</span>
          </button>
        </div>
      </section>
    </div>

  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { aiApi, toolApi } from '~/app/lib/api'
import { useAssistant } from '~/composables/useAssistant'
import { useToast } from '~/composables/useToast'
import { useToolFavorites } from '~/composables/useToolFavorites'
import type {
  ProfessionChip,
  RelatedArticle,
  RelatedChapter,
  RelatedPath,
  RelatedTool,
  Tool,
  ToolUsageData,
} from '~/types/tool'
import {
  STATIC_USAGE_GUIDE,
  USAGE_DEGRADED_NOTICE,
  buildToolContext,
  buildToolUsageTitle,
  difficultyLabel,
  ensureArray,
  formatRelationType,
  formatToolDate,
  isNotFoundError,
  parsePricing,
  pricingModelLabel,
  riskColor,
  riskLabel,
} from '~/app/lib/toolDetailState'

definePageMeta({ layout: 'default' })

const route = useRoute()
const { setContext, open: assistantOpen } = useAssistant()
const { toastSuccess, toastError, toastInfo } = useToast()
const fav = useToolFavorites()

const slug = computed(() => {
  const raw = route.params.slug
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === 'string' ? value : ''
})

const tool = ref<Tool | null>(null)
const loading = ref(true)
const error = ref('')
const notFound = ref(false)
const showLoginHint = ref(false)

// ---------------------------------------------------------------------------
// 派生数据（关联数组可能缺失 → 一律按空数组处理，走空态）
// ---------------------------------------------------------------------------
const iconText = computed(() => {
  const t = tool.value
  if (!t) return '·'
  return (t.icon || '').trim() || (t.name || '').charAt(0) || '·'
})
const toolTags = computed(() => ensureArray<string>(tool.value?.tags).filter(Boolean))
const useCases = computed(() => ensureArray<string>(tool.value?.use_cases).filter(Boolean))
const pricingPlans = computed(() => parsePricing(tool.value?.pricing))

const relatedProfessions = computed<ProfessionChip[]>(() =>
  ensureArray<ProfessionChip>(tool.value?.related_professions)
)
const relatedArticles = computed<RelatedArticle[]>(() =>
  ensureArray<RelatedArticle>(tool.value?.related_articles)
)
const relatedPaths = computed<RelatedPath[]>(() => ensureArray<RelatedPath>(tool.value?.related_paths))
const relatedChapters = computed<RelatedChapter[]>(() =>
  ensureArray<RelatedChapter>(tool.value?.related_chapters)
)
const relatedTools = computed<RelatedTool[]>(() => ensureArray<RelatedTool>(tool.value?.related_tools))

const favorited = computed(() => (tool.value ? fav.isFavorited(tool.value.id) : false))

// ---------------------------------------------------------------------------
// 详情加载
// ---------------------------------------------------------------------------
let detailSeq = 0

const fetchTool = async () => {
  const currentSlug = slug.value
  const seq = ++detailSeq
  resetUsage()
  error.value = ''
  notFound.value = false
  showLoginHint.value = false
  tool.value = null

  if (!currentSlug) {
    notFound.value = true
    loading.value = false
    return
  }

  loading.value = true
  try {
    const res: any = await toolApi.getById(currentSlug)
    if (seq !== detailSeq) return
    const payload =
      res && typeof res === 'object' && ('id' in res || 'slug' in res) ? res : res?.data
    if (!payload || (!payload.id && !payload.slug)) {
      notFound.value = true
      return
    }

    tool.value = payload as Tool
    // 助手上下文（问 AI / 顶部「正在读：{工具名}」）
    setContext(buildToolContext(tool.value))
    // is_favorited 是收藏态权威来源（匿名无该键 → 不动本地态）
    fav.syncFromTools([tool.value])

    // 先让首屏（头部 / 概览 / 相关）渲染出来，再懒加载 D1 用法卡
    loading.value = false
    await nextTick()
    if (seq !== detailSeq) return
    scheduleUsage(tool.value.slug || currentSlug)
  } catch (err: any) {
    if (seq !== detailSeq) return
    tool.value = null
    if (isNotFoundError(err)) {
      notFound.value = true
    } else {
      error.value = '获取工具详情失败，请稍后重试'
    }
  } finally {
    if (seq === detailSeq) loading.value = false
  }
}

// ---------------------------------------------------------------------------
// D1 用法卡：懒加载 + 骨架屏 + fallback / 静态引导
// ---------------------------------------------------------------------------
type UsageStatus = 'idle' | 'loading' | 'success' | 'fallback' | 'static'

const usageStatus = ref<UsageStatus>('idle')
const usage = ref<ToolUsageData | null>(null)
let usageSeq = 0
let usageTimer: ReturnType<typeof setTimeout> | null = null

const resetUsage = () => {
  usageSeq++
  if (usageTimer) {
    clearTimeout(usageTimer)
    usageTimer = null
  }
  usageStatus.value = 'idle'
  usage.value = null
}

const loadUsage = async (toolSlug: string) => {
  if (!toolSlug) return
  const seq = ++usageSeq
  usageStatus.value = 'loading'
  usage.value = null
  try {
    const res: any = await aiApi.toolUsage(toolSlug)
    if (seq !== usageSeq) return
    const payload =
      res && typeof res === 'object' && ('tips' in res || 'starter_prompt' in res)
        ? res
        : res?.data
    const tips: string[] = Array.isArray(payload?.tips)
      ? payload.tips
          .map((t: any) => (typeof t === 'string' ? t.trim() : ''))
          .filter(Boolean)
      : []
    const starterPrompt = typeof payload?.starter_prompt === 'string' ? payload.starter_prompt : ''
    const source = payload?.source === 'fallback' ? 'fallback' : 'ai'
    const profession =
      typeof payload?.profession === 'string' && payload.profession.trim()
        ? payload.profession.trim()
        : null

    if (!tips.length && !starterPrompt.trim()) {
      usage.value = null
      usageStatus.value = 'static'
      return
    }

    usage.value = {
      profession,
      tips,
      starter_prompt: starterPrompt,
      source,
      cached: !!payload?.cached,
    }
    usageStatus.value = source === 'fallback' ? 'fallback' : 'success'
  } catch {
    if (seq !== usageSeq) return
    usage.value = null
    usageStatus.value = 'static'
  }
}

const scheduleUsage = (toolSlug: string) => {
  if (usageTimer) clearTimeout(usageTimer)
  usageTimer = setTimeout(() => {
    usageTimer = null
    void loadUsage(toolSlug)
  }, 0)
}

const retryUsage = () => {
  if (!tool.value) return
  void loadUsage(tool.value.slug || slug.value)
}

const usageTitle = computed(() => {
  if (usageStatus.value === 'static') return buildToolUsageTitle(null)
  return buildToolUsageTitle(usage.value?.profession ?? null)
})
const usageHeading = computed(() => {
  if (usageStatus.value === 'idle' || usageStatus.value === 'loading') return '怎么用'
  return usageTitle.value.title
})
const usageBadge = computed(() => {
  if (usageStatus.value === 'idle' || usageStatus.value === 'loading') return ''
  return usageTitle.value.badge
})
const isDegraded = computed(
  () => usageStatus.value === 'fallback' || usageStatus.value === 'static'
)
const displayTips = computed<string[]>(() => {
  if (usageStatus.value === 'static') return STATIC_USAGE_GUIDE.tips
  if (usageStatus.value === 'success' || usageStatus.value === 'fallback') {
    return usage.value?.tips ?? []
  }
  return []
})
const displayStarterPrompt = computed(() => {
  if (usageStatus.value === 'static') return STATIC_USAGE_GUIDE.starterPrompt
  if (usageStatus.value === 'success' || usageStatus.value === 'fallback') {
    return usage.value?.starter_prompt || ''
  }
  return ''
})

// ---------------------------------------------------------------------------
// 复制起手提示词
// ---------------------------------------------------------------------------
const legacyCopy = (text: string): boolean => {
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.top = '-9999px'
    ta.style.left = '-9999px'
    document.body.appendChild(ta)
    ta.select()
    const ok = typeof document.execCommand === 'function' ? document.execCommand('copy') : false
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

const copyPrompt = async (text: string) => {
  if (!text) return
  let ok = false
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      await navigator.clipboard.writeText(text)
      ok = true
    }
  } catch {
    ok = false
  }
  if (!ok) ok = legacyCopy(text)
  if (ok) toastSuccess('已复制起手提示词')
  else toastError('复制失败，请手动复制')
}

// ---------------------------------------------------------------------------
// 收藏
// ---------------------------------------------------------------------------
const handleToggleFavorite = async () => {
  if (!tool.value) return
  const result = await fav.toggleFavorite(tool.value)
  if (result === 'need-login') {
    showLoginHint.value = true
    toastInfo('请先登录，再收藏到我的工具箱')
    return
  }
  if (result === 'added') {
    showLoginHint.value = false
    toastSuccess('已收藏到「我的工具箱」')
  } else if (result === 'removed') {
    toastInfo('已取消收藏')
  } else {
    toastError('收藏操作失败，请稍后重试')
  }
}

// ---------------------------------------------------------------------------
// 问 AI：带入当前工具上下文并打开助手抽屉
// ---------------------------------------------------------------------------
const askAi = () => {
  if (tool.value) {
    setContext(buildToolContext(tool.value))
  }
  assistantOpen.value = true
}

watch(slug, (next, prev) => {
  if (next && next !== prev) {
    void fetchTool()
  }
})

onMounted(() => {
  void fetchTool()
})

onBeforeUnmount(() => {
  detailSeq++
  resetUsage()
  setContext(null)
})
</script>

<style scoped>
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* ============ 头部 ============ */
.detail-head {
  display: grid;
  grid-template-columns: minmax(0, 1.9fr) minmax(220px, 1fr);
  gap: 2rem;
  margin-bottom: 2rem;
}
.detail-head__main { min-width: 0; }
.detail-head__aside {
  border-left: 1px solid var(--rule-soft);
  padding-left: 1.5rem;
}
@media (max-width: 900px) {
  .detail-head { grid-template-columns: 1fr; }
  .detail-head__aside {
    border-left: 0;
    padding-left: 0;
    border-top: 1px solid var(--rule-soft);
    padding-top: 1rem;
  }
}
.detail-icon {
  flex-shrink: 0;
  width: 3.5rem;
  height: 3.5rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1.5px solid var(--ink);
  font-family: 'Noto Serif SC', serif;
  font-weight: 900;
  font-size: 1.75rem;
  line-height: 1;
  color: var(--vermillion);
  background: var(--paper-soft);
}
.detail-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.2rem 0.55rem;
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 11px;
  letter-spacing: 0.08em;
  border: 1px solid var(--ink);
  color: var(--ink);
  background: var(--paper-soft);
  white-space: nowrap;
}
.detail-tag {
  display: inline-flex;
  align-items: center;
  padding: 0.2rem 0.5rem;
  font-family: 'Noto Serif SC', serif;
  font-size: 12px;
  border: 1px solid var(--rule-soft);
  background: var(--paper-soft);
  color: var(--ink-soft);
}
.btn.is-favorited {
  background: var(--vermillion);
  border-color: var(--vermillion);
  color: var(--paper-soft);
}
.rating-placeholder {
  margin-top: 0.75rem;
  font-family: 'Noto Serif SC', serif;
  font-weight: 900;
  font-size: 1.5rem;
  color: var(--ink-soft);
  letter-spacing: 0.04em;
}
.detail-note {
  margin: 0.35rem 0 0;
  font-size: 11.5px;
  color: var(--ink-mute);
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  letter-spacing: 0.06em;
}
.detail-facts {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  font-size: 13px;
  font-family: 'Noto Serif SC', serif;
}
.detail-facts > div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
}
.detail-facts dt {
  color: var(--ink-mute);
  letter-spacing: 0.08em;
  font-size: 12px;
}
.detail-facts dd {
  margin: 0;
  color: var(--ink);
  font-weight: 700;
}

/* ============ 区块标题 ============ */
.section-kicker {
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 11px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--vermillion);
}
.section-title {
  margin: 0.5rem 0 0;
  font-family: 'Noto Serif SC', serif;
  font-weight: 900;
  font-size: clamp(1.35rem, 1.4vw + 1rem, 1.85rem);
  line-height: 1.3;
  letter-spacing: 0.03em;
  color: var(--ink);
  text-wrap: balance;
}
.sub-title {
  margin: 0 0 0.75rem;
  font-family: 'Noto Serif SC', serif;
  font-weight: 700;
  font-size: 14px;
  letter-spacing: 0.06em;
  color: var(--ink);
  padding-bottom: 0.35rem;
  border-bottom: 1px solid var(--rule-soft);
}
.empty-text {
  margin: 0;
  font-family: 'Noto Serif SC', serif;
  font-style: italic;
  font-size: 13.5px;
  color: var(--ink-mute);
}

/* ============ 适用职业 chips ============ */
.prof-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.3rem 0.65rem;
  border: 1px solid currentColor;
  border-radius: 999px;
  background: var(--paper-soft);
  transition: background 160ms ease;
}
.prof-chip:hover { background: var(--paper); }
.prof-chip__risk {
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 10px;
  opacity: 0.85;
}
.prof-chip__scene {
  font-family: 'Noto Serif SC', serif;
  font-size: 11px;
  color: var(--ink-mute);
}

/* ============ 价格明细 ============ */
.price-table-wrap { overflow-x: auto; }
.price-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.price-table th {
  text-align: left;
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 10.5px;
  font-weight: 500;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ink-mute);
  padding: 0.5rem 0.75rem;
  border-bottom: 1px solid var(--ink);
  white-space: nowrap;
}
.price-table td {
  vertical-align: top;
  padding: 0.65rem 0.75rem;
  border-bottom: 1px dotted var(--rule-soft);
  color: var(--ink-soft);
}
.price-limit {
  display: block;
  font-size: 11.5px;
  color: var(--ink-mute);
  margin-top: 0.2rem;
}
.price-flag {
  display: inline-block;
  margin-left: 0.4rem;
  padding: 0.05rem 0.35rem;
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 10px;
  border: 1px solid currentColor;
  border-radius: 2px;
}
.price-flag--off { color: var(--vermillion); }
.price-features {
  margin: 0;
  padding-left: 1rem;
  list-style: disc;
  font-size: 12.5px;
  line-height: 1.7;
}

/* ============ D1 用法卡 ============ */
.usage-card {
  margin-top: 1.25rem;
  border: 1px solid var(--ink);
  border-radius: 4px;
  background: var(--paper-soft);
  overflow: hidden;
}
.usage-card__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding: 0.7rem 1rem;
  background: var(--ink);
  color: var(--paper-soft);
}
.usage-card__body {
  padding: 1rem 1.1rem 1.15rem;
}
.usage-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.12rem 0.5rem;
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 10.5px;
  letter-spacing: 0.04em;
  border: 1px solid currentColor;
  border-radius: 2px;
}
.usage-badge--profession { color: #e8dfc5; }
.usage-badge--degraded {
  color: var(--ochre);
  background: rgba(168, 115, 38, 0.12);
}
.usage-tips {
  margin: 0;
  padding-left: 1.35rem;
  font-family: 'Noto Serif SC', serif;
  font-size: 14.5px;
  line-height: 1.9;
  color: var(--ink-soft);
}
.usage-tips li { margin-bottom: 0.25rem; }
.starter-box {
  margin-top: 1rem;
  padding: 0.85rem 1rem;
  border: 1px dashed var(--rule-soft);
  border-radius: 3px;
  background: var(--paper);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: flex-start;
}
.starter-prompt {
  margin: 0;
  font-family: 'Noto Serif SC', serif;
  font-size: 13.5px;
  line-height: 1.8;
  color: var(--ink);
  white-space: pre-wrap;
  word-break: break-word;
}

/* 骨架屏 */
.usage-skeleton {
  padding: 1.1rem 1.1rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.usage-skeleton__line {
  display: flex;
  gap: 0.75rem;
}
.usage-skeleton__prompt {
  margin-top: 0.5rem;
  padding: 0.85rem;
  border: 1px dashed var(--rule-soft);
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}
.skel-block {
  height: 0.8rem;
  background: var(--paper-deep);
  border-radius: 2px;
  animation: skel-pulse 1.3s ease-in-out infinite;
}
.skel-w-16 { width: 16%; }
.skel-w-24 { width: 24%; }
.skel-w-30 { width: 30%; }
.skel-w-40 { width: 40%; }
.skel-w-80 { width: 80%; }
.skel-w-85 { width: 85%; }
.skel-w-90 { width: 90%; }
.skel-w-95 { width: 95%; }
@keyframes skel-pulse {
  0%, 100% { opacity: 0.55; }
  50% { opacity: 1; }
}

/* ============ 评测占位 ============ */
.reviews-placeholder {
  margin-top: 1.25rem;
  padding: 1.75rem 1.25rem;
  text-align: center;
  border: 1px dashed var(--rule-soft);
  border-radius: 4px;
  background: var(--paper-soft);
}
.reviews-placeholder__big {
  font-family: 'Noto Serif SC', serif;
  font-weight: 900;
  font-size: 1.4rem;
  color: var(--ink-soft);
  letter-spacing: 0.04em;
}

/* ============ 相关列表 ============ */
.link-list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.link-list li {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.35rem 0.75rem;
  padding: 0.6rem 0;
  border-bottom: 1px dotted var(--rule-soft);
  font-family: 'Noto Serif SC', serif;
  font-size: 14px;
}
.link-list__title {
  color: var(--ink);
  text-decoration: none;
}
.link-list__title:hover { color: var(--vermillion); text-decoration: underline; }
.link-list__meta {
  margin-left: auto;
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 10.5px;
  letter-spacing: 0.04em;
  color: var(--ink-mute);
  white-space: nowrap;
}

/* 相关工具卡片 */
.rel-tool-card {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  padding-top: 0.9rem;
  border-top: 2px solid var(--ink);
}
.rel-tool-icon {
  flex-shrink: 0;
  width: 2rem;
  height: 2rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--ink);
  font-size: 1rem;
  line-height: 1;
}
.rel-type {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  padding: 0.1rem 0.45rem;
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 10px;
  letter-spacing: 0.04em;
  color: var(--ink-soft);
  border: 1px solid var(--rule-soft);
  border-radius: 2px;
  white-space: nowrap;
}
.rel-tool-note {
  margin: 0;
  font-family: 'Noto Serif SC', serif;
  font-size: 12px;
  color: var(--ink-mute);
  line-height: 1.6;
}
.rel-tool-meta {
  margin-top: auto;
  padding-top: 0.5rem;
  border-top: 1px dotted var(--rule-faint);
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 11px;
  letter-spacing: 0.06em;
  color: var(--ink-mute);
}

/* ============ 问 AI ============ */
.ask-ai-bar {
  margin-top: 2rem;
  padding: 1.1rem 1.25rem;
  border: 1px solid var(--rule-soft);
  border-top: 2px solid var(--ink);
  background: var(--paper-soft);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
</style>
