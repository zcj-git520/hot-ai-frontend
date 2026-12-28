/**
 * 资讯列表状态（页码 / 分类 / 关键词）↔ URL query 的映射。
 *
 * 为什么列表状态必须活在 URL 里：
 * 组件级 ref 撑不过一次跳转 —— `<NuxtPage>` 没有 keep-alive，从详情页返回
 * （或浏览器后退）时列表组件会被重建，ref 全部归零，于是「返回资讯列表」
 * 永远回到第 1 页。把状态写进 URL，详情页原样带回 query，就能回到离开时的那一页。
 *
 * 纯函数，不依赖 Nuxt runtime，可直接单测。
 */

export interface ArticleListState {
  /** 页码，从 1 开始 */
  page: number
  /** 分类 code，'all' 表示不限 */
  category: string
  /** 已生效的搜索关键词 */
  keyword: string
}

export const DEFAULT_ARTICLE_LIST_STATE: ArticleListState = {
  page: 1,
  category: 'all',
  keyword: '',
}

/** vue-router 的 query 值可能是 string / string[] / null。 */
function firstValue(value: unknown): string {
  if (Array.isArray(value)) return firstValue(value[0])
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  return ''
}

/** 从 route.query 读出列表状态；非法值一律回落到默认值。 */
export function parseListState(query?: Record<string, any> | null): ArticleListState {
  const q = query || {}

  const parsed = Number.parseInt(firstValue(q.page), 10)
  const page = Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_ARTICLE_LIST_STATE.page

  const category = firstValue(q.category).trim() || DEFAULT_ARTICLE_LIST_STATE.category
  const keyword = firstValue(q.keyword)

  return { page, category, keyword }
}

/** 列表状态 → query 对象。默认值不写进去，URL 保持干净。 */
export function buildListQuery(state: Partial<ArticleListState> = {}): Record<string, string> {
  const s = { ...DEFAULT_ARTICLE_LIST_STATE, ...state }
  const query: Record<string, string> = {}
  if (s.page > 1) query.page = String(s.page)
  if (s.category && s.category !== DEFAULT_ARTICLE_LIST_STATE.category) query.category = s.category
  if (s.keyword) query.keyword = s.keyword
  return query
}

/** 列表状态 → query 字符串（已 URL 编码，不含 '?'）。 */
export function buildListQueryString(state: Partial<ArticleListState> = {}): string {
  return Object.entries(buildListQuery(state))
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&')
}

/** 列表页地址（带状态）。详情页的「返回资讯列表」就指向它。 */
export function buildListLink(state: Partial<ArticleListState> = {}): string {
  const qs = buildListQueryString(state)
  return qs ? `/articles?${qs}` : '/articles'
}

/** 状态指纹 —— 用于判等 / 缓存 key。 */
export function listStateKey(state: Partial<ArticleListState> = {}): string {
  const s = { ...DEFAULT_ARTICLE_LIST_STATE, ...state }
  return `${s.page}|${s.category}|${s.keyword}`
}
