import { ref } from 'vue'
import { userApi } from '~/app/lib/api'
import { useAuth } from '~/composables/useAuth'
import type { Tool } from '~/types/tool'

/**
 * 工具收藏状态（全站单例，T17 列表页 / T18 详情页 / T20 我的工具箱共用）。
 *
 * 契约（见 contract-answers-frontend.md 1–3）：
 * - POST /api/user/favorites → data.favorite.id 才是 favorite 行 id（UUID）
 * - GET  /api/user/favorites?type=tool&page=1&page_size=100 → target_id(工具 id 字符串) → favorite.id 映射
 * - DELETE /api/user/favorites/{favorite.id} → 200；404 视为已删除；其它错误回滚乐观更新
 * - 列表 / 详情的 is_favorited（登录请求才返回）是收藏态的权威来源
 */
export type ToggleFavoriteResult = 'added' | 'removed' | 'need-login' | 'error'

function hasLoginToken(): boolean {
  try {
    const auth = useAuth()
    if (auth?.isAuthenticated?.value) return true
    if (auth?.token?.value) return true
  } catch {
    // 非 Nuxt 运行时（如单测）——回落到 localStorage
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return !!window.localStorage.getItem('token')
    }
  } catch {
    // localStorage 不可用
  }
  return false
}

function isNotFoundError(err: any): boolean {
  return (
    err?.code === 404 ||
    err?.status === 404 ||
    err?.response?.status === 404 ||
    err?.response?.data?.code === 404
  )
}

export function createToolFavorites() {
  /** 工具 id（字符串）→ favorite 行 id（UUID，DELETE 用） */
  const favoriteIds = ref<Record<string, string>>({})
  /** 已收藏的工具 id（字符串）集合 —— 卡片展示态 */
  const favoritedIds = ref<Set<string>>(new Set())
  const loaded = ref(false)

  let loadPromise: Promise<void> | null = null

  const setFavorited = (toolId: string, on: boolean) => {
    const next = new Set(favoritedIds.value)
    if (on) next.add(toolId)
    else next.delete(toolId)
    favoritedIds.value = next
  }

  const setFavoriteRowId = (toolId: string, favoriteId: string | null) => {
    const next: Record<string, string> = { ...favoriteIds.value }
    if (favoriteId) next[toolId] = favoriteId
    else delete next[toolId]
    favoriteIds.value = next
  }

  /**
   * 用列表 / 推荐接口返回的 is_favorited 同步本地收藏态。
   * 匿名请求没有该键（undefined）→ 跳过，不动本地态；
   * 登录请求明确返回 false 的项也会从集合移除（列表是权威来源）。
   */
  const syncFromTools = (tools: Tool[]) => {
    if (!Array.isArray(tools) || tools.length === 0) return
    let next: Set<string> | null = null

    for (const tool of tools) {
      if (!tool || tool.id === undefined || tool.id === null) continue
      if (typeof tool.is_favorited !== 'boolean') continue
      if (!next) next = new Set(favoritedIds.value)
      const toolId = String(tool.id)
      if (tool.is_favorited) next.add(toolId)
      else next.delete(toolId)
    }

    if (next) favoritedIds.value = next
  }

  /** 拉全量工具收藏（page_size=100），重建 target_id → favorite.id 映射。 */
  const loadFavorites = async (): Promise<void> => {
    if (!hasLoginToken()) return
    if (loadPromise) return loadPromise

    loadPromise = (async () => {
      try {
        const res: any = await userApi.getFavorites({ type: 'tool', page: 1, pageSize: 100 })
        const items: any[] = Array.isArray(res?.items)
          ? res.items
          : Array.isArray(res?.data?.items)
            ? res.data.items
            : []

        const map: Record<string, string> = {}
        for (const item of items) {
          if (!item) continue
          if (item.type && item.type !== 'tool') continue
          const targetId =
            item.target_id !== undefined && item.target_id !== null ? String(item.target_id) : ''
          const rowId = item.id !== undefined && item.id !== null ? String(item.id) : ''
          if (!targetId || !rowId) continue
          map[targetId] = rowId
        }

        favoriteIds.value = map
        favoritedIds.value = new Set(Object.keys(map))
        loaded.value = true
      } catch {
        // 静默：保留当前本地态；下次调用可重试
      } finally {
        loadPromise = null
      }
    })()

    return loadPromise
  }

  const isFavorited = (toolId: number | string): boolean => {
    return favoritedIds.value.has(String(toolId))
  }

  const toggleFavorite = async (tool: Tool): Promise<ToggleFavoriteResult> => {
    if (!hasLoginToken()) return 'need-login'
    if (!tool || tool.id === undefined || tool.id === null) return 'error'

    const toolId = String(tool.id)
    const wasFavorited = favoritedIds.value.has(toolId)

    // 乐观更新
    setFavorited(toolId, !wasFavorited)

    if (!wasFavorited) {
      // 收藏
      try {
        const res: any = await userApi.addFavorite({
          type: 'tool',
          target_id: toolId,
          target_title: tool.name || '',
          target_summary: tool.description || '',
        })
        const favoriteRowId = res?.favorite?.id ?? res?.data?.favorite?.id
        if (favoriteRowId !== undefined && favoriteRowId !== null && String(favoriteRowId)) {
          setFavoriteRowId(toolId, String(favoriteRowId))
        }
        return 'added'
      } catch {
        setFavorited(toolId, false)
        return 'error'
      }
    }

    // 取消收藏：DELETE 必须用 favorite 行 id
    let favoriteRowId = favoriteIds.value[toolId]
    if (!favoriteRowId) {
      await loadFavorites()
      favoriteRowId = favoriteIds.value[toolId]
    }
    if (!favoriteRowId) {
      // 映射里找不到 → 回滚并重新拉一次
      setFavorited(toolId, true)
      await loadFavorites()
      return 'error'
    }

    try {
      await userApi.removeFavorite(favoriteRowId)
      setFavoriteRowId(toolId, null)
      return 'removed'
    } catch (err: any) {
      if (isNotFoundError(err)) {
        // 404 也当作已删除
        setFavoriteRowId(toolId, null)
        return 'removed'
      }
      setFavorited(toolId, true)
      return 'error'
    }
  }

  /** 退出登录 / 切换账号时清空本地态。 */
  const reset = () => {
    favoriteIds.value = {}
    favoritedIds.value = new Set()
    loaded.value = false
  }

  return {
    favoriteIds,
    favoritedIds,
    loaded,
    syncFromTools,
    loadFavorites,
    isFavorited,
    toggleFavorite,
    reset,
  }
}

/**
 * 全站共用同一份收藏状态（同 useAssistant 的单例做法）。
 * 列表页同步进集合的收藏态，详情页 / 我的工具箱直接读到。
 */
let shared: ReturnType<typeof createToolFavorites> | null = null

export const useToolFavorites = () => {
  if (!shared) {
    shared = createToolFavorites()
  }
  return shared
}
