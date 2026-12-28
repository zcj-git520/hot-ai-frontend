/**
 * Admin 工具管理（/admin/tools）的纯状态映射与校验工具。
 *
 * 覆盖：表单 ↔ AdminTool 映射、aliases/use_cases 文本解析、关联编辑 payload 构造、
 * 审核状态 / 动作 / 关联类型的中文映射。纯函数，不依赖 Nuxt runtime，可直接单测。
 */
import type {
  AdminTool,
  ToolRelationsData,
  ToolRelationsPayload,
  ToolWritePayload,
} from '~/types/tool'

export type AdminTone = 'ink' | 'vermillion' | 'moss' | 'ochre' | 'indigo' | 'mute'

// ---------------------------------------------------------------------------
// 列表展开输入解析：逗号（中英文）/ 换行分隔 → string[]
// ---------------------------------------------------------------------------
const LIST_SPLIT_RE = /[,，\r\n]+/

function parseListInput(input?: string | null): string[] {
  if (typeof input !== 'string' || !input.trim()) return []
  return input
    .split(LIST_SPLIT_RE)
    .map((s) => s.trim())
    .filter(Boolean)
}

function formatListInput(list?: string[] | null): string {
  if (!Array.isArray(list)) return ''
  return list
    .map((s) => String(s ?? '').trim())
    .filter(Boolean)
    .join('\n')
}

/** aliases 输入框 → 字符串数组（按 , ， 换行 切分、trim、去空） */
export function parseAliasesInput(input?: string | null): string[] {
  return parseListInput(input)
}

/** 字符串数组 → aliases 输入框回显（换行拼接） */
export function formatAliasesInput(list?: string[] | null): string {
  return formatListInput(list)
}

/** use_cases 输入框 → 字符串数组（同样按 , ， 换行 切分） */
export function parseUseCasesInput(input?: string | null): string[] {
  return parseListInput(input)
}

/** 字符串数组 → use_cases 输入框回显（换行拼接） */
export function formatUseCasesInput(list?: string[] | null): string {
  return formatListInput(list)
}

/** pricing 字段是 JSON 字符串：保存前本地预校验（留空视为可接受，保存时归一成 '{}'） */
export function isValidPricingJson(value?: string | null): boolean {
  const text = (value ?? '').trim()
  if (!text) return true
  try {
    JSON.parse(text)
    return true
  } catch {
    return false
  }
}

// ---------------------------------------------------------------------------
// 工具编辑表单
// ---------------------------------------------------------------------------
export interface ToolFormState {
  name: string
  slug: string
  icon: string
  description: string
  /** 分类 id；'' 表示未分类（保存为 0） */
  category_id: number | ''
  difficulty: string
  pricing_model: string
  /** pricing 原始 JSON 字符串 */
  pricing: string
  pricing_description: string
  /** use_cases 的文本输入（逗号 / 换行分隔） */
  use_cases_input: string
  /** 标签 slug 数组（回填取 tool.tag_slugs，提交传 slug 数组） */
  tags: string[]
  /** aliases 的文本输入（逗号 / 换行分隔） */
  aliases_input: string
  official_url: string
  documentation_url: string
  hot_rank: number
  status: number
  featured: boolean
  is_online: boolean
  access_level: number
}

export function emptyToolFormState(): ToolFormState {
  return {
    name: '',
    slug: '',
    icon: '',
    description: '',
    category_id: '',
    difficulty: 'beginner',
    pricing_model: 'freemium',
    pricing: '{}',
    pricing_description: '',
    use_cases_input: '',
    tags: [],
    aliases_input: '',
    official_url: '',
    documentation_url: '',
    hot_rank: 0,
    status: 1,
    featured: false,
    is_online: true,
    access_level: 0,
  }
}

/** AdminTool → 表单状态（标签回填取 tag_slugs；数组字段拼成多行文本） */
export function toolToFormState(tool?: Partial<AdminTool> | null): ToolFormState {
  const base = emptyToolFormState()
  if (!tool) return base
  return {
    name: tool.name ?? base.name,
    slug: tool.slug ?? base.slug,
    icon: tool.icon ?? base.icon,
    description: tool.description ?? base.description,
    category_id:
      typeof tool.category_id === 'number' && tool.category_id > 0
        ? tool.category_id
        : base.category_id,
    difficulty: tool.difficulty || base.difficulty,
    pricing_model: tool.pricing_model || base.pricing_model,
    pricing: tool.pricing ?? base.pricing,
    pricing_description: tool.pricing_description ?? base.pricing_description,
    use_cases_input: formatUseCasesInput(tool.use_cases),
    tags: Array.isArray(tool.tag_slugs) ? [...tool.tag_slugs] : [],
    aliases_input: formatAliasesInput(tool.aliases),
    official_url: tool.official_url ?? base.official_url,
    documentation_url: tool.documentation_url ?? base.documentation_url,
    hot_rank: typeof tool.hot_rank === 'number' && Number.isFinite(tool.hot_rank) ? tool.hot_rank : 0,
    status: tool.status === 0 ? 0 : 1,
    featured: !!tool.featured,
    is_online: tool.is_online !== false,
    access_level:
      typeof tool.access_level === 'number' && Number.isFinite(tool.access_level)
        ? tool.access_level
        : 0,
  }
}

