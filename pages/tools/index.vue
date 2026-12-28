<template>
  <div class="broadsheet">

    <!-- 面包屑 -->
    <nav
      class="pt-8 pb-3 text-[11px] font-mono tracking-[0.18em] uppercase text-ink-mute flex items-center gap-2 flex-wrap"
      aria-label="面包屑"
    >
      <NuxtLink to="/" class="underline-draw">头版</NuxtLink>
      <span class="text-vermillion">·</span>
      <NuxtLink to="/tools" class="underline-draw">卷四</NuxtLink>
      <span class="text-vermillion">·</span>
      <span class="text-ink">工具</span>
    </nav>

    <hr class="rule-soft" />

    <!-- ============================================================
         卷四首部
         ============================================================ -->
    <section class="pt-10 md:pt-14 pb-8">
      <div class="flex items-center gap-4 mb-6 anim-rise">
        <span class="seal-square seal-square--tilt-l anim-seal">卷四</span>
        <span class="kicker kicker--indigo">工具库 · TOOL LIBRARY</span>
      </div>

      <h1 class="headline headline--lg anim-rise anim-rise-1 text-balance">AI 工作工具箱</h1>

      <p class="deck mt-6 max-w-[40rem] text-pretty anim-rise anim-rise-2">
        你在这个岗位上，该用哪个工具、怎么用、用完去哪学。
      </p>
    </section>

    <hr class="rule" />

    <!-- ============================================================
         搜索 + 分类 chips + 筛选 + 排序
         ============================================================ -->
    <section class="py-8 space-y-7">
      <!-- 搜索框：回车触发 + 300ms 防抖 -->
      <div>
        <label for="tool-search" class="label">检 索 · Search</label>
        <div class="flex items-end gap-3">
          <input
            id="tool-search"
            v-model="searchInput"
            type="search"
            class="field flex-1"
            placeholder="搜工具名、场景或标签，例如「写作」「图像」…"
            aria-label="搜索工具"
            @keyup.enter="commitSearch"
          />
          <button
            v-if="searchInput"
            type="button"
            class="btn btn--ghost btn--sm whitespace-nowrap"
            @click="clearSearch"
          >
            清空
          </button>
          <button
            type="button"
            class="btn btn--cinnabar btn--sm whitespace-nowrap"
            @click="commitSearch"
          >
            搜索
            <span class="arrow">→</span>
          </button>
        </div>
      </div>

      <!-- 分类 chips：全部 + 有工具的分类（带 tool_count） -->
      <div>
        <span class="label">分 类 · Category</span>
        <div class="flex flex-wrap gap-2" role="group" aria-label="分类筛选">
          <button
            type="button"
            :class="chipClass(!listState.category_id)"
            :aria-pressed="!listState.category_id ? 'true' : 'false'"
            @click="selectCategory(undefined)"
          >
            全部
            <span v-if="allToolCount > 0" class="font-mono text-[11px] opacity-70">{{ allToolCount }}</span>
          </button>
          <button
            v-for="category in categories"
            :key="category.id"
            type="button"
            :class="chipClass(listState.category_id === category.id)"
            :aria-pressed="listState.category_id === category.id ? 'true' : 'false'"
            @click="selectCategory(category.id)"
          >
            {{ category.name }}
            <span class="font-mono text-[11px] opacity-70">{{ category.tool_count ?? 0 }}</span>
          </button>
        </div>
      </div>

      <!-- 筛选控件 + 排序（P0 不展示评分筛选控件） -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-5">
        <div>
          <label for="tool-pricing" class="label">价 格 模 式 · Pricing</label>
          <select
            id="tool-pricing"
            class="field cursor-pointer"
            :value="listState.pricing_model || ''"
            @change="onPricingChange"
          >
            <option value="">全部</option>
            <option v-for="opt in PRICING_OPTIONS" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </div>

        <div>
          <label for="tool-difficulty" class="label">难 度 · Difficulty</label>
          <select
            id="tool-difficulty"
            class="field cursor-pointer"
            :value="listState.difficulty || ''"
            @change="onDifficultyChange"
          >
            <option value="">全部</option>
            <option v-for="opt in DIFFICULTY_OPTIONS" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </div>

        <div>
          <label for="tool-tag" class="label">标 签 · Tag</label>
          <select
            id="tool-tag"
            class="field cursor-pointer"
            :value="listState.tag || ''"
            @change="onTagChange"
          >
            <option value="">全部</option>
            <option v-for="opt in tagChoices" :key="opt.slug" :value="opt.slug">
              {{ opt.name }}
            </option>
          </select>
        </div>

        <div>
          <label for="tool-sort" class="label">排 序 · Sort</label>
          <select
            id="tool-sort"
            class="field cursor-pointer"
            :value="listState.sort_by"
            @change="onSortChange"
          >
            <option v-for="opt in SORT_OPTIONS" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </div>
      </div>

      <div class="flex items-center justify-between gap-4">
        <p class="text-[12px] font-mono tracking-[0.16em] uppercase text-ink-mute">
          共 <span class="text-ink font-bold">{{ total }}</span> 个工具
        </p>
      </div>
    </section>

    <hr class="rule-soft" />

    <!-- ============================================================
         按我的职业推荐（仅登录 + 有主职业 + 有推荐项时出现）
         ============================================================ -->
    <section v-if="showRecommend" class="py-8 border-b border-rule-faint" aria-label="按我的职业推荐">
      <div class="flex items-baseline gap-3 mb-4">
        <span class="kicker kicker--indigo">为『{{ recommendProfession?.name }}』推荐</span>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <NuxtLink
          v-for="item in recommendTools"
          :key="item.id"
          :to="`/tools/${item.slug}`"
          class="block border border-rule-soft bg-paper-soft p-4 transition-colors hover:border-ink no-underline-on-hover"
        >
          <div class="flex items-center gap-2.5">
            <span class="w-8 h-8 shrink-0 flex items-center justify-center border border-ink font-serif text-[16px] leading-none">
              {{ iconOf(item.icon, item.name) }}
            </span>
            <span class="min-w-0 font-serif font-bold text-[14.5px] text-ink truncate">{{ item.name }}</span>
            <span
              v-if="PRICING_LABEL[item.pricing_model]"
              class="ml-auto shrink-0 inline-flex items-center px-1.5 py-0.5 border border-rule-soft font-mono text-[10.5px] text-ink-mute"
            >
              {{ PRICING_LABEL[item.pricing_model] }}
            </span>
          </div>
          <p class="mt-2.5 font-serif text-[12.5px] leading-[1.7] text-ink-soft line-clamp-2">
            <span v-if="item.scene_label" class="text-vermillion">{{ item.scene_label }} · </span>{{ item.reason }}
          </p>
        </NuxtLink>
      </div>
    </section>

    <!-- 未登录点收藏 → 登录引导 -->
    <div
      v-if="showLoginHint"
      class="mt-6 border border-vermillion/60 bg-paper-soft px-4 py-3 flex flex-wrap items-center gap-3"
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

    <!-- ============================================================
         工具列表
         ============================================================ -->
    <section class="py-10">
      <!-- 加载中：骨架屏 -->
      <div
        v-if="loading"
        class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-12"
        aria-busy="true"
      >
        <div v-for="i in 6" :key="i" class="border-t-2 border-ink pt-7">
          <div class="h-3 w-20 bg-paper-deep mb-4"></div>
          <div class="h-6 w-3/4 bg-paper-deep mb-3"></div>
          <div class="h-3 w-full bg-paper-deep mb-2"></div>
          <div class="h-3 w-2/3 bg-paper-deep"></div>
        </div>
      </div>

      <!-- 请求失败（含 400 非法参数）：错误提示 + 重试 -->
      <div v-else-if="error" class="py-16 text-center">
        <span class="seal-square seal-square--tilt-r">错</span>
        <p class="mt-5 font-serif italic text-ink-mute">{{ error }}</p>
        <button type="button" class="btn btn--ghost mt-6" @click="fetchTools">重试</button>
      </div>

      <!-- 列表 -->
      <div
        v-else-if="tools.length > 0"
        class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-12"
      >
        <ToolCard
          v-for="(tool, i) in tools"
          :key="tool.id"
          :tool="tool"
          :favorited="isFavorited(tool.id)"
          :class="['anim-rise', `anim-rise-${(i % 5) + 1}`]"
          @toggle-favorite="handleToggleFavorite"
        />
      </div>

      <!-- 空态：搜索 / 筛选无结果 -->
      <div v-else class="py-20 text-center">
        <span class="seal-square seal-square--tilt-l">无</span>
        <p class="mt-5 font-serif font-bold text-[16px] text-ink-soft">没有找到相关工具</p>
        <p class="mt-2 font-serif text-[13px] text-ink-mute">试试换个关键词或放宽筛选条件</p>
        <button type="button" class="btn btn--ghost btn--sm mt-5" @click="clearFilters">清空筛选</button>
      </div>

      <!-- 返回 -->
      <div class="mt-12 pt-8 border-t border-rule-soft flex items-center justify-center gap-4">
        <NuxtLink to="/" class="btn btn--ink">
          返回头版
          <span class="arrow">→</span>
        </NuxtLink>
      </div>
    </section>

  </div>
