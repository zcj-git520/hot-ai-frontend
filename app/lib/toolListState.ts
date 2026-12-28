/**
 * 工具列表页（/tools）的筛选 / 排序 / 搜索状态 ↔ URL query 的映射。
 *
 * URL 是列表状态的唯一真相源：筛选条件全部落在 query 上，
 * 可直接分享、浏览器前进后退可还原；参数名与 GET /api/tools 的入参同名
 * （category_id / pricing_model / difficulty / tag / search / sort_by）。
 *
 * 纯函数，不依赖 Nuxt runtime，可直接单测。
 */
import type { PricingModel } from '~/types/tool'

export type ToolDifficulty = 'beginner' | 'intermediate' | 'advanced'
export type ToolSortBy = 'hot' | 'rating' | 'created_at'

export interface ToolListState {
  /** 分类 id；不传 = 全部分类 */
  category_id?: number
  /** 价格模式 */
  pricing_model?: PricingModel
  /** 难度 */
  difficulty?: ToolDifficulty
  /** 标签 slug（tool_tags.slug，不是中文 name） */
  tag?: string
  /** 关键词 */
  search?: string
  /** 排序：热门（默认）/ 评分（P0 无评测 = 最新）/ 最新 */
  sort_by: ToolSortBy
}

export const DEFAULT_TOOL_LIST_STATE: ToolListState = { sort_by: 'hot' }

export const PRICING_LABEL: Record<PricingModel, string> = {
  free: '免费',
  freemium: '免费增值',
  paid: '付费',
  opensource: '开源',
}

export const DIFFICULTY_LABEL: Record<ToolDifficulty, string> = {
  beginner: '入门',
  intermediate: '进阶',
  advanced: '高级',
}

export const SORT_OPTIONS: ReadonlyArray<{ value: ToolSortBy; label: string }> = [
  { value: 'hot', label: '热门' },
  { value: 'rating', label: '评分' },
  { value: 'created_at', label: '最新' },
]

export const PRICING_OPTIONS: ReadonlyArray<{ value: PricingModel; label: string }> = [
  { value: 'free', label: PRICING_LABEL.free },
  { value: 'freemium', label: PRICING_LABEL.freemium },
  { value: 'paid', label: PRICING_LABEL.paid },
  { value: 'opensource', label: PRICING_LABEL.opensource },
]

export const DIFFICULTY_OPTIONS: ReadonlyArray<{ value: ToolDifficulty; label: string }> = [
  { value: 'beginner', label: DIFFICULTY_LABEL.beginner },
  { value: 'intermediate', label: DIFFICULTY_LABEL.intermediate },
  { value: 'advanced', label: DIFFICULTY_LABEL.advanced },
]

/** 列表请求固定参数：19 个工具一页展示完，P0 不做分页 UI */
export const TOOL_LIST_API_PAGE = 1
export const TOOL_LIST_API_PAGE_SIZE = 24

export interface TagOption {
  slug: string
  name: string
}

const VALID_SORTS: ReadonlyArray<ToolSortBy> = ['hot', 'rating', 'created_at']

function hasKey(obj: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key)
}

function isValidPricing(value: unknown): value is PricingModel {
  return typeof value === 'string' && hasKey(PRICING_LABEL, value)
}

function isValidDifficulty(value: unknown): value is ToolDifficulty {
  return typeof value === 'string' && hasKey(DIFFICULTY_LABEL, value)
}

function isValidSort(value: unknown): value is ToolSortBy {
  return typeof value === 'string' && (VALID_SORTS as readonly string[]).includes(value)
}

function parseCategoryId(raw: unknown): number | undefined {
  if (typeof raw === 'number') {
    return Number.isSafeInteger(raw) && raw > 0 ? raw : undefined
  }
  if (typeof raw !== 'string') return undefined
  const text = raw.trim()
  if (!/^\d+$/.test(text)) return undefined
  const id = Number(text)
  return Number.isSafeInteger(id) && id > 0 ? id : undefined
}

/** vue-router 的 query 值可能是 string / string[] / null / number。 */
function firstValue(value: unknown): string {
  if (Array.isArray(value)) return firstValue(value[0])
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  return ''
}

/**
 * 从 route.query 解析列表筛选状态。
 * 非法枚举值 / 非法分类 id 一律丢弃（回落到默认值），不会把脏参数发给后端换 400。
 */
