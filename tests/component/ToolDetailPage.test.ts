import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick, reactive } from 'vue'
import type { Tool } from '~/types/tool'

const mocks = vi.hoisted(() => ({
  getById: vi.fn(),
  toolUsage: vi.fn(),
  setContext: vi.fn(),
  assistant: null as any,
  getFavorites: vi.fn(),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
}))

vi.mock('~/app/lib/api', () => ({
  toolApi: { getById: mocks.getById },
  aiApi: { toolUsage: mocks.toolUsage },
  userApi: {
    getFavorites: mocks.getFavorites,
    addFavorite: mocks.addFavorite,
    removeFavorite: mocks.removeFavorite,
  },
}))

vi.mock('~/composables/useAssistant', async () => {
  const { ref } = await import('vue')
  const open = ref(false)
  mocks.assistant = { open, setContext: mocks.setContext }
  return { useAssistant: () => mocks.assistant }
})

import ToolDetailPage from '~/pages/tools/[slug].vue'
import { useToolFavorites } from '~/composables/useToolFavorites'
import { STATIC_USAGE_GUIDE } from '~/app/lib/toolDetailState'

const NuxtLinkStub = {
  name: 'NuxtLink',
  props: ['to'],
  template: '<a :href="to"><slot /></a>',
}

function makeTool(over: Partial<Tool> = {}): Tool {
  return {
    id: 7,
    name: 'Midjourney',
    slug: 'midjourney',
    icon: '🎨',
    description: 'AI 图像生成工具，擅长高质量艺术风格与概念图。',
    official_url: 'https://www.midjourney.com',
    documentation_url: 'https://docs.midjourney.com',
    pricing: JSON.stringify({ price: '$10/月', features: ['无限生成', '高分辨率输出'] }),
    pricing_description: '价格示例说明',
    category_id: 2,
    category_name: '图像类',
    difficulty: 'intermediate',
    pricing_model: 'paid',
    use_cases: ['概念草图', '海报与 KV'],
    tags: ['图像生成', '设计'],
    tag_slugs: ['image-gen', 'design'],
    aliases: [],
    hot_rank: 7,
    // 故意塞旧假值，页面不得渲染
    rating: 4.8,
    review_count: 2300,
    view_count: 1560,
    featured: true,
    status: 1,
    is_online: true,
    created_at: '2026-11-16T00:00:00+08:00',
    updated_at: '2026-12-18T00:00:00+08:00',
    related_professions: [
      {
        id: 1,
        name: '设计师',
        slug: 'designer',
        risk_level: 'high',
        risk_score: 70,
        scene_label: '概念图',
        reason: '常用',
      },
      {
        id: 2,
        name: '文案策划',
        slug: 'copywriter',
        risk_level: 'medium',
        risk_score: 55,
        scene_label: '配图',
        reason: '提效',
      },
    ],
    related_articles: [
      {
        id: 30519,
        title: 'Midjourney V7 发布',
        source_name: '机器之心',
        published_at: '2026-12-18T00:00:00+08:00',
      },
    ],
    related_paths: [
      { id: 1, title: 'AI 绘画与视觉设计', slug: 'ai-painting', note: '第 3 章会用到' },
    ],
    related_chapters: [
      {
        id: 4,
        path_id: 1,
        path_title: 'AI 绘画与视觉设计',
        title: 'Midjourney 实战',
        order_index: 3,
        note: '推荐工具',
      },
    ],
    related_tools: [
      {
        id: 9,
        name: 'DALL·E 3',
        slug: 'dall-e-3',
        icon: '🖼️',
        description: '上手更简单，直接用自然语言出图',
        pricing_model: 'paid',
        relation_type: 'alternative',
        note: '同类替代',
      },
      {
        id: 11,
        name: 'Runway',
        slug: 'runway',
        icon: '🎬',
        description: '出图后直接生成动态视频',
        pricing_model: 'freemium',
        relation_type: 'complement',
        note: '搭配使用',
      },
    ],
    ...over,
  }
}

function emptyRelatedTool(): Tool {
  return makeTool({
    related_professions: [],
    related_articles: [],
    related_paths: [],
    related_chapters: [],
    related_tools: [],
  })
}

const genericUsage = {
  profession: null,
  tips: ['通用建议一', '通用建议二', '通用建议三'],
  starter_prompt: '通用起手提示词',
  source: 'ai',
  cached: false,
}

const mountedWrappers: Array<{ unmount: () => void }> = []
const toastEvents: any[] = []
const onToast = (event: any) => toastEvents.push(event.detail)