</template>

<script lang="ts">
// 标签候选（P0 无 /api/tools/tags）：从一次 page_size=50 的无筛选列表响应派生，
// 会话内缓存（模块级变量，只拉一次）。
let cachedTagOptions: import('~/app/lib/toolListState').TagOption[] | null = null
let tagOptionsRequest: Promise<import('~/app/lib/toolListState').TagOption[]> | null = null
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { PricingModel, RecommendTool, Tool, ToolCategory } from '~/types/tool'
import ToolCard from '~/components/ToolCard.vue'
import { toolApi } from '~/app/lib/api'
import {
  DIFFICULTY_OPTIONS,
  PRICING_LABEL,
  PRICING_OPTIONS,
  SORT_OPTIONS,
  buildToolListApiParams,
  buildToolListQuery,
  deriveTagOptions,
  isSameToolListState,
  parseToolListQuery,
  type TagOption,
  type ToolDifficulty,
  type ToolListState,
  type ToolSortBy,
} from '~/app/lib/toolListState'
import { useAuth } from '~/composables/useAuth'
import { useToast } from '~/composables/useToast'
import { useToolFavorites } from '~/composables/useToolFavorites'
import { useAssistant } from '~/composables/useAssistant'

definePageMeta({ layout: 'default' })

const route = useRoute()
const router = useRouter()
const { isAuthenticated, restoreAuth } = useAuth()
const { setContext } = useAssistant()
const { toastSuccess, toastError, toastInfo } = useToast()
const fav = useToolFavorites()