export function parseToolListQuery(query?: Record<string, any> | null): ToolListState {
  const q = query || {}
  const state: ToolListState = { sort_by: DEFAULT_TOOL_LIST_STATE.sort_by }

  const categoryId = parseCategoryId(firstValue(q.category_id))
  if (categoryId !== undefined) state.category_id = categoryId

  const pricing = firstValue(q.pricing_model).trim()
  if (isValidPricing(pricing)) state.pricing_model = pricing

  const difficulty = firstValue(q.difficulty).trim()
  if (isValidDifficulty(difficulty)) state.difficulty = difficulty

  const tag = firstValue(q.tag).trim()
  if (tag) state.tag = tag

  const search = firstValue(q.search).trim()
  if (search) state.search = search

  const sortBy = firstValue(q.sort_by).trim()
  if (isValidSort(sortBy)) state.sort_by = sortBy

  return state
}

/**
 * 列表状态 → 写回 URL 的 query 对象。
 * 空值与默认值（sort_by=hot）不写进 URL，URL 保持干净。
 */
export function buildToolListQuery(state?: Partial<ToolListState> | null): Record<string, string> {
  const s = state || {}
  const query: Record<string, string> = {}

  if (typeof s.category_id === 'number' && Number.isSafeInteger(s.category_id) && s.category_id > 0) {
    query.category_id = String(s.category_id)
  }
  if (isValidPricing(s.pricing_model)) query.pricing_model = s.pricing_model
  if (isValidDifficulty(s.difficulty)) query.difficulty = s.difficulty
  if (typeof s.tag === 'string' && s.tag.trim()) query.tag = s.tag.trim()
  if (typeof s.search === 'string' && s.search.trim()) query.search = s.search.trim()
  if (isValidSort(s.sort_by) && s.sort_by !== 'hot') query.sort_by = s.sort_by

  return query
}

export interface ToolListApiParams {
  page: number
  pageSize: number
  categoryId?: number
  pricingModel?: PricingModel
  difficulty?: ToolDifficulty
  tag?: string
  search?: string
  sortBy: ToolSortBy
}

/**
 * 列表状态 → toolApi.getList 入参（camelCase，api.ts 内部再转 snake_case）。
 * order 不传（用后端缺省 desc）。
 */
export function buildToolListApiParams(state?: Partial<ToolListState> | null): ToolListApiParams {
  const s = state || {}
  const params: ToolListApiParams = {
    page: TOOL_LIST_API_PAGE,
    pageSize: TOOL_LIST_API_PAGE_SIZE,
    sortBy: isValidSort(s.sort_by) ? s.sort_by : DEFAULT_TOOL_LIST_STATE.sort_by,
  }

  if (typeof s.category_id === 'number' && Number.isSafeInteger(s.category_id) && s.category_id > 0) {
    params.categoryId = s.category_id
  }
  if (isValidPricing(s.pricing_model)) params.pricingModel = s.pricing_model
  if (isValidDifficulty(s.difficulty)) params.difficulty = s.difficulty
  if (typeof s.tag === 'string' && s.tag.trim()) params.tag = s.tag.trim()
  if (typeof s.search === 'string' && s.search.trim()) params.search = s.search.trim()

  return params
}

/** 判等 —— 用于跳过「URL 没实质变化」的重复请求。 */
export function isSameToolListState(
  a?: Partial<ToolListState> | null,
  b?: Partial<ToolListState> | null
): boolean {
  const x = a || {}
  const y = b || {}
  return (
    (x.category_id ?? undefined) === (y.category_id ?? undefined) &&
    (x.pricing_model ?? undefined) === (y.pricing_model ?? undefined) &&
    (x.difficulty ?? undefined) === (y.difficulty ?? undefined) &&
    (x.tag ?? '') === (y.tag ?? '') &&
    (x.search ?? '') === (y.search ?? '') &&
    (x.sort_by ?? 'hot') === (y.sort_by ?? 'hot')
  )
}

/**
 * 标签筛选项候选：P0 没有 /api/tools/tags，从一次列表响应里
 * 对每项的 tags[i] ↔ tag_slugs[i] 按位 zip，按 slug 去重（保留首次出现顺序）。
 */
export interface TagSource {
  tags?: string[]
  tag_slugs?: string[]
}

export function deriveTagOptions(
  tools?: Array<TagSource | null | undefined> | null
): TagOption[] {
  const list = Array.isArray(tools) ? tools : []
  const seen = new Set<string>()
  const options: TagOption[] = []

  for (const tool of list) {
    if (!tool) continue
    const names = Array.isArray(tool.tags) ? tool.tags : []
    const slugs = Array.isArray(tool.tag_slugs) ? tool.tag_slugs : []
    const len = Math.min(names.length, slugs.length)
    for (let i = 0; i < len; i++) {
      const slug = String(slugs[i] ?? '').trim()
      if (!slug || seen.has(slug)) continue
      seen.add(slug)
      const name = String(names[i] ?? '').trim() || slug
      options.push({ slug, name })
    }
  }

  return options
}