async function settle() {
  await flushPromises()
  await new Promise((resolve) => setTimeout(resolve, 0))
  await flushPromises()
  await nextTick()
}

function stubNuxt(slug: string) {
  const route = reactive({
    path: `/tools/${slug}`,
    params: { slug },
    query: {},
  })
  vi.stubGlobal('useRoute', () => route)
  vi.stubGlobal('definePageMeta', () => {})
  return route
}

async function mountPage(options: { slug?: string; tool?: Tool; route?: any } = {}) {
  const slug = options.slug || 'midjourney'
  const route = options.route || stubNuxt(slug)
  const wrapper = mount(ToolDetailPage, {
    global: { stubs: { NuxtLink: NuxtLinkStub } },
  })
  mountedWrappers.push(wrapper)
  await settle()
  await settle()
  return { wrapper, route }
}

beforeEach(() => {
  Object.values(mocks).forEach((m) => {
    if (typeof (m as any)?.mockReset === 'function') (m as any).mockReset()
  })
  mocks.assistant.open.value = false
  useToolFavorites().reset()
  window.localStorage.clear()
  toastEvents.length = 0
  window.addEventListener('toast:add', onToast)

  mocks.getById.mockResolvedValue(makeTool())
  mocks.toolUsage.mockResolvedValue({ ...genericUsage })
  mocks.getFavorites.mockResolvedValue({
    items: [],
    page: 1,
    page_size: 100,
    total: 0,
    total_pages: 0,
    stats: { articles: 0, professions: 0, learning_paths: 0, tools: 0 },
  })
  mocks.addFavorite.mockResolvedValue({
    success: true,
    favorite: { id: 'fav-1', type: 'tool', target_id: '7', target_title: 'Midjourney' },
  })
  mocks.removeFavorite.mockResolvedValue({ success: true })
})

afterEach(() => {
  while (mountedWrappers.length) mountedWrappers.pop()!.unmount()
  window.removeEventListener('toast:add', onToast)
  vi.unstubAllGlobals()
  window.localStorage.clear()
})

