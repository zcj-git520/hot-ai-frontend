export {}

declare global {
  interface Window {
    nuxtApp?: any
  }
}

declare module '#app' {
  interface PageMeta {
    middleware?: string | string[]
  }
}

declare module 'nitropack' {
  interface NitroRouteConfig {
    ssr?: boolean
  }
}

// 工具相关类型
declare module 'nitropack' {
  interface NitroRouteConfig {
    ssr?: boolean
  }
}

// 工具API类型（与 types/tool.ts 保持一致）
declare global {
  type PricingModel = 'free' | 'freemium' | 'paid' | 'opensource'

  interface ProfessionChip {
    id: number
    name: string
    slug: string
    risk_level: string
    risk_score: number
    scene_label: string
    reason: string
  }

  interface RelatedTool {
    id: number
    name: string
    slug: string
    icon: string
    description: string
    pricing_model: PricingModel
    relation_type: 'alternative' | 'complement' | 'related'
    note: string
  }

  interface RelatedArticle {
    id: number
    title: string
    source_name: string
    published_at: string
  }

  interface RelatedPath {
    id: number
    title: string
    slug: string
    note: string
  }

  interface RelatedChapter {
    id: number
    path_id: number
    path_title: string
    title: string
    order_index: number
    note: string
  }

  interface ToolCategory {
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

  interface Tool {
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
    tags: string[]
    tag_slugs: string[]
    aliases: string[]
    hot_rank: number
    rating: number
    review_count: number
    view_count: number
    featured: boolean
    status: number
    is_online: boolean
    is_favorited?: boolean
    profession_chips?: ProfessionChip[]
    related_professions?: ProfessionChip[]
    related_articles?: RelatedArticle[]
    related_paths?: RelatedPath[]
    related_chapters?: RelatedChapter[]
    related_tools?: RelatedTool[]
    created_at: string
    updated_at: string
  }

  interface ToolListResponse {
    code: number
    message: string
    data: {
      list: Tool[]
      total: number
      page: number
      page_size: number
    }
  }

  interface ToolDetailResponse {
    code: number
    message: string
    data: Tool
  }

  interface ToolCategoryListResponse {
    code: number
    message: string
    data: ToolCategory[]
  }
}
