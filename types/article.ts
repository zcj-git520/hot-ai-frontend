/**
 * 文章实体 - 来自 content-svc /api/articles/:id
 *
 * 字段多为可空：后端可能省略空值或老数据缺字段
 */
export interface Article {
  id: string | number
  title: string
  summary?: string
  /** 纯文本 + Markdown 混排，详见 useArticleRender */
  content?: string
  category_name?: string
  category_code?: string
  source_name?: string
  author?: string
  published_at?: string
  view_count?: number
  comment_count?: number
  like_count?: number
  tags?: string[]
  original_url?: string
  /** 相关工具（≤3，仅在线工具；来自 article_tool_relation） */
  related_tools?: Array<{
    id: number
    name: string
    slug: string
    icon?: string
    description?: string
  }>

  // ===== 访问控制 (由后端 access 引擎在响应时填充) =====
  access_level?: number           // DB 字段：0=游客 1=登录 2=会员
  is_locked?: boolean             // 访问级别不足时为 true
  required_level?: number         // 需要的最低 level
  required_level_name?: string    // "游客" / "普通用户" / "会员"

  // ===== AI 编辑层（后端 articles 表的 AI 列） =====
  /** AI 相关度：direct / indirect / unrelated */
  ai_directness?: string
  /** 与 AI 的相关性评分 0~1 */
  ai_relevance_score?: number
  /** AI 判断的置信度 0~1 */
  ai_confidence?: number
  /** 深度分级：surface / technical / research */
  depth_level?: string
  /** 深度评分 0~1 */
  depth_score?: number
  /** AI 编辑按语要点（最多 3 条） */
  key_points?: string[]
  /** AI 的判断理由 */
  ai_reason?: string
  /** AI 提取的关键词 */
  keywords?: string[]
  /** 本文影响的职业与相关度 */
  profession_impacts?: Array<{
    profession: string
    relevance: number
    reason?: string
  }>

  // ===== 译文状态 =====
  /** ok / partial / failed / blocked / unknown */
  translation_status?: string
  /** 英文原文（译文不可用时展示） */
  title_en?: string
  summary_en?: string
  content_en?: string

  locked?: {                      // 不够级别时返回的占位卡
    is_locked: boolean
    required_level: number
    required_level_name: string
    title: string
    message: string
    cta: string                   // "登录后阅读" / "升级会员"
  }
}