describe('工具详情页 · 正常渲染', () => {
  it('渲染头部/概览/相关/D1 四块（data-testid），字段完整，无旧假值', async () => {
    const { wrapper } = await mountPage()
    const text = wrapper.text()

    expect(wrapper.find('[data-testid="tool-header"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="tool-overview"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="tool-usage"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="tool-related"]').exists()).toBe(true)

    // 头部：icon / 名称 / 分类名 / 难度 / 价格标签 / 标签
    expect(text).toContain('Midjourney')
    expect(text).toContain('图像类')
    expect(text).toContain('进阶')
    expect(text).toContain('付费')
    expect(text).toContain('图像生成')
    expect(text).toContain('设计')
    expect(wrapper.find('.detail-icon').text()).toBe('🎨')

    // 概览：描述 / 适用场景 / 价格明细 / 基本信息
    expect(text).toContain('AI 图像生成工具，擅长高质量艺术风格与概念图。')
    expect(text).toContain('概念草图')
    expect(text).toContain('海报与 KV')
    expect(text).toContain('标准方案')
    expect(text).toContain('$10/月')
    expect(text).toContain('无限生成')
    expect(text).toContain('价格示例说明')
    expect(text).toContain('2026.11.16')

    // 评测占位：头部评分区 + ④ 评测区块都显示「暂无评测」
    expect(text).toContain('暂无评测')
    expect(text.split('暂无评测').length - 1).toBeGreaterThanOrEqual(2)

    // 操作链接
    const official = wrapper.find('a[href="https://www.midjourney.com"]')
    expect(official.exists()).toBe(true)
    expect(official.attributes('target')).toBe('_blank')
    expect(wrapper.find('a[href="https://docs.midjourney.com"]').exists()).toBe(true)

    // 相关链接
    expect(wrapper.find('a[href="/professions/1"]').exists()).toBe(true)
    expect(wrapper.find('a[href="/professions/2"]').exists()).toBe(true)
    expect(wrapper.find('a[href="/articles/30519"]').exists()).toBe(true)
    expect(wrapper.find('a[href="/learning-paths/1"]').exists()).toBe(true)
    expect(wrapper.find('a[href="/learning-paths/1/chapters/4"]').exists()).toBe(true)
    expect(wrapper.find('a[href="/tools/dall-e-3"]').exists()).toBe(true)
    expect(wrapper.find('a[href="/tools/runway"]').exists()).toBe(true)
    expect(text).toContain('Midjourney V7 发布')
    expect(text).toContain('机器之心')
    expect(text).toContain('2026.12.18')
    expect(text).toContain('AI 绘画与视觉设计')
    expect(text).toContain('Midjourney 实战')
    expect(text).toContain('同类替代')
    expect(text).toContain('搭配使用')
    expect(text).toContain('免费增值')
    expect(text).toContain('风险高')

    // 不出现旧假值 / 旧写死分类 / 受欢迎度 / 浏览
    expect(text).not.toContain('4.8')
    expect(text).not.toContain('2300')
    expect(text).not.toContain('1560')
    expect(text).not.toContain('受欢迎度')
    expect(text).not.toContain('工 具 分 类')
    expect(text).not.toContain('浏览')

    // 收藏按钮初始态
    const favBtn = wrapper.findAll('button').find((b) => b.text() === '☆ 收藏')
    expect(favBtn).toBeTruthy()
    expect(favBtn!.attributes('aria-pressed')).toBe('false')
  })

  it('分档价格（free + Plus）与免费不可用试用（free.available=false）都能渲染', async () => {
    mocks.getById.mockResolvedValue(
      makeTool({
        pricing: JSON.stringify({
          free: { available: false, trial: '5天试用' },
          plus: { name: 'Plus', price: '$20/月', features: ['无限对话', 'GPT-4访问'] },
        }),
      })
    )
    const { wrapper } = await mountPage()
    const text = wrapper.text()
    expect(text).toContain('免费版')
    expect(text).toContain('暂不可用')
    expect(text).toContain('试用：5天试用')
    expect(text).toContain('Plus')
    expect(text).toContain('$20/月')
    expect(text).toContain('GPT-4访问')
  })

  it('5 个关联数组全空 → 4 条空态文案逐字出现，且页面没有任何 /tools/<slug> 链接（无伪关联）', async () => {
    mocks.getById.mockResolvedValue(emptyRelatedTool())
    const { wrapper } = await mountPage()
    const text = wrapper.text()

    expect(text).toContain('暂无适用职业')
    expect(text).toContain('暂无相关资讯')
    expect(text).toContain('暂无相关学习内容')
    expect(text).toContain('暂无相关工具')

    const toolLinks = wrapper.findAll('a[href^="/tools/"]')
    expect(toolLinks).toHaveLength(0)
  })

  it('关联字段缺失 / null 时按空数组处理，不白屏', async () => {
    const broken = makeTool()
    ;(broken as any).related_professions = undefined
    ;(broken as any).related_articles = null
    ;(broken as any).related_paths = undefined
    ;(broken as any).related_chapters = null
    ;(broken as any).related_tools = undefined
    mocks.getById.mockResolvedValue(broken)

    const { wrapper } = await mountPage()
    const text = wrapper.text()
    expect(text).toContain('Midjourney')
    expect(text).toContain('暂无适用职业')
    expect(text).toContain('暂无相关资讯')
    expect(text).toContain('暂无相关学习内容')
    expect(text).toContain('暂无相关工具')
    expect(wrapper.findAll('a[href^="/tools/"]')).toHaveLength(0)
  })
})

