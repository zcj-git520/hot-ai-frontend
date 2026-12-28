import { describe, it, expect, vi, afterEach } from 'vitest'
import { effectScope, nextTick, reactive } from 'vue'
import { useArticleListState } from '~/app/composables/useArticleListState'
import { buildListLink, parseListState } from '~/app/lib/articleListState'

/**
 * 假 route / router —— 只实现 composable 真正用到的那几个字段。
 * router.push 会同步改写 route.query，模拟 vue-router 的真实行为。
 */
function createHarness(initialQuery: Record<string, any> = {}) {
  const route = reactive({ query: { ...initialQuery } as Record<string, any> })
  const fetchList = vi.fn(async () => {})
  const router = {
    push: vi.fn((to: { path: string; query: Record<string, string> }) => {
      route.query = { ...to.query }
      return Promise.resolve()
    }),
  }

  const scope = effectScope()
  let api!: ReturnType<typeof useArticleListState>
  scope.run(() => {
    api = useArticleListState({ route, router, fetchList })
  })

  return { route, router, fetchList, api, scope }
}

let scope: ReturnType<typeof effectScope> | null = null
afterEach(() => {
  scope?.stop()
  scope = null
})

describe('useArticleListState', () => {
  it('初始状态从 URL 读出（刷新 / 直接打开带页码的链接）', () => {
    const h = createHarness({ page: '3' })
    scope = h.scope
    expect(h.api.currentPage.value).toBe(3)
    expect(h.fetchList).toHaveBeenCalledTimes(1)
    expect(h.fetchList.mock.calls[0][0]).toMatchObject({ page: 3 })
  })

  it('goToPage 把新页码写进 URL，并按新状态重新取数', async () => {
    const h = createHarness()
    scope = h.scope

    h.api.goToPage(5)
    await nextTick()

    expect(h.router.push).toHaveBeenCalledWith({ path: '/articles', query: { page: '5' } })
    expect(h.api.currentPage.value).toBe(5)
    expect(h.fetchList).toHaveBeenCalledTimes(2)
    expect(h.fetchList.mock.calls[1][0]).toMatchObject({ page: 5 })
  })

  it('切分类时页码回到第 1 页', async () => {
    const h = createHarness({ page: '4' })
    scope = h.scope

    h.api.setCategory('ai')
    await nextTick()

    // 第 1 页是默认值，不写进 query —— URL 保持干净
    expect(h.router.push).toHaveBeenCalledWith({
      path: '/articles',
      query: { category: 'ai' },
    })
    expect(h.api.currentPage.value).toBe(1)
    expect(h.api.activeCategory.value).toBe('ai')
  })

  it('搜索时页码回到第 1 页，关键词写进 URL', async () => {
    const h = createHarness({ page: '3' })
    scope = h.scope

    h.api.setKeyword('GPT')
    await nextTick()

    expect(h.router.push).toHaveBeenCalledWith({
      path: '/articles',
      query: { keyword: 'GPT' },
    })
    expect(h.api.currentPage.value).toBe(1)
    expect(h.api.keyword.value).toBe('GPT')
  })

  it('输入框里没点检索的字不会被 URL 变化冲掉', async () => {
    const h = createHarness()
    scope = h.scope

    h.api.keywordInput.value = '还没提交的草稿'
    h.api.goToPage(2)
    await nextTick()

    expect(h.api.keywordInput.value).toBe('还没提交的草稿')
  })

  it('URL 被外部改动（浏览器后退）时状态跟着同步', async () => {
    const h = createHarness()
    scope = h.scope

    h.route.query = { page: '3' }
    await nextTick()

    expect(h.api.currentPage.value).toBe(3)
    expect(h.fetchList).toHaveBeenCalledTimes(2)
  })

  it('URL 没变就不重复取数', async () => {
    const h = createHarness()
    scope = h.scope

    h.route.query = { page: '1' }
    await nextTick()

    expect(h.fetchList).toHaveBeenCalledTimes(1)
  })

  it('文章链接带上列表状态，详情页能原样跳回来', async () => {
    const h = createHarness({ page: '3', category: 'ai' })
    scope = h.scope

    const link = h.api.articleLink(123)
    expect(link).toBe('/articles/123?page=3&category=ai')

    // 详情页用它生成「返回资讯列表」的目标地址
    const backTo = buildListLink(parseListState({ page: '3', category: 'ai' }))
    expect(backTo).toBe('/articles?page=3&category=ai')

    // 回到列表页 → 仍然停在第 3 页、同一个分类
    const back = createHarness(parseListState({ page: '3', category: 'ai' }))
    scope?.stop()
    scope = back.scope
    expect(back.api.currentPage.value).toBe(3)
    expect(back.api.activeCategory.value).toBe('ai')
    expect(back.fetchList.mock.calls[0][0]).toMatchObject({ page: 3, category: 'ai' })
  })
})
