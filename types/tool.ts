export type PricingModel = 'free' | 'freemium' | 'paid' | 'opensource'

export interface ToolCategory {
  id: number
  name: string
  slug: string
  icon: string
  description: string
  sort_order: number
  featured: boolean
  status: number
  tool_count: number
  created_at: string
  updated_at: string
}

/** 工具卡片 / 详情里的「适用职业」小卡（列表截前 3 个，详情为全量） */
export interface ProfessionChip {
  id: number
  name: string
  slug: string
  risk_level: string
  risk_score: number
  scene_label: string
  reason: string
}

/** 工具详情的「相关工具」（来自 tool_relations） */
export interface RelatedTool {
  id: number
  name: string
  slug: string
  icon: string
  description: string
  pricing_model: PricingModel
  relation_type: 'alternative' | 'complement' | 'related'
  note: string
}

export interface RelatedArticle {
  id: number
  title: string
  source_name: string
  published_at: string
}

export interface RelatedPath {
  id: number
  title: string
  slug: string
  note: string
}

export interface RelatedChapter {
  id: number
  path_id: number
  path_title: string
  title: string
  order_index: number
  note: string
}

export interface Tool {
  id: number
  name: string
  slug: string
  icon: string
  description: string
  official_url: string
  documentation_url: string
  pricing: string
  pricing_description: string
  category_id: number
  category_name: string
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  pricing_model: PricingModel
  use_cases: string[]
  /** 标签名数组（展示用） */
  tags: string[]
  /** 标签 slug 数组（与 tags 按位等长，筛选传 ?tag= 用） */
  tag_slugs: string[]
  aliases: string[]
  hot_rank: number
  rating: number
  review_count: number
  view_count: number
  featured: boolean
  status: number
  is_online: boolean
  /** 仅登录请求返回；匿名请求无该键（按 ?? false 处理） */
  is_favorited?: boolean
  /** 仅列表项：适用职业 chips（≤3） */
  profession_chips?: ProfessionChip[]
  /** 以下为详情专属 */
  related_professions?: ProfessionChip[]
  related_articles?: RelatedArticle[]
  related_paths?: RelatedPath[]
  related_chapters?: RelatedChapter[]
  related_tools?: RelatedTool[]
  created_at: string
  updated_at: string
}

export interface ToolListResponse {
  code: number
  message: string
  data: {
    list: Tool[]
    total: number
    page: number
    page_size: number
  }
}

export interface ToolDetailResponse {
  code: number
  message: string
  data: Tool
}

export interface ToolCategoryListResponse {
  code: number
  message: string
  data: ToolCategory[]
}

export interface RecommendTool extends Tool {
  scene_label: string
  reason: string
  sort_order: number
}

export interface ToolRecommendResponse {
  code: number
  message: string
  data: {
    profession: { id: number; name: string; slug: string; risk_level: string; risk_score: number } | null
    list: RecommendTool[]
    total: number
  }
}

/** D1 工具用法 —— POST /api/ai/tool-usage 的 data */
export interface ToolUsageData {
  profession: string | null
  tips: string[]
  starter_prompt: string
  source: 'ai' | 'fallback'
  cached: boolean
}

export interface FavoriteItem {
  id: string
  type: string
  target_id: string
  target_title: string
  target_summary?: string
  tags?: string[] | null
  note?: string
  created_at: string
  updated_at?: string
  user_id?: string
}

export interface FavoriteListData {
  items: FavoriteItem[]
  page: number
  page_size: number
  total: number
  total_pages: number
  stats: { articles: number; professions: number; learning_paths: number; tools: number }
}

export interface FavoriteAddData {
  success: boolean
  favorite: FavoriteItem
}

// ===========================================================================
// Admin 工具管理（T14 / T22）—— GET/POST/PUT/DELETE /api/admin/tools*
// ===========================================================================

export type ToolReviewStatus = 'pending' | 'approved' | 'rejected' | 'revision_requested'
export type ToolReviewAction = 'approve' | 'reject' | 'request_revision' | string
export type ToolRelationType = 'alternative' | 'complement' | 'related'

/** Admin 工具对象（adminToolView，附录 B.2；无 popularity） */
export interface AdminTool {
  id: number
  name: string
  slug: string
  icon: string
  description: string
  official_url: string
  documentation_url: string
  pricing: string
  pricing_description: string
  category_id: number
  category_name: string
  difficulty: string
  pricing_model: string
  use_cases: string[]
  /** 标签名数组（展示用） */
  tags: string[]
  /** 标签 slug 数组（与 tags 按位等长，表单回填取这个） */
  tag_slugs: string[]
  aliases: string[]
  hot_rank: number
  rating: number
  review_count: number
  view_count: number
  featured: boolean
  status: number
  is_online: boolean
  external_id?: string | null
  created_by?: string | null
  updated_by?: string | null
  created_at: string
  updated_at: string
  deleted_at?: string | null
  review_status: ToolReviewStatus | string
  submitted_at?: string | null
  submitted_by: string
  revision_reason: string
  access_level: number
}

export interface AdminToolListData {
  list: AdminTool[]
  total: number
  page: number
  page_size: number
}

export interface ToolReviewRecord {
  id: number
  tool_id: number
  admin_id: string
  action: ToolReviewAction
  reason: string
  created_at: string
}

export interface AdminToolDetailData {
  tool: AdminTool
  reviews: ToolReviewRecord[]
}

/** POST /tools、PUT /tools/:id 的请求体（PUT 为部分更新，出现即写） */
export interface ToolWritePayload {
  name: string
  slug: string
  icon: string
  description: string
  category_id: number
  difficulty: string
  pricing_model: string
  pricing: string
  pricing_description: string
  use_cases: string[]
  tags: string[]
  aliases: string[]
  official_url: string
  documentation_url: string
  hot_rank: number
  status: number
  featured: boolean
  is_online: boolean
  access_level: number
}

/** GET /tools/:id/relations（带展示名便利键） */
export interface ToolRelationProfession {
  profession_id: number
  profession_name: string
  scene_label: string
  reason: string
  sort_order: number
}

export interface ToolRelationArticle {
  article_id: number
  title: string
  source: 'ai' | 'manual' | string
  score: number
  created_at: string
}

export interface ToolRelationPath {
  path_id: number
  path_title: string
  chapter_id: number
  chapter_title: string
  note: string
  sort_order: number
}

export interface ToolRelationRelatedTool {
  related_tool_id: number
  name: string
  slug: string
  icon: string
  relation_type: ToolRelationType | string
  note: string
  sort_order: number
}

export interface ToolRelationsData {
  professions: ToolRelationProfession[]
  articles: ToolRelationArticle[]
  paths: ToolRelationPath[]
  related_tools: ToolRelationRelatedTool[]
}

/** PUT /tools/:id/relations 的请求体（四键各自整体替换；只含业务字段） */
export interface ToolRelationsPayload {
  professions: Array<{
    profession_id: number
    scene_label: string
    reason: string
    sort_order: number
  }>
  articles: Array<{
    article_id: number
    source: string
    score: number
  }>
  paths: Array<{
    path_id: number
    chapter_id: number
    note: string
    sort_order: number
  }>
  related_tools: Array<{
    related_tool_id: number
    relation_type: string
    note: string
    sort_order: number
  }>
}