describe('工具详情页 · 404 / 错误重试', () => {
  it('404 → 友好空态（已不在卷中 / 可能已被合并 / 查看工具库），不显示旧内容、不调 D1', async () => {
    mocks.getById.mockRejectedValue({
      code: 404,
      message: 'tool not found',
      response: { status: 404 },
    })
    const { wrapper } = await mountPage()
    const text = wrapper.text()

    expect(text).toContain('已不在卷中')
    expect(text).toContain('不存在或已下线')
    expect(text).toContain('可能已被合并')
    expect(text).toContain('查看工具库')
    expect(text.length).toBeGreaterThan(20)
    expect(wrapper.find('[data-testid="tool-header"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="tool-not-found"]').exists()).toBe(true)
    expect(wrapper.findAll('a[href^="/tools/"]')).toHaveLength(0)
    expect(mocks.toolUsage).not.toHaveBeenCalled()
  })

  it('非 404 错误 → 错误态 + 「重试」按钮，点击重试后恢复渲染', async () => {
    mocks.getById
      .mockReset()
      .mockRejectedValueOnce({ code: 500, message: 'server error' })
      .mockResolvedValueOnce(makeTool())

    const { wrapper } = await mountPage()
    expect(wrapper.find('[data-testid="tool-error"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('获取工具详情失败')

    const retryBtn = wrapper.findAll('button').find((b) => b.text() === '重试')
    expect(retryBtn).toBeTruthy()
    await retryBtn!.trigger('click')
    await settle()
    await settle()

    expect(mocks.getById).toHaveBeenCalledTimes(2)
    expect(wrapper.find('[data-testid="tool-header"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Midjourney')
  })
})

describe('工具详情页 · D1 用法卡', () => {
  it('懒加载：先渲染首屏骨架屏，再请求 aiApi.toolUsage；请求在详情之后发出', async () => {
    let resolveUsage!: (value: any) => void
    mocks.toolUsage.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveUsage = resolve
        })
    )

    const route = stubNuxt('midjourney')
    const wrapper = mount(ToolDetailPage, {
      global: { stubs: { NuxtLink: NuxtLinkStub } },
    })
    mountedWrappers.push(wrapper)

    // 挂载瞬间只发了详情请求，D1 尚未发出（等首屏渲染后）
    expect(mocks.getById).toHaveBeenCalledWith('midjourney')
    expect(mocks.toolUsage).not.toHaveBeenCalled()

    await flushPromises()
    await new Promise((resolve) => setTimeout(resolve, 0))
    await flushPromises()

    // 首屏三块已可见，D1 仍在加载（骨架屏）
    expect(wrapper.find('[data-testid="tool-header"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="tool-overview"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="tool-related"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="tool-usage-skeleton"]').exists()).toBe(true)
    expect(mocks.toolUsage).toHaveBeenCalledWith('midjourney')
    expect(mocks.toolUsage.mock.invocationCallOrder[0]).toBeGreaterThan(
      mocks.getById.mock.invocationCallOrder[0]
    )
    expect(route.path).toBe('/tools/midjourney')

    resolveUsage({
      profession: '设计师',
      tips: ['tip1', 'tip2', 'tip3'],
      starter_prompt: '帮我做一张海报',
      source: 'ai',
      cached: false,
    })
    await settle()
    await settle()

    expect(wrapper.find('[data-testid="tool-usage-skeleton"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('tip1')
  })

  it('成功 + profession 非空：个性化标题、为『设计师』生成标注、tips 3-5 条、起手提示词与复制按钮', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })
    mocks.toolUsage.mockResolvedValue({
      profession: '设计师',
      tips: ['tip1', 'tip2', 'tip3', 'tip4'],
      starter_prompt: '帮我为春季发布会设计一张 16:9 主视觉',
      source: 'ai',
      cached: true,
    })

    const { wrapper } = await mountPage()
    const text = wrapper.text()

    expect(text).toContain('在『设计师』岗位上，建议这样用')
    expect(text).toContain('为『设计师』生成')
    expect(text).toContain('tip1')
    expect(text).toContain('tip2')
    expect(text).toContain('tip3')
    expect(text).toContain('tip4')
    expect(text).toContain('帮我为春季发布会设计一张 16:9 主视觉')
    expect(wrapper.find('[data-testid="tool-usage-degraded"]').exists()).toBe(false)

    const copyBtn = wrapper.findAll('button').find((b) => b.text() === '复制')
    expect(copyBtn).toBeTruthy()
    await copyBtn!.trigger('click')
    await flushPromises()

    expect(writeText).toHaveBeenCalledWith('帮我为春季发布会设计一张 16:9 主视觉')
    expect(toastEvents.some((t) => String(t?.message || '').includes('已复制起手提示词'))).toBe(true)
  })

  it('成功 + profession null：通用标题，页面不含「为『…』生成」「在『…』岗位上」', async () => {
    mocks.toolUsage.mockResolvedValue({
      profession: null,
      tips: ['通用建议一', '通用建议二', '通用建议三'],
      starter_prompt: '通用起手提示词',
      source: 'ai',
      cached: false,
    })

    const { wrapper } = await mountPage()
    const text = wrapper.text()

    expect(text).toContain('通用建议一')
    expect(text).toContain('通用起手提示词')
    expect(text).toContain('通用上手建议')
    expect(text).not.toContain('为『设计师』生成')
    expect(text).not.toContain('在『设计师』岗位上')
    expect(text).not.toContain('为『')
    expect(text).not.toContain('在『')
  })

  it("source='fallback'：同结构渲染 tips/起手提示词 + 降级标识", async () => {
    mocks.toolUsage.mockResolvedValue({
      profession: null,
      tips: ['fallback-1', 'fallback-2', 'fallback-3'],
      starter_prompt: 'fallback prompt',
      source: 'fallback',
      cached: false,
    })

    const { wrapper } = await mountPage()
    const text = wrapper.text()

    expect(text).toContain('fallback-1')
    expect(text).toContain('fallback-2')
    expect(text).toContain('fallback-3')
    expect(text).toContain('fallback prompt')
    expect(text).toContain('AI 暂不可用，以下为静态引导')
    expect(wrapper.find('[data-testid="tool-usage-degraded"]').exists()).toBe(true)
    expect(wrapper.findAll('button').some((b) => b.text() === '复制')).toBe(true)
  })

  it('请求失败（超时/网络/code!==200）→ 前端静态引导，不报错不白屏，其它区块正常', async () => {
    mocks.toolUsage.mockRejectedValue({ code: 404, message: 'tool not found' })

    const { wrapper } = await mountPage()
    const text = wrapper.text()

    expect(wrapper.find('[data-testid="tool-header"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="tool-overview"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="tool-related"]').exists()).toBe(true)
    expect(text).toContain('AI 暂不可用，以下为静态引导')
    expect(text).toContain(STATIC_USAGE_GUIDE.tips[0])
    expect(text).toContain(STATIC_USAGE_GUIDE.starterPrompt)
    expect(wrapper.findAll('button').some((b) => b.text() === '复制')).toBe(true)
    expect(wrapper.findAll('button').some((b) => b.text() === '重试')).toBe(true)
  })
})

