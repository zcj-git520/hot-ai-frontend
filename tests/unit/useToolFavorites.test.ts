import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Tool } from '~/types/tool'

const mocks = vi.hoisted(() => ({
  getFavorites: vi.fn(),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
}))

vi.mock('~/app/lib/api', () => ({
  userApi: {
    getFavorites: mocks.getFavorites,
    addFavorite: mocks.addFavorite,
    removeFavorite: mocks.removeFavorite,
  },
}))

import { createToolFavorites } from '~/composables/useToolFavorites'

function makeTool(over: Partial<Tool> = {}): Tool {
  return {
    id: 5,
    name: 'ChatGPT',
    slug: 'chatgpt',
    icon: '🤖',
    description: '对话助手',
    official_url: '',
    documentation_url: '',
    pricing: '',
    pricing_description: '',
    category_id: 1,
    category_name: '对话类',
    difficulty: 'beginner',
    pricing_model: 'freemium',
    use_cases: [],
    tags: [],
    tag_slugs: [],
    aliases: [],
    hot_rank: 1,
    rating: 0,
    review_count: 0,
    view_count: 0,
    featured: false,
    status: 1,
    is_online: true,
    created_at: '',
    updated_at: '',
    ...over,
  }
}

const login = () => window.localStorage.setItem('token', 'test-token')
const logout = () => window.localStorage.removeItem('token')

beforeEach(() => {
  mocks.getFavorites.mockReset()
  mocks.addFavorite.mockReset()
  mocks.removeFavorite.mockReset()
  logout()
})

afterEach(() => {
  logout()
})

describe('useToolFavorites · 未登录', () => {
  it('未登录 toggleFavorite 返回 need-login，不发任何请求', async () => {
    const fav = createToolFavorites()
    const result = await fav.toggleFavorite(makeTool())
    expect(result).toBe('need-login')
    expect(mocks.addFavorite).not.toHaveBeenCalled()
    expect(mocks.removeFavorite).not.toHaveBeenCalled()
    expect(fav.isFavorited(5)).toBe(false)
  })
})

describe('useToolFavorites · 收藏 / 取消（契约 1–3）', () => {
  it('收藏：乐观置为已收藏，用 data.favorite.id 记映射', async () => {
    login()
    mocks.addFavorite.mockResolvedValue({
      success: true,
      favorite: { id: 'fav-uuid-1', type: 'tool', target_id: '5', target_title: 'ChatGPT' },
    })
    const fav = createToolFavorites()
    const tool = makeTool()

    const result = await fav.toggleFavorite(tool)
    expect(result).toBe('added')
    expect(mocks.addFavorite).toHaveBeenCalledWith({
      type: 'tool',
      target_id: '5',
      target_title: 'ChatGPT',
      target_summary: '对话助手',
    })
    expect(fav.isFavorited(5)).toBe(true)
    expect(fav.favoriteIds.value['5']).toBe('fav-uuid-1')
  })

  it('收藏失败：回滚乐观更新', async () => {
    login()
    mocks.addFavorite.mockRejectedValue({ code: 500 })
    const fav = createToolFavorites()

    const result = await fav.toggleFavorite(makeTool())
    expect(result).toBe('error')
    expect(fav.isFavorited(5)).toBe(false)
  })

  it('取消收藏：DELETE 传 favorite 行 id（不是 tool id）', async () => {
    login()
    mocks.getFavorites.mockResolvedValue({
      items: [{ id: 'fav-uuid-9', type: 'tool', target_id: '5', target_title: 'ChatGPT' }],
      page: 1,
      page_size: 100,
      total: 1,
      total_pages: 1,
      stats: { articles: 0, professions: 0, learning_paths: 0, tools: 1 },
    })
    mocks.removeFavorite.mockResolvedValue({ success: true })
    const fav = createToolFavorites()

    await fav.loadFavorites()
    expect(fav.loaded.value).toBe(true)
    expect(fav.isFavorited(5)).toBe(true)
    expect(fav.favoriteIds.value['5']).toBe('fav-uuid-9')

    const result = await fav.toggleFavorite(makeTool())
    expect(result).toBe('removed')
    expect(mocks.removeFavorite).toHaveBeenCalledWith('fav-uuid-9')
    expect(fav.isFavorited(5)).toBe(false)
    expect(fav.favoriteIds.value['5']).toBeUndefined()
  })

  it('取消收藏时映射缺失 → 先 loadFavorites 找到行 id 再 DELETE', async () => {
    login()
    mocks.getFavorites.mockResolvedValue({
      items: [{ id: 'fav-uuid-7', type: 'tool', target_id: '5' }],
      page: 1,
      page_size: 100,
      total: 1,
      total_pages: 1,
      stats: { articles: 0, professions: 0, learning_paths: 0, tools: 1 },
    })
    mocks.removeFavorite.mockResolvedValue({ success: true })
    const fav = createToolFavorites()
    // 只通过 is_favorited 同步到「已收藏」，没有 favorite 行 id
    fav.syncFromTools([makeTool({ is_favorited: true })])
    expect(fav.isFavorited(5)).toBe(true)
    expect(fav.favoriteIds.value['5']).toBeUndefined()

    const result = await fav.toggleFavorite(makeTool())
    expect(result).toBe('removed')
    expect(mocks.removeFavorite).toHaveBeenCalledWith('fav-uuid-7')
  })

  it('DELETE 返回 404 也视为已删除', async () => {
    login()
    mocks.removeFavorite.mockRejectedValue({ code: 404, response: { status: 404 } })
    const fav = createToolFavorites()
    fav.syncFromTools([makeTool({ is_favorited: true })])
    // 直接给映射，绕过 loadFavorites
    fav.favoriteIds.value = { '5': 'fav-row-id' }

    const result = await fav.toggleFavorite(makeTool())
    expect(result).toBe('removed')
    expect(fav.isFavorited(5)).toBe(false)
    expect(fav.favoriteIds.value['5']).toBeUndefined()
  })

  it('DELETE 网络 / 5xx / 400 错误：回滚乐观更新', async () => {
    login()
    mocks.removeFavorite.mockRejectedValue({ code: 400 })
    const fav = createToolFavorites()
    fav.syncFromTools([makeTool({ is_favorited: true })])
    fav.favoriteIds.value = { '5': 'fav-row-id' }

    const result = await fav.toggleFavorite(makeTool())
    expect(result).toBe('error')
    expect(fav.isFavorited(5)).toBe(true)
    expect(fav.favoriteIds.value['5']).toBe('fav-row-id')
  })
})

describe('useToolFavorites · syncFromTools', () => {
  it('is_favorited === true 同步进集合，false 移除，缺键（匿名）不动', () => {
    const fav = createToolFavorites()
    fav.syncFromTools([makeTool({ id: 1, is_favorited: true }), makeTool({ id: 2, is_favorited: false })])
    expect(fav.isFavorited(1)).toBe(true)
    expect(fav.isFavorited(2)).toBe(false)

    fav.syncFromTools([makeTool({ id: 1, is_favorited: false })])
    expect(fav.isFavorited(1)).toBe(false)

    fav.syncFromTools([makeTool({ id: 1, is_favorited: true })])
    // 匿名请求没有 is_favorited 键 → 不应清掉本地态
    fav.syncFromTools([makeTool({ id: 1 })])
    expect(fav.isFavorited(1)).toBe(true)
  })
})