function toInt(value: unknown, fallback = 0): number {
  const n = Number(value)
  return Number.isFinite(n) ? Math.trunc(n) : fallback
}

function toScore(value: unknown, fallback = 1): number {
  if (value === null || value === undefined || value === '') return fallback
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

/** 表单状态 → POST/PUT /tools 请求体（全字段；PUT 为部分更新，发全量即可） */
export function formStateToPayload(form: ToolFormState): ToolWritePayload {
  const pricing = (form.pricing ?? '').trim()
  const categoryId = toInt(form.category_id, 0)
  return {
    name: (form.name ?? '').trim(),
    slug: (form.slug ?? '').trim(),
    icon: (form.icon ?? '').trim(),
    description: form.description ?? '',
    category_id: categoryId > 0 ? categoryId : 0,
    difficulty: form.difficulty || 'beginner',
    pricing_model: form.pricing_model || 'freemium',
    // 后端要求 pricing 为合法 JSON 字符串；空值归一成 '{}'，避免 400 invalid pricing value
    pricing: pricing || '{}',
    pricing_description: form.pricing_description ?? '',
    use_cases: parseUseCasesInput(form.use_cases_input),
    tags: Array.isArray(form.tags) ? [...form.tags] : [],
    aliases: parseAliasesInput(form.aliases_input),
    official_url: (form.official_url ?? '').trim(),
    documentation_url: (form.documentation_url ?? '').trim(),
    hot_rank: toInt(form.hot_rank, 0),
    status: toInt(form.status, 1) === 0 ? 0 : 1,
    featured: !!form.featured,
    is_online: !!form.is_online,
    access_level: Math.max(0, toInt(form.access_level, 0)),
  }
}

/** 保存工具错误的用户提示（409 → slug 已存在；400 → 后端 error.message；其它 → 通用） */
export function describeToolSaveError(error: any): string {
  if (error?.code === 409) return 'slug 已存在'
  if (error?.code === 400) return String(error?.message || '参数不合法')
  return '保存失败，请稍后重试'
}

/** 保存关联错误的用户提示（400 → 后端 error.message，如 invalid relations: ...） */
export function describeRelationsSaveError(error: any): string {
  if (error?.code === 400) return String(error?.message || '关联数据不合法')
  if (error?.code === 404) return '工具不存在或已删除'
  return '保存关联失败，请稍后重试'
}

// ---------------------------------------------------------------------------
// 审核状态 / 动作 / 关联类型文案
// ---------------------------------------------------------------------------
export const REVIEW_ACTION_LABEL: Record<string, string> = {
  approve: '审核通过',
  reject: '审核拒绝',
  request_revision: '退回修改',
}

export function reviewActionLabel(action?: string | null): string {
  if (!action) return '—'
  return REVIEW_ACTION_LABEL[action] || action
}

export const REVIEW_STATUS_LABEL: Record<string, string> = {
  pending: '待审核',
  approved: '已通过',
  rejected: '已拒绝',
  revision_requested: '退回修改',
}

export function reviewStatusLabel(status?: string | null): string {
  if (!status) return '未知'
  return REVIEW_STATUS_LABEL[status] || status
}

export function reviewStatusTone(status?: string | null): AdminTone {
  switch (status) {
    case 'approved':
      return 'moss'
    case 'rejected':
      return 'vermillion'
    case 'revision_requested':
      return 'indigo'
    case 'pending':
      return 'ochre'
    default:
      return 'mute'
  }
}

export const RELATION_TYPE_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'alternative', label: '同类替代' },
  { value: 'complement', label: '搭配使用' },
  { value: 'related', label: '相关' },
]

export const RELATION_TYPE_LABEL: Record<string, string> = {
  alternative: '同类替代',
  complement: '搭配使用',
  related: '相关',
}

export function relationTypeLabel(type?: string | null): string {
  if (!type) return '相关'
  return RELATION_TYPE_LABEL[type] || type
}