describe('工具详情页 · 收藏 / 问 AI / 路由切换', () => {
  it('is_favorited=true → 收藏按钮显示「★ 已收藏」aria-pressed=true', async () => {
    mocks.getById.mockResolvedValue(makeTool({ is_favorited: true }))
    const { wrapper } = await mountPage()
    const btn = wrapper.findAll('button').find((b) => b.text() === '★ 已收藏')
    expect(btn).toBeTruthy()
    expect(btn!.attributes('aria-pressed')).toBe('true')
  })

  it('未登录点击收藏 → 登录引导（toast + 页内 /login 链接），不写库、不出现已收藏态', async () => {
    const { wrapper } = await mountPage()
    const favBtn = wrapper.findAll('button').find((b) => b.text() === '☆ 收藏')
    expect(favBtn).toBeTruthy()

    await favBtn!.trigger('click')
    await flushPromises()

    expect(mocks.addFavorite).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('请先登录，再收藏到我的工具箱')
    expect(wrapper.find('a[href="/login"]').exists()).toBe(true)
    expect(toastEvents.some((t) => String(t?.message || '').includes('请先登录'))).toBe(true)
    expect(wrapper.findAll('button').find((b) => b.text().includes('收藏'))?.text()).toBe('☆ 收藏')
  })

  it('加载后 setContext(tool)；点击「问 AI」打开助手并再次带入上下文；卸载清空', async () => {
    const { wrapper } = await mountPage()
    const expectedCtx = {
      type: 'tool',
      id: 7,
      slug: 'midjourney',
      title: 'Midjourney',
      summary: 'AI 图像生成工具，擅长高质量艺术风格与概念图。',
    }

    expect(mocks.setContext).toHaveBeenCalledWith(expectedCtx)

    const askBtn = wrapper.findAll('button').find((b) => b.text().includes('问 AI'))
    expect(askBtn).toBeTruthy()
    await askBtn!.trigger('click')

    expect(mocks.assistant.open.value).toBe(true)
    expect(mocks.setContext).toHaveBeenLastCalledWith(expectedCtx)

    wrapper.unmount()
    // 已从 mountedWrappers 移除，避免重复 unmount
    const idx = mountedWrappers.indexOf(wrapper)
    if (idx >= 0) mountedWrappers.splice(idx, 1)
    expect(mocks.setContext).toHaveBeenLastCalledWith(null)
  })

  it('route.params.slug 变化时重新加载新工具', async () => {
    mocks.getById
      .mockReset()
      .mockResolvedValueOnce(makeTool())
      .mockResolvedValueOnce(
        makeTool({
          id: 1,
          name: 'ChatGPT',
          slug: 'chatgpt',
          description: '对话助手',
          related_professions: [],
          related_articles: [],
          related_paths: [],
          related_chapters: [],
          related_tools: [],
        })
      )
    const route = stubNuxt('midjourney')
    const { wrapper } = await mountPage({ route })
    expect(wrapper.text()).toContain('Midjourney')

    route.params.slug = 'chatgpt'
    await settle()
    await settle()

    expect(mocks.getById).toHaveBeenLastCalledWith('chatgpt')
    expect(wrapper.text()).toContain('ChatGPT')
    expect(mocks.toolUsage).toHaveBeenLastCalledWith('chatgpt')
  })
})
