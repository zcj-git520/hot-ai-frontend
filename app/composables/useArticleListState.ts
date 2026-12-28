import { computed, ref, watch } from 'vue'
import {
  buildListQuery,
  buildListQueryString,
  parseListState,
  type ArticleListState,
} from '~/app/lib/articleListState'

export interface ArticleListRoute {
  query: Record<string, any>
}

export interface ArticleListRouter {
  push: (to: { path: string; query: Record<string, string> }) => any
}

export interface ArticleListStateOptions {
  route: ArticleListRoute
  router: ArticleListRouter
  /** 按给定状态拉数据；错误由实现方自己 catch。 */
  fetchList: (state: ArticleListState) => Promise<void> | void
}

/**
 * 资讯列表的状态机 —— URL 是状态的唯一真相源。
 *
 * - 进页面 / 刷新 / 浏览器后退：URL 里的 page/category/keyword 直接还原成列表状态
 * - 用户翻页 / 切分类 / 搜索：先写回 URL，再由 URL 变化驱动重新取数
 *
 * route / router 由调用方注入（而不是在这里 useRoute()），这样整个状态机
 * 不依赖 Nuxt runtime，可以直接单测。
 */
export function useArticleListState(options: ArticleListStateOptions) {
  const { route, router, fetchList } = options

  const state = ref<ArticleListState>(parseListState(route.query))
  const loading = ref(false)

  // 搜索框里的字与「已生效的关键词」分开存：
  // 用户没点检索时，输入框里正在打的字不能被 URL 变化冲掉。
  const keywordInput = ref(state.value.keyword)

  const currentPage = computed(() => state.value.page)
  const activeCategory = computed(() => state.value.category)
  const keyword = computed(() => state.value.keyword)

  const urlState = computed(() => parseListState(route.query))

  watch(
    urlState,
    (next, prev) => {
      const changed =
        !prev ||
        next.page !== prev.page ||
        next.category !== prev.category ||
        next.keyword !== prev.keyword
      // URL 没实质变化就别重复取数（离开列表页时 route 也会变一次）
      if (!changed) return

      state.value = next
      if (!prev || next.keyword !== prev.keyword) keywordInput.value = next.keyword
      void run(next)
    },
    { immediate: true }
  )

  async function run(target: ArticleListState) {
    loading.value = true
    try {
      await fetchList(target)
    } finally {
      loading.value = false
    }
  }

  /** 把状态写回 URL —— 列表状态的唯一真相源。 */
  function syncUrl(patch: Partial<ArticleListState>) {
    const next = { ...state.value, ...patch }
    // 导航失败（重复导航 / 被中断）不该冒泡成未处理的 rejection
    return Promise.resolve(router.push({ path: '/articles', query: buildListQuery(next) })).catch(
      () => undefined
    )
  }

  /** 翻页 */
  const goToPage = (page: number) => syncUrl({ page })

  /** 切分类 —— 页码回到第 1 页 */
  const setCategory = (category: string) => syncUrl({ category, page: 1 })

  /** 搜索 —— 页码回到第 1 页 */
  const setKeyword = (value: string) => syncUrl({ keyword: value, page: 1 })

  /** 清空搜索 */
  const clearKeyword = () => {
    keywordInput.value = ''
    return syncUrl({ keyword: '', page: 1 })
  }

  /**
   * 文章详情链接 —— 带上列表状态。
   * 详情页拿到它就能原样跳回离开时的那一页 / 那个分类 / 那次搜索。
   */
  const articleLink = (id: number | string) => {
    const qs = buildListQueryString(state.value)
    return `/articles/${id}${qs ? `?${qs}` : ''}`
  }

  return {
    state,
    currentPage,
    activeCategory,
    keyword,
    keywordInput,
    loading,
    goToPage,
    setCategory,
    setKeyword,
    clearKeyword,
    articleLink,
  }
}
