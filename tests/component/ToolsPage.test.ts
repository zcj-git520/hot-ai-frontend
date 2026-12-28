import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'
import type { RecommendTool, Tool } from '~/types/tool'

const mocks = vi.hoisted(() => ({
  getCategories: vi.fn(),
  getList: vi.fn(),
  getRecommend: vi.fn(),
  getById: vi.fn(),
  getFavorites: vi.fn(),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
  auth: null as any,
  assistant: { setContext: vi.fn() },
}))

vi.mock('~/app/lib/api', () => ({
  toolApi: {
    getCategories: mocks.getCategories,
    getList: mocks.getList,
    getRecommend: mocks.getRecommend,
    getById: mocks.getById,
  },
  userApi: {
    getFavorites: mocks.getFavorites,
    addFavorite: mocks.addFavorite,
    removeFavorite: mocks.removeFavorite,
  },
}))

vi.mock('~/composables/useAuth', async () => {
  const { ref } = await import('vue')
  const isAuthenticated = ref(false)
  const token = ref<string | null>(null)
  const user = ref(null)
  mocks.auth = { isAuthenticated, token, user }
  return {
    useAuth: () => ({
      isAuthenticated,
      token,
      user,
      restoreAuth: () => {
        const saved = typeof window !== 'undefined' ? window.localStorage.getItem('token') : null
        token.value = saved || null
        isAuthenticated.value = !!saved
      },
    }),
  }
})

vi.mock('~/composables/useAssistant', () => ({
  useAssistant: () => mocks.assistant,
}))

import ToolsPage from '~/pages/tools/index.vue'
import { useToolFavorites } from '~/composables/useToolFavorites'

const NuxtLinkStub = {
  name: 'NuxtLink',
  props: ['to'],
  template: '<a :href="to"><slot /></a>',
}

const CATEGORIES = [
  { id: 1, name: '对话类', slug: 'chat', tool_count: 3 },
  { id: 2, name: '图像类', slug: 'image', tool_count: 2 },
  { id: 6, name: '其他类', slug: 'other', tool_count: 0 },
]

function makeTool(over: Partial<Tool> = {}): Tool {
  return {
    id: 10,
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
    tags: ['大语言模型', '对话'],
    tag_slugs: ['llm', 'chat'],
    aliases: [],
    hot_rank: 1,
    rating: 0,
    review_count: 0,
    view_count: 0,
    featured: false,
    status: 1,
    is_online: true,
    profession_chips: [],
    created_at: '',
    updated_at: '',
    ...over,
  }
}

function makeRecommendTool(over: Partial<RecommendTool> = {}): RecommendTool {
  return {
    ...makeTool({ id: 20, name: 'Midjourney', slug: 'midjourney', icon: '🎨', pricing_model: 'paid' }),
    scene_label: '概念图',
    reason: '设计师的首选出图工具',
    sort_order: 1,
    ...over,
  }
}

interface HarnessOptions {
  query?: Record<string, any>
  list?: () => any
}

const mountedWrappers: Array<{ unmount: () => void }> = []

async function mountPage(options: HarnessOptions = {}) {
  const route = reactive({ path: '/tools', query: { ...(options.query || {}) } })
  const router = {
    replace: vi.fn((to: { path: string; query: Record<string, string> }) => {
      route.query = { ...to.query }
      return Promise.resolve()
    }),
  }
  vi.stubGlobal('useRoute', () => route)
  vi.stubGlobal('useRouter', () => router)
  vi.stubGlobal('definePageMeta', () => {})

  mocks.getList.mockImplementation((params: any) => {
    if (params?.pageSize === 50) {
      // 标签候选请求：无筛选全量
      return Promise.resolve({
        list: [makeTool(), makeTool({ id: 11, name: 'Midjourney', slug: 'midjourney' })],
        total: 2,
        page: 1,
        page_size: 50,
      })
    }
    return options.list ? options.list() : Promise.resolve({ list: [makeTool()], total: 1, page: 1, page_size: 24 })
  })

  const wrapper = mount(ToolsPage, {
    global: {
      stubs: { NuxtLink: NuxtLinkStub },
    },
  })
  mountedWrappers.push(wrapper)
  await flushPromises()
  await flushPromises()
  return { wrapper, route, router }
}

beforeEach(() => {
  window.localStorage.clear()
  mocks.getCategories.mockReset().mockResolvedValue(CATEGORIES)
  mocks.getList.mockReset()
  mocks.getRecommend.mockReset().mockResolvedValue({ profession: null, list: [], total: 0 })
  mocks.getFavorites.mockReset().mockResolvedValue({
    items: [],
    page: 1,
    page_size: 100,
    total: 0,
    total_pages: 0,
    stats: { articles: 0, professions: 0, learning_paths: 0, tools: 0 },
  })
  mocks.addFavorite.mockReset()
  mocks.removeFavorite.mockReset()
  useToolFavorites().reset()
})

afterEach(() => {
  while (mountedWrappers.length) mountedWrappers.pop()!.unmount()
  vi.unstubAllGlobals()
  window.localStorage.clear()
})

