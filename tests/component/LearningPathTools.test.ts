import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'

const mocks = vi.hoisted(() => ({
  getById: vi.fn(),
  getChapters: vi.fn(),
}))

vi.mock('~/app/lib/api', () => ({
  learningPathApi: {
    getById: mocks.getById,
    getChapters: mocks.getChapters,
  },
}))

import LearningPathPage from '~/pages/learning-paths/[id].vue'
import ChapterPage from '~/pages/learning-paths/[pathId]/chapters/[chapterId].vue'

const NuxtLinkStub = {
  name: 'NuxtLink',
  props: ['to'],
  template: '<a :href="to"><slot /></a>',
}

const mountedWrappers: Array<{ unmount: () => void }> = []

function stubRoute(params: Record<string, string>) {
  const route = reactive({ path: '/x', params, query: {} })
  vi.stubGlobal('useRoute', () => route)
  vi.stubGlobal('definePageMeta', () => {})
  return route
}

async function mountPage(component: any) {
  const wrapper = mount(component, {
    global: { stubs: { NuxtLink: NuxtLinkStub } },
  })
  mountedWrappers.push(wrapper)
  await flushPromises()
  await flushPromises()
  await flushPromises()
  return wrapper
}

const pathData = {
  id: 1,
  title: 'AI 绘画与视觉设计',
  description: '路径描述',
  difficulty: 'beginner',
  estimated_days: 7,
  estimated_hours: 6,
  student_count: 120,
  learning_goals: [],
  target_audience: [],
  tools: [
    { id: 7, name: 'Midjourney', slug: 'midjourney', icon: '🎨', note: '核心工具', sort_order: 1 },
    { id: 1, name: 'ChatGPT', slug: 'chatgpt', icon: '🤖', note: '', sort_order: 2 },
  ],
  chapters_view: [
    {
      id: 4,
      title: '第 4 章 实战',
      tools: [{ id: 11, name: 'Runway', slug: 'runway', icon: '🎬' }],
    },
  ],
}

const chapters = [
  {
    id: 3,
    title: '第 3 章 基础',
    description: '',
    content_type: 'article',
    estimated_hours: 1,
    order_index: 3,
    is_locked: false,
    tools: [],
  },
  {
    id: 4,
    title: '第 4 章 实战',
    description: '实战章节',
    content: '# 第 4 章 实战\n正文段落',
    content_type: 'article',
    estimated_hours: 2,
    order_index: 4,
    is_locked: false,
    external_links: ['https://example.com/resource'],
    tools: [
      { id: 7, name: 'Midjourney', slug: 'midjourney', icon: '🎨', note: '进阶' },
      { id: 8, name: 'Stable Diffusion', slug: 'stable-diffusion', icon: '🖼️', note: '' },
    ],
  },
]

beforeEach(() => {
  mocks.getById.mockReset()
  mocks.getChapters.mockReset()
})

afterEach(() => {
  while (mountedWrappers.length) mountedWrappers.pop()!.unmount()
  vi.unstubAllGlobals()
})

describe('学习路径详情 ·「本路径会用到」（B11-04）', () => {
  it('头部渲染「本路径会用到」工具行：只取路径级 tools，链接集合一致', async () => {
    stubRoute({ id: '1' })
    mocks.getById.mockResolvedValue({ ...pathData })
    mocks.getChapters.mockResolvedValue(chapters)

    const wrapper = await mountPage(LearningPathPage)
    const text = wrapper.text()

    expect(text).toContain('本路径会用到')
    expect(text).toContain('Midjourney')
    expect(text).toContain('ChatGPT')
    expect(text).toContain('核心工具')

    const links = wrapper.findAll('a[href^="/tools/"]')
    expect(links.map((a) => a.attributes('href'))).toEqual([
      '/tools/midjourney',
      '/tools/chatgpt',
    ])
    // 章节级工具（Runway）不得混入「本路径会用到」
    expect(text).not.toContain('Runway')
    expect(wrapper.find('a[href="/tools/runway"]').exists()).toBe(false)
  })

  it('路径级 tools 为空 / 缺省 → 隐藏「本路径会用到」整行，不渲染空标题', async () => {
    stubRoute({ id: '1' })
    mocks.getById.mockResolvedValue({ ...pathData, tools: [] })
    mocks.getChapters.mockResolvedValue(chapters)

    const wrapper = await mountPage(LearningPathPage)
    expect(wrapper.text()).not.toContain('本路径会用到')
    expect(wrapper.findAll('a[href^="/tools/"]')).toHaveLength(0)

    mocks.getById.mockResolvedValue({ ...pathData, tools: undefined })
    const wrapper2 = await mountPage(LearningPathPage)
    expect(wrapper2.text()).not.toContain('本路径会用到')
    expect(wrapper2.findAll('a[href^="/tools/"]')).toHaveLength(0)
  })
})

describe('章节页 · 右侧「推荐工具」（B11-05）', () => {
  it('在「相关资源」下方渲染「推荐工具」：链接集合与本章 tools 一致', async () => {
    stubRoute({ pathId: '1', chapterId: '4' })
    mocks.getById.mockResolvedValue({ ...pathData })
    mocks.getChapters.mockResolvedValue(chapters)

    const wrapper = await mountPage(ChapterPage)
    const text = wrapper.text()

    expect(text).toContain('相 关 资 源')
    expect(text).toContain('推荐工具')
    expect(text).toContain('进阶')

    const links = wrapper.findAll('a[href^="/tools/"]')
    expect(links.map((a) => a.attributes('href'))).toEqual([
      '/tools/midjourney',
      '/tools/stable-diffusion',
    ])

    // DOM 顺序：相关资源 在 推荐工具 之前（同在右侧 aside）
    const html = wrapper.html()
    const resIdx = html.indexOf('相 关 资 源')
    const toolIdx = html.indexOf('推荐工具')
    expect(resIdx).toBeGreaterThan(-1)
    expect(toolIdx).toBeGreaterThan(resIdx)
  })

  it('本章 tools 为空 → 不渲染「推荐工具」区块（相关资源仍正常）', async () => {
    stubRoute({ pathId: '1', chapterId: '3' })
    mocks.getById.mockResolvedValue({ ...pathData })
    mocks.getChapters.mockResolvedValue([
      { ...chapters[0], external_links: ['https://example.com/resource'] },
    ])

    const wrapper = await mountPage(ChapterPage)
    expect(wrapper.text()).toContain('相 关 资 源')
    expect(wrapper.text()).not.toContain('推荐工具')
    expect(wrapper.findAll('a[href^="/tools/"]')).toHaveLength(0)
  })
})