// 列表状态以 URL query 为唯一真相源
const listState = ref<ToolListState>(parseToolListQuery(route.query))
const searchInput = ref(listState.value.search ?? '')

const categories = ref<ToolCategory[]>([])
const tagOptions = ref<TagOption[]>([])
const tools = ref<Tool[]>([])
const total = ref(0)
const loading = ref(true)
const error = ref('')

const recommendProfession = ref<{
  id: number
  name: string
  slug: string
  risk_level: string
  risk_score: number
} | null>(null)
const recommendTools = ref<RecommendTool[]>([])

const showLoginHint = ref(false)

const ready = ref(false)
let authReady = false
let searchTimer: ReturnType<typeof setTimeout> | null = null
let requestSeq = 0

// ---------------------------------------------------------------------------
// 派生数据
// ---------------------------------------------------------------------------
const allToolCount = computed(() =>
  categories.value.reduce((sum, c) => sum + (c.tool_count ?? 0), 0)
)

/** 当前 URL 里的 tag 可能不在候选里（如手写 /tools?tag=xxx），补进下拉以便回显 */
const tagChoices = computed<TagOption[]>(() => {
  const current = listState.value.tag
  if (current && !tagOptions.value.some((o) => o.slug === current)) {
    return [...tagOptions.value, { slug: current, name: current }]
  }
  return tagOptions.value
})

const showRecommend = computed(
  () => !!recommendProfession.value && recommendTools.value.length > 0
)

