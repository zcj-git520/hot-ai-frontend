import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import type { Article } from '~/types/article'

vi.mock('~/app/lib/api', () => ({
  userApi: {
    getProfile: vi.fn().mockResolvedValue({ preferences: {} }),
  },
}))

import ArticleReader from '~/app/components/article/ArticleReader.vue'

const NuxtLinkStub = {
  name: 'NuxtLink',
  props: ['to'],
  template: '<a :href="to"><slot /></a>',
}

const baseArticle: Article = {
  id: 30519,
  title: '设计师如何用 AI 出图',
  summary: '摘要',
  content: '正文内容',
  category_name: '动态',
  source_name: '机器之心',
  published_at: '2026-12-18',
  tags: [],
  profession_impacts: [{ profession: '设计师', relevance: 0.8 }],
}

const relatedTools = [
  { id: 7, name: 'Midjourney', slug: 'midjourney', icon: '🎨', description: '高质量艺术风格与概念图' },
  { id: 9, name: 'DALL·E 3', slug: 'dall-e-3', icon: '🖼️', description: '直接用自然语言出图' },
  { id: 11, name: 'Runway', slug: 'runway', icon: '🎬', description: '出图后生成动态短片' },
  { id: 12, name: 'Pika', slug: 'pika', icon: '🎥', description: '第四个不应渲染' },
]

function mountReader(article: Article) {
  return mount(ArticleReader, {
    props: { article, showProgress: false, showToolbar: false },
    global: { stubs: { NuxtLink: NuxtLinkStub } },
  })
}

beforeEach(() => {
  window.scrollTo = vi.fn() as any
})

describe('ArticleReader · 相关工具区块（B10-04）', () => {
  it('渲染「相关工具」区块：最多 3 张迷你卡，含 icon/名称/描述，链接 /tools/<slug>', () => {
    const wrapper = mountReader({ ...baseArticle, related_tools: relatedTools })
    const section = wrapper.find('[data-testid="article-related-tools"]')
    expect(section.exists()).toBe(true)
    expect(section.text()).toContain('相关工具')

    const links = section.findAll('a[href^="/tools/"]')
    expect(links.map((a) => a.attributes('href'))).toEqual([
      '/tools/midjourney',
      '/tools/dall-e-3',
      '/tools/runway',
    ])
    const text = section.text()
    expect(text).toContain('🎨')
    expect(text).toContain('Midjourney')
    expect(text).toContain('高质量艺术风格与概念图')
    expect(text).toContain('DALL·E 3')
    expect(text).toContain('Runway')
    // 第 4 个不渲染
    expect(text).not.toContain('Pika')
    expect(text).not.toContain('第四个不应渲染')
  })

  it('区块位于 RelevanceBar 之后、footer 之前', () => {
    const wrapper = mountReader({ ...baseArticle, related_tools: relatedTools })
    const html = wrapper.html()
    const relevanceIdx = html.indexOf('本 文 影 响')
    const relatedIdx = html.indexOf('相关工具')
    const footerIdx = html.indexOf('reader-footer')
    expect(relevanceIdx).toBeGreaterThan(-1)
    expect(relatedIdx).toBeGreaterThan(-1)
    expect(footerIdx).toBeGreaterThan(-1)
    expect(relevanceIdx).toBeLessThan(relatedIdx)
    expect(relatedIdx).toBeLessThan(footerIdx)
  })

  it('related_tools 为 [] → 不渲染该区块、无 /tools/ 链接', () => {
    const wrapper = mountReader({ ...baseArticle, related_tools: [] })
    expect(wrapper.find('[data-testid="article-related-tools"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('相关工具')
    expect(wrapper.findAll('a[href^="/tools/"]')).toHaveLength(0)
  })

  it('related_tools 缺省 → 不渲染该区块', () => {
    const wrapper = mountReader({ ...baseArticle })
    expect(wrapper.find('[data-testid="article-related-tools"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('相关工具')
  })

  it('is_locked=true 时不渲染相关工具（与 RelevanceBar 一致）', () => {
    const wrapper = mountReader({
      ...baseArticle,
      is_locked: true,
      related_tools: relatedTools,
    })
    expect(wrapper.find('[data-testid="article-related-tools"]').exists()).toBe(false)
    expect(wrapper.findAll('a[href^="/tools/"]')).toHaveLength(0)
  })

  it('过滤缺 slug/name 的非法项', () => {
    const wrapper = mountReader({
      ...baseArticle,
      related_tools: [
        { id: 1, name: '', slug: '', icon: '' },
        { id: 2, name: 'ChatGPT', slug: 'chatgpt', icon: '🤖' },
      ] as any,
    })
    const links = wrapper.findAll('a[href^="/tools/"]')
    expect(links).toHaveLength(1)
    expect(links[0].attributes('href')).toBe('/tools/chatgpt')
  })
})