describe('ToolsPage · 初始加载与 URL query', () => {
  it('从 URL query 初始化并请求：category_id=7 保留成 7，非法枚举丢弃', async () => {
    const { wrapper } = await mountPage({
      query: { category_id: '7', search: '写作', pricing_model: 'xxx', sort_by: 'rating' },
      list: () => Promise.resolve({ list: [], total: 0, page: 1, page_size: 24 }),
    })

    const listCalls = mocks.getList.mock.calls
      .map((c: any[]) => c[0])
      .filter((p: any) => p.pageSize === 24)
    expect(listCalls[0]).toMatchObject({
      page: 1,
      pageSize: 24,
      categoryId: 7,
      search: '写作',
      sortBy: 'rating',
    })
    expect(listCalls[0].pricingModel).toBeUndefined()
    expect(mocks.getCategories).toHaveBeenCalledTimes(1)

    // 空结果 → 空态文案 + 清空筛选按钮
    expect(wrapper.text()).toContain('没有找到相关工具')
    expect(wrapper.text()).toContain('清空筛选')
    // 0 工具分类不展示
    expect(wrapper.text()).not.toContain('其他类')
    expect(wrapper.text()).toContain('对话类')
  })

  it('显示「共 N 个工具」并渲染工具卡片', async () => {
    const { wrapper } = await mountPage({ list: () => Promise.resolve({ list: [makeTool()], total: 19, page: 1, page_size: 24 }) })
    expect(wrapper.text()).toContain('共 19 个工具')
    expect(wrapper.text()).toContain('ChatGPT')
    expect(wrapper.text()).toContain('暂无评测')
    expect(wrapper.find('a[href="/tools/chatgpt"]').exists()).toBe(true)
  })

  it('点击「清空筛选」→ router.replace 写回空 query 并恢复列表', async () => {
    let empty = true
    const { wrapper, router } = await mountPage({
      query: { category_id: '7' },
      list: () => {
        if (empty) return Promise.resolve({ list: [], total: 0, page: 1, page_size: 24 })
        return Promise.resolve({ list: [makeTool()], total: 19, page: 1, page_size: 24 })
      },
    })
    expect(wrapper.text()).toContain('没有找到相关工具')

    empty = false
    const clearBtn = wrapper.findAll('button').find((b) => b.text() === '清空筛选')
    expect(clearBtn).toBeTruthy()
    await clearBtn!.trigger('click')
    await flushPromises()
    await flushPromises()

    expect(router.replace).toHaveBeenCalledWith({ path: '/tools', query: {} })
    // 清空后重新按默认参数取数
    const lastCall = mocks.getList.mock.calls
      .map((c: any[]) => c[0])
      .filter((p: any) => p.pageSize === 24)
      .pop()
    expect(lastCall.categoryId).toBeUndefined()
    expect(wrapper.text()).toContain('共 19 个工具')
    expect(wrapper.text()).not.toContain('没有找到相关工具')
  })

  it('浏览器后退 / query 变化时按新 query 重新请求（watch route.query）', async () => {
    const { route } = await mountPage({})
    const before = mocks.getList.mock.calls.filter((c: any[]) => c[0].pageSize === 24).length

    route.query = { category_id: '2', difficulty: 'advanced' }
    await flushPromises()
    await flushPromises()

    const calls = mocks.getList.mock.calls.map((c: any[]) => c[0]).filter((p: any) => p.pageSize === 24)
    expect(calls.length).toBe(before + 1)
    expect(calls[calls.length - 1]).toMatchObject({ categoryId: 2, difficulty: 'advanced', page: 1, pageSize: 24 })
  })
})

describe('ToolsPage · 推荐条与收藏', () => {
  it('未登录：不调用 getRecommend，不显示推荐条', async () => {
    const { wrapper } = await mountPage({})
    expect(mocks.getRecommend).not.toHaveBeenCalled()
    expect(wrapper.text()).not.toContain('推荐')
  })

  it('登录且有主职业：显示「为『设计师』推荐」条，并同步 is_favorited 收藏态', async () => {
    window.localStorage.setItem('token', 'test-token')
    const tool = makeTool({ id: 10, is_favorited: true })
    const reco = makeRecommendTool({ id: 20, is_favorited: false })
    mocks.getFavorites.mockResolvedValue({
      items: [{ id: 'fav-row-10', type: 'tool', target_id: '10', target_title: 'ChatGPT' }],
      page: 1,
      page_size: 100,
      total: 1,
      total_pages: 1,
      stats: { articles: 0, professions: 0, learning_paths: 0, tools: 1 },
    })
    mocks.getRecommend.mockResolvedValue({
      profession: { id: 1, name: '设计师', slug: 'designer', risk_level: 'high', risk_score: 70 },
      list: [reco],
      total: 1,
    })

    const { wrapper } = await mountPage({
      list: () => Promise.resolve({ list: [tool], total: 1, page: 1, page_size: 24 }),
    })

    expect(mocks.getRecommend).toHaveBeenCalledTimes(1)
    const text = wrapper.text()
    expect(text).toContain('为『设计师』推荐')
    expect(text).toContain('Midjourney')
    expect(text).toContain('设计师的首选出图工具')
    expect(wrapper.find('a[href="/tools/midjourney"]').exists()).toBe(true)

    // 列表项 is_favorited=true → 卡片显示已收藏
    const favBtn = wrapper.findAll('button').find((b) => b.text().includes('收藏'))
    expect(favBtn?.text()).toBe('★ 已收藏')
  })

  it('未登录点击收藏 → 登录引导，不写库、不出现已收藏态', async () => {
    const { wrapper } = await mountPage({
      list: () => Promise.resolve({ list: [makeTool()], total: 1, page: 1, page_size: 24 }),
    })
    const favBtn = wrapper.findAll('button').find((b) => b.text() === '☆ 收藏')
    expect(favBtn).toBeTruthy()

    await favBtn!.trigger('click')
    await flushPromises()

    expect(mocks.addFavorite).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('请先登录，再收藏到我的工具箱')
    expect(wrapper.find('a[href="/login"]').exists()).toBe(true)
    // 仍为未收藏态
    expect(wrapper.findAll('button').find((b) => b.text().includes('收藏'))?.text()).toBe('☆ 收藏')
  })
})