// ---------------------------------------------------------------------------
// 登录态
// ---------------------------------------------------------------------------
const isLoggedIn = () => {
  if (isAuthenticated.value) return true
  if (typeof window !== 'undefined') {
    try {
      return !!window.localStorage.getItem('token')
    } catch {
      return false
    }
  }
  return false
}

// ---------------------------------------------------------------------------
// URL query ↔ 列表状态
// ---------------------------------------------------------------------------
const urlState = computed(() => parseToolListQuery(route.query))

watch(urlState, (next, prev) => {
  // 离开 /tools（如进入详情页）时 route 也会变，不在这里重复请求
  if (route.path && route.path !== '/tools') return
  if (prev && isSameToolListState(next, prev)) return

  listState.value = next

  const searchChanged = !prev || (next.search ?? '') !== (prev.search ?? '')
  if (searchChanged) {
    if (searchTimer) {
      clearTimeout(searchTimer)
      searchTimer = null
    }
    searchInput.value = next.search ?? ''
  }

  if (ready.value) void fetchTools()
})

/** 写入 URL query（router.replace），由 URL 变化驱动重新取数；返回是否有实质变化 */
const applyState = (patch: Partial<ToolListState>): boolean => {
  const next: ToolListState = { ...listState.value, ...patch }
  if (isSameToolListState(listState.value, next)) return false
  listState.value = next
  const query = buildToolListQuery(next)
  Promise.resolve(router.replace({ path: '/tools', query })).catch(() => undefined)
  return true
}

const selectCategory = (categoryId?: number) => {
  applyState({ category_id: categoryId })
}

const onPricingChange = (event: Event) => {
  const value = (event.target as HTMLSelectElement).value
  applyState({ pricing_model: (value || undefined) as PricingModel | undefined })
}

const onDifficultyChange = (event: Event) => {
  const value = (event.target as HTMLSelectElement).value
  applyState({ difficulty: (value || undefined) as ToolDifficulty | undefined })
}

const onTagChange = (event: Event) => {
  const value = (event.target as HTMLSelectElement).value
  applyState({ tag: value || undefined })
}

const onSortChange = (event: Event) => {
  const value = (event.target as HTMLSelectElement).value as ToolSortBy
  applyState({ sort_by: value || 'hot' })
}

const chipClass = (active: boolean) => [
  'inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-serif border tracking-[0.06em] transition-colors',
  active
    ? 'bg-ink text-paper-soft border-ink'
    : 'border-ink text-ink hover:bg-ink hover:text-paper-soft',
]

// ---------------------------------------------------------------------------
// 搜索：回车触发 + 300ms 防抖
// ---------------------------------------------------------------------------
const commitSearch = () => {
  if (searchTimer) {
    clearTimeout(searchTimer)
    searchTimer = null
  }
  const next = searchInput.value.trim() || undefined
  if ((listState.value.search ?? '') === (next ?? '')) return
  applyState({ search: next })
}

const scheduleSearch = () => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    searchTimer = null
    commitSearch()
  }, 300)
}

watch(searchInput, () => {
  if (!ready.value) return
  scheduleSearch()
})

const clearSearch = () => {
  if (searchTimer) {
    clearTimeout(searchTimer)
    searchTimer = null
  }
  searchInput.value = ''
  if (listState.value.search) applyState({ search: undefined })
}

/** 清空筛选：恢复全部 19 个工具（sort_by 回到默认热门） */
const clearFilters = () => {
  if (searchTimer) {
    clearTimeout(searchTimer)
    searchTimer = null
  }
  searchInput.value = ''
  const changed = applyState({
    category_id: undefined,
    pricing_model: undefined,
    difficulty: undefined,
    tag: undefined,
    search: undefined,
    sort_by: 'hot',
  })
  // 本来就没有筛选条件（如整库为空）时也重新拉一次
  if (!changed) void fetchTools()
}

