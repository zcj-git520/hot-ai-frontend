import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import TransitionSuite from '~/components/profession/TransitionSuite.vue'

const NuxtLinkStub = {
  name: 'NuxtLink',
  props: ['to'],
  template: '<a :href="to"><slot /></a>',
}

const cards = [
  {
    slug: 'midjourney',
    name: 'Midjourney',
    icon: '🎨',
    pricing_model: 'paid',
    reason: '设计师 · 转型必备 —— 概念图与风格探索首选',
  },
  {
    slug: 'dall-e-3',
    name: 'DALL·E 3',
    icon: '🖼️',
    pricing_model: 'paid',
    reason: '设计师 · 入门友好 —— 直接用自然语言出图',
  },
  {
    slug: 'runway',
    name: 'Runway',
    icon: '🎬',
    pricing_model: 'freemium',
    reason: '设计师 · 补齐视频能力 —— 出图后生成动态短片',
  },
]

describe('TransitionSuite · 推荐工具卡（recommended_tool_cards）', () => {
  it('渲染可点击卡片：a[href="/tools/<slug>"]、icon、名称、价格标签、理由、「暂无评测」', () => {
    const wrapper = mount(TransitionSuite, {
      props: { professionId: 1, advice: { recommended_tool_cards: cards } },
      global: { stubs: { NuxtLink: NuxtLinkStub } },
    })

    const links = wrapper.findAll('a[href^="/tools/"]')
    expect(links.map((a) => a.attributes('href'))).toEqual([
      '/tools/midjourney',
      '/tools/dall-e-3',
      '/tools/runway',
    ])

    const text = wrapper.text()
    expect(text).toContain('推 荐 工 具')
    expect(text).toContain('🎨')
    expect(text).toContain('Midjourney')
    expect(text).toContain('DALL·E 3')
    expect(text).toContain('付费')
    expect(text).toContain('免费增值')
    expect(text).toContain('设计师 · 转型必备 —— 概念图与风格探索首选')
    expect(text).toContain('设计师 · 补齐视频能力 —— 出图后生成动态短片')
    // 每张卡评分区固定「暂无评测」
    expect(text.split('暂无评测').length - 1).toBe(3)
    expect(text).not.toContain('4.8')
    expect(text).not.toContain('2300')
  })

  it('recommended_tool_cards 为空 → 回落旧 recommended_tools 纯文本（不渲染卡片链接）', () => {
    const wrapper = mount(TransitionSuite, {
      props: {
        professionId: 1,
        advice: {
          recommended_tool_cards: [],
          recommended_tools: ['Midjourney', 'ChatGPT'],
        },
      },
      global: { stubs: { NuxtLink: NuxtLinkStub } },
    })
    const text = wrapper.text()
    expect(text).toContain('推 荐 工 具')
    expect(text).toContain('Midjourney')
    expect(text).toContain('ChatGPT')
    expect(wrapper.findAll('a[href^="/tools/"]')).toHaveLength(0)
  })

  it('缺 recommended_tool_cards 键 + 有旧 recommended_tools → 回落纯文本', () => {
    const wrapper = mount(TransitionSuite, {
      props: { advice: { recommended_tools: ['Cursor'] } },
      global: { stubs: { NuxtLink: NuxtLinkStub } },
    })
    expect(wrapper.text()).toContain('Cursor')
    expect(wrapper.findAll('a[href^="/tools/"]')).toHaveLength(0)
  })

  it('cards 与旧字段都为空 → 不渲染「推荐工具」行、不报错', () => {
    const wrapper = mount(TransitionSuite, {
      props: { advice: { recommended_tool_cards: [], recommended_tools: [] } },
      global: { stubs: { NuxtLink: NuxtLinkStub } },
    })
    expect(wrapper.text()).not.toContain('推 荐 工 具')
    expect(wrapper.findAll('a[href^="/tools/"]')).toHaveLength(0)
  })

  it('过滤掉非法卡片项（缺 slug / name）', () => {
    const wrapper = mount(TransitionSuite, {
      props: {
        advice: {
          recommended_tool_cards: [
            { slug: '', name: 'Bad' },
            { slug: 'chatgpt', name: 'ChatGPT', pricing_model: 'freemium' },
          ] as any,
        },
      },
      global: { stubs: { NuxtLink: NuxtLinkStub } },
    })
    const links = wrapper.findAll('a[href^="/tools/"]')
    expect(links).toHaveLength(1)
    expect(links[0].attributes('href')).toBe('/tools/chatgpt')
    expect(wrapper.text()).toContain('ChatGPT')
    expect(wrapper.text()).not.toContain('Bad')
  })
})
