/**
 * 个人中心「我的工具箱」：把收藏列表（favorites，type='tool'）与工具列表按 id 合并。
 *
 * 纯函数，不依赖 Nuxt runtime，可直接单测。
 */
import type { FavoriteItem, Tool } from '~/types/tool'

export interface ToolboxItem {
  /** tools.id 的字符串（favorites.target_id） */
  toolId: string
  /** favorite 行 id（DELETE /api/user/favorites/:id 用）；缺失时为空串 */
  favoriteId: string
  name: string
  icon: string
  /** 工具 slug；找不到对应工具时为空串 */
  slug: string
  pricingModel: string
  description: string
  /** 是否能拼出 /tools/:slug 链接（下线/已删工具 → false，仅展示标题） */
  linked: boolean
}

/**
 * 合并收藏与工具：
 * - 以收藏列表顺序为准（与 GET /api/user/favorites 的 created_at DESC 一致）；
 * - 只保留 type='tool'（或 type 缺省）的收藏；
 * - target_id（string）→ tool.id；找不到对应工具（下线/删除）时仍保留条目，但 linked=false、
 *   name 回落到收藏快照的 target_title；
 * - 不产生重复条目（同一 tool_id 只保留第一条）。
 */
export function joinFavoriteTools(
  items?: Array<Partial<FavoriteItem>> | null,
  tools?: Array<Partial<Tool>> | null
): ToolboxItem[] {
  const byId = new Map<string, Partial<Tool>>()
  for (const tool of Array.isArray(tools) ? tools : []) {
    if (!tool || tool.id === undefined || tool.id === null) continue
    byId.set(String(tool.id), tool)
  }

  const seen = new Set<string>()
  const out: ToolboxItem[] = []

  for (const item of Array.isArray(items) ? items : []) {
    if (!item) continue
    if (item.type && item.type !== 'tool') continue
    if (item.target_id === undefined || item.target_id === null) continue

    const toolId = String(item.target_id)
    if (seen.has(toolId)) continue
    seen.add(toolId)

    const tool = byId.get(toolId)
    const name = String(tool?.name || item.target_title || '').trim() || `工具 #${toolId}`
    const icon = String(tool?.icon || '').trim() || name.charAt(0) || '·'
    const slug = tool?.slug ? String(tool.slug) : ''

    out.push({
      toolId,
      favoriteId: item.id !== undefined && item.id !== null ? String(item.id) : '',
      name,
      icon,
      slug,
      pricingModel: tool?.pricing_model ? String(tool.pricing_model) : '',
      description: tool?.description ? String(tool.description) : '',
      linked: !!slug,
    })
  }

  return out
}