// ---------------------------------------------------------------------------
// 数据请求
// ---------------------------------------------------------------------------
const fetchTools = async () => {
  const seq = ++requestSeq
  loading.value = true
  error.value = ''
  try {
    const res: any = await toolApi.getList(buildToolListApiParams(listState.value))
    if (seq !== requestSeq) return

    const payload =
      res && typeof res === 'object' && !Array.isArray(res) && 'list' in res ? res : res?.data
    const list: Tool[] = Array.isArray(payload?.list) ? payload.list : []
    tools.value = list
    total.value = typeof payload?.total === 'number' ? payload.total : list.length
    // 列表项的 is_favorited 是收藏态权威来源（登录请求才有该键）
    fav.syncFromTools(list)
  } catch (err: any) {
    if (seq !== requestSeq) return
    tools.value = []
    total.value = 0
    error.value =
      err?.code === 400 ? '筛选参数有误，请调整后重试' : '获取工具列表失败，请稍后重试'
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}

const fetchCategories = async () => {
  try {
    const res: any = await toolApi.getCategories()
    const raw: ToolCategory[] = Array.isArray(res)
      ? res
      : Array.isArray(res?.data)
        ? res.data
        : []
    // 0 工具的分类不展示（后端已不返回，前端兜底）
    categories.value = raw.filter((c) => c && (c.tool_count ?? 0) > 0)
  } catch {
    categories.value = []
  }
}

const loadTagOptions = async () => {
  if (cachedTagOptions) {
    tagOptions.value = cachedTagOptions
    return
  }
  if (!tagOptionsRequest) {
    tagOptionsRequest = (async () => {
      try {
        const res: any = await toolApi.getList({ page: 1, pageSize: 50 })
        const payload =
          res && typeof res === 'object' && !Array.isArray(res) && 'list' in res ? res : res?.data
        const list: Tool[] = Array.isArray(payload?.list) ? payload.list : []
        return deriveTagOptions(list)
      } catch {
        return []
      }
    })()
  }
  const options = await tagOptionsRequest
  tagOptionsRequest = null
  if (options.length > 0) cachedTagOptions = options
  tagOptions.value = options
}

const clearRecommend = () => {
  recommendProfession.value = null
  recommendTools.value = []
}

const fetchRecommend = async () => {
  if (!isLoggedIn()) {
    clearRecommend()
    return
  }
  try {
    // 不传 profession：后端按 token 取主职业
    const res: any = await toolApi.getRecommend()
    const payload =
      res && typeof res === 'object' && ('profession' in res || 'list' in res) ? res : res?.data
    const profession = payload?.profession ?? null
    const list: RecommendTool[] = Array.isArray(payload?.list) ? payload.list : []
    if (profession && list.length > 0) {
      recommendProfession.value = profession
      recommendTools.value = list
      fav.syncFromTools(list)
    } else {
      clearRecommend()
    }
  } catch {
    clearRecommend()
  }
}

// ---------------------------------------------------------------------------
// 收藏
// ---------------------------------------------------------------------------
const isFavorited = (toolId: number | string) => fav.isFavorited(toolId)

const handleToggleFavorite = async (tool: Tool) => {
  const result = await fav.toggleFavorite(tool)
  if (result === 'need-login') {
    // 未登录：只给引导，不写库、不出现已收藏态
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

const iconOf = (icon?: string, name?: string) => {
  return (icon || '').trim() || (name || '').charAt(0) || '·'
}

// ---------------------------------------------------------------------------
// 登录态变化：false → true 时补拉 recommend + favorites（并刷新列表拿 is_favorited）
// ---------------------------------------------------------------------------
const syncAuthData = () => {
  if (isLoggedIn()) {
    void fav.loadFavorites()
    void fetchRecommend()
    void fetchTools()
  } else {
    fav.reset()
    clearRecommend()
  }
}

watch(
  isAuthenticated,
  () => {
    if (!authReady) return
    syncAuthData()
  },
  { flush: 'sync' }
)

onMounted(() => {
  // 布局的 restoreAuth 在它自己的 onMounted 里，子页面可能先跑 —— 这里先恢复一次
  restoreAuth()
  authReady = true
  setContext(null)
  ready.value = true

  void fetchCategories()
  void loadTagOptions()
  void fetchTools()

  if (isLoggedIn()) {
    void fav.loadFavorites()
    void fetchRecommend()
  }
})

onBeforeUnmount(() => {
  if (searchTimer) {
    clearTimeout(searchTimer)
    searchTimer = null
  }
})
</script>

<style scoped>
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