export function isValidRelationType(type: unknown): type is string {
  return type === 'alternative' || type === 'complement' || type === 'related'
}

// ---------------------------------------------------------------------------
// 关联编辑
// ---------------------------------------------------------------------------
function toArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : []
}

/** 规整 GET /tools/:id/relations 的响应，保证四个数组恒存在、字段类型稳定 */
export function normalizeRelations(data: any): ToolRelationsData {
  return {
    professions: toArray<any>(data?.professions)
      .map((p) => ({
        profession_id: toInt(p?.profession_id, 0),
        profession_name: String(p?.profession_name ?? ''),
        scene_label: String(p?.scene_label ?? ''),
        reason: String(p?.reason ?? ''),
        sort_order: toInt(p?.sort_order, 0),
      }))
      .filter((p) => p.profession_id > 0),
    articles: toArray<any>(data?.articles)
      .map((a) => ({
        article_id: toInt(a?.article_id, 0),
        title: String(a?.title ?? ''),
        source: a?.source === 'ai' ? 'ai' : 'manual',
        score: toScore(a?.score, 1),
        created_at: String(a?.created_at ?? ''),
      }))
      .filter((a) => a.article_id > 0),
    paths: toArray<any>(data?.paths)
      .map((p) => ({
        path_id: toInt(p?.path_id, 0),
        path_title: String(p?.path_title ?? ''),
        chapter_id: toInt(p?.chapter_id, 0),
        chapter_title: String(p?.chapter_title ?? ''),
        note: String(p?.note ?? ''),
        sort_order: toInt(p?.sort_order, 0),
      }))
      .filter((p) => p.path_id > 0),
    related_tools: toArray<any>(data?.related_tools)
      .map((r) => ({
        related_tool_id: toInt(r?.related_tool_id, 0),
        name: String(r?.name ?? ''),
        slug: String(r?.slug ?? ''),
        icon: String(r?.icon ?? ''),
        relation_type: isValidRelationType(r?.relation_type) ? r.relation_type : 'related',
        note: String(r?.note ?? ''),
        sort_order: toInt(r?.sort_order, 0),
      }))
      .filter((r) => r.related_tool_id > 0),
  }
}

/** 追加行时的 sort_order：当前最大 sort_order + 1（空列表为 1） */
export function nextSortOrder(items?: Array<{ sort_order?: number }> | null): number {
  let max = 0
  for (const item of items || []) {
    const n = Number(item?.sort_order)
    if (Number.isFinite(n) && n > max) max = n
  }
  return max + 1
}

/**
 * 关联编辑状态 → PUT /tools/:id/relations 请求体。
 *
 * 四个键都发（后端语义：出现即整体替换）；每项只带业务字段，
 * 不带 profession_name/title/path_title/chapter_title/name/slug/icon/created_at 等展示字段。
 *
 * ⚠ articles[] 必须保留原始 source 和 score（缺省 manual / 1）：
 * 后端 source 缺省是 manual，丢了会把 source='ai' 的行误改成 manual。
 */
export function buildRelationsPayload(
  state?: Partial<ToolRelationsData> | null
): ToolRelationsPayload {
  const s = state || {}
  return {
    professions: toArray<any>(s.professions).map((p) => ({
      profession_id: toInt(p?.profession_id, 0),
      scene_label: String(p?.scene_label ?? ''),
      reason: String(p?.reason ?? ''),
      sort_order: toInt(p?.sort_order, 0),
    })),
    articles: toArray<any>(s.articles).map((a) => ({
      article_id: toInt(a?.article_id, 0),
      source: a?.source === 'ai' ? 'ai' : 'manual',
      score: toScore(a?.score, 1),
    })),
    paths: toArray<any>(s.paths).map((p) => ({
      path_id: toInt(p?.path_id, 0),
      chapter_id: toInt(p?.chapter_id, 0),
      note: String(p?.note ?? ''),
      sort_order: toInt(p?.sort_order, 0),
    })),
    related_tools: toArray<any>(s.related_tools).map((r) => ({
      related_tool_id: toInt(r?.related_tool_id, 0),
      relation_type: isValidRelationType(r?.relation_type) ? r.relation_type : 'related',
      note: String(r?.note ?? ''),
      sort_order: toInt(r?.sort_order, 0),
    })),
  }
}

/** 统一的日期时间展示 */
export function formatAdminDateTime(value?: string | null): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return d.toLocaleString('zh-CN', { hour12: false })
}

/** 统一的日期展示 */
export function formatAdminDate(value?: string | null): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return d.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
}
