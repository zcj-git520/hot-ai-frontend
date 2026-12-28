import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import ToolCard from '~/components/ToolCard.vue'
import type { ProfessionChip, Tool } from '~/types/tool'

const NuxtLinkStub = {
  name: 'NuxtLink',
  props: ['to'],
  template: '<a :href="to"><slot /></a>',
}

const globalOpts = { stubs: { NuxtLink: NuxtLinkStub } }

function makeChip(over: Partial<ProfessionChip> = {}): ProfessionChip {
  return {
    id: 1,
    name: '设计师',
    slug: 'designer',
    risk_level: 'high',
    risk_score: 70,
    scene_label: '概念图',
    reason: '常用',
    ...over,
  }
}

function makeTool(over: Partial<Tool> = {}): Tool {
  return {
    id: 1,
    name: 'Midjourney',
    slug: 'midjourney',
    icon: '🎨',
    description: '以艺术风格见长的 AI 图像生成工具。',
    official_url: 'https://example.com',
    documentation_url: 'https://example.com/docs',
    pricing: '{}',
    pricing_description: '付费',
    category_id: 2,
    category_name: '图像类',
    difficulty: 'intermediate',
    pricing_model: 'paid',
    use_cases: ['海报'],
    tags: ['图像生成', '设计', '绘画', '多余标签'],
    tag_slugs: ['image-gen', 'design', 'painting', 'extra'],
    aliases: [],
    hot_rank: 1,
    rating: 4.8,
    review_count: 2300,
    view_count: 15267,
    featured: true,
    status: 1,
    is_online: true,
    profession_chips: [
      makeChip({ id: 1, name: '设计师', risk_level: 'high' }),
      makeChip({ id: 2, name: '产品经理', risk_level: 'medium' }),
      makeChip({ id: 3, name: '市场运营', risk_level: 'low' }),
      makeChip({ id: 4, name: '不该出现的第四个职业', risk_level: 'extreme' }),
    ],
    created_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-01T00:00:00Z',
    ...over,
  }
}

describe('ToolCard · 内容渲染', () => {
  it('展示 icon、名称、描述、分类名、价格标签、难度、标签（前 3 个）、适用职业（前 3 个）', () => {
    const tool = makeTool()
    const wrapper = mount(ToolCard, { props: { tool }, global: globalOpts })
    const text = wrapper.text()

    expect(text).toContain('🎨')
    expect(text).toContain('Midjourney')
    expect(text).toContain('以艺术风格见长的 AI 图像生成工具。')
    expect(text).toContain('图像类')
    expect(text).not.toContain('工 具 分 类')
    expect(text).toContain('付费')
    expect(text).toContain('进阶')

    expect(text).toContain('图像生成')
    expect(text).toContain('设计')
    expect(text).toContain('绘画')
    expect(text).not.toContain('多余标签')

    expect(text).toContain('设计师')
    expect(text).toContain('产品经理')
    expect(text).toContain('市场运营')
    expect(text).not.toContain('不该出现的第四个职业')
  })

  it('评分区固定显示「暂无评测」，不出现 rating / review_count / view_count / 受欢迎度', () => {
    const wrapper = mount(ToolCard, { props: { tool: makeTool() }, global: globalOpts })
    const text = wrapper.text()

    expect(text).toContain('暂无评测')
    expect(text).not.toContain('4.8')
    expect(text).not.toContain('2300')
    expect(text).not.toContain('15267')
    expect(text).not.toContain('受欢迎度')
    expect(text).not.toContain('阅')
  })

  it('icon 缺省时用名称首字；无 profession_chips 时不渲染「适用」行', () => {
    const wrapper = mount(ToolCard, {
      props: {
        tool: makeTool({ icon: '', name: 'Cursor', profession_chips: [] }),
      },
      global: globalOpts,
    })
    const text = wrapper.text()
    expect(text).toContain('C')
    expect(text).not.toContain('适用')
  })

  it('整卡链接指向 /tools/<slug>', () => {
    const wrapper = mount(ToolCard, { props: { tool: makeTool() }, global: globalOpts })
    const link = wrapper.find('a')
    expect(link.exists()).toBe(true)
    expect(link.attributes('href')).toBe('/tools/midjourney')
  })

  it('各价格模式 / 难度映射为中文标签', () => {
    expect(
      mount(ToolCard, {
        props: { tool: makeTool({ pricing_model: 'free', difficulty: 'beginner' }) },
        global: globalOpts,
      }).text()
    ).toContain('免费')
    expect(
      mount(ToolCard, {
        props: { tool: makeTool({ pricing_model: 'freemium', difficulty: 'advanced' }) },
        global: globalOpts,
      }).text()
    ).toContain('免费增值')
    expect(
      mount(ToolCard, {
        props: { tool: makeTool({ pricing_model: 'opensource' }) },
        global: globalOpts,
      }).text()
    ).toContain('开源')
  })
})

describe('ToolCard · 收藏按钮', () => {
  it('favorited=false 显示「☆ 收藏」、aria-pressed=false，点击 emit toggle-favorite', async () => {
    const tool = makeTool()
    const wrapper = mount(ToolCard, { props: { tool, favorited: false }, global: globalOpts })
    const btn = wrapper.find('button')
    expect(btn.text()).toBe('☆ 收藏')
    expect(btn.attributes('aria-pressed')).toBe('false')

    await btn.trigger('click')
    expect(wrapper.emitted('toggle-favorite')).toBeTruthy()
    expect(wrapper.emitted('toggle-favorite')![0]).toEqual([tool])
  })

  it('favorited=true 显示「★ 已收藏」、aria-pressed=true', () => {
    const wrapper = mount(ToolCard, {
      props: { tool: makeTool(), favorited: true },
      global: globalOpts,
    })
    const btn = wrapper.find('button')
    expect(btn.text()).toBe('★ 已收藏')
    expect(btn.attributes('aria-pressed')).toBe('true')
  })
})
