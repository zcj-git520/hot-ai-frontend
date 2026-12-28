import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import MessageList from '~/components/assistant/MessageList.vue'
import type { AssistantMessage } from '~/composables/useAssistant'

const BASE = { streaming: false, streamingText: '', liveSteps: [] }

// NuxtLink 是 Nuxt 自动导入的组件，vitest 里没有 Nuxt 运行时 —— 用桩件替代
const nuxtLinkStub = {
  name: 'NuxtLink',
  props: ['to'],
  template: '<a :href="to"><slot /></a>',
}

function assistantMsg(over: Record<string, any> = {}): AssistantMessage {
  return { role: 'assistant', content: '结论正文', ...over }
}

describe('MessageList · 04C 降级小标', () => {
  it('degraded 时，每条回答下面挂「备用引擎」小标', () => {
    const wrapper = mount(MessageList, {
      props: { ...BASE, messages: [assistantMsg()], degraded: true },
    })
    expect(wrapper.text()).toContain('备用引擎')
  })

  it('没降级时没有小标', () => {
    const wrapper = mount(MessageList, {
      props: { ...BASE, messages: [assistantMsg()], degraded: false },
    })
    expect(wrapper.text()).not.toContain('备用引擎')
  })
})

describe('MessageList · 05B 子代理委派的折叠组', () => {
  const taskStep = {
    name: 'task',
    summary: '',
    args_text: 'subagent_type="profession-analyst"',
    args: { subagent_type: 'profession-analyst' },
    children: [
      { name: 'query_profession', args_text: 'name="交互设计师"', summary: '高风险 · 82' },
      { name: 'search_articles', args_text: 'query="交互设计"', summary: '3 篇' },
    ],
  }

  it('task 那一步带 children → 渲染成可折叠的组，含子代理名 / 步数 / 子步骤', () => {
    const wrapper = mount(MessageList, {
      props: { ...BASE, messages: [assistantMsg({ steps: [taskStep] })] },
    })
    const grp = wrapper.find('details.grp')
    expect(grp.exists()).toBe(true)
    expect(grp.text()).toContain('调用子分析师')
    expect(grp.text()).toContain('职业分析师')
    expect(grp.text()).toContain('2 步')
    expect(grp.text()).toContain('查询职业风险')
    expect(grp.text()).toContain('检索站内资讯')
    expect(grp.text()).toContain('高风险 · 82')
  })

  it('没有 children 的普通步骤不渲染折叠组', () => {
    const wrapper = mount(MessageList, {
      props: {
        ...BASE,
        messages: [assistantMsg({ steps: [{ name: 'query_profession', summary: '高风险' }] })],
      },
    })
    expect(wrapper.find('details.grp').exists()).toBe(false)
    expect(wrapper.text()).toContain('查询职业风险')
  })
})

describe('MessageList · 06C 空状态的推荐问题', () => {
  it('空态显示三个可点的推荐问题；点了会把那句话发出去', async () => {
    const wrapper = mount(MessageList, { props: { ...BASE, messages: [] } })
    const chips = wrapper.findAll('button')
    expect(chips.length).toBe(3)
    await chips[0].trigger('click')
    expect(wrapper.emitted('send')?.[0]?.[0]).toBe(chips[0].text())
  })
})

describe('MessageList · 07A 前情摘要分隔条', () => {
  const messages: AssistantMessage[] = [
    { role: 'user', content: '第一问' },
    { role: 'assistant', content: '第一答' },
    { role: 'user', content: '第二问' },
    { role: 'assistant', content: '第二答' },
  ]

  it('分隔条 + 摘要出现在水位线处（messages[summaryUpto] 之前）', () => {
    const wrapper = mount(MessageList, {
      props: { ...BASE, messages, summary: '用户是交互设计师…', summaryUpto: 2 },
    })
    const text = wrapper.text()
    expect(text).toContain('以上已压缩为前情摘要')
    expect(text).toContain('用户是交互设计师…')
    expect(text.indexOf('第一答')).toBeLessThan(text.indexOf('以上已压缩为前情摘要'))
    expect(text.indexOf('以上已压缩为前情摘要')).toBeLessThan(text.indexOf('第二问'))
  })

  it('没有摘要时不出现分隔条', () => {
    const wrapper = mount(MessageList, { props: { ...BASE, messages, summary: '', summaryUpto: 0 } })
    expect(wrapper.text()).not.toContain('以上已压缩为前情摘要')
  })
})

describe('MessageList · T21 工具卡片', () => {
  function mountWithSteps(steps: any[]) {
    return mount(MessageList, {
      props: { ...BASE, messages: [assistantMsg({ steps })] },
      global: { stubs: { NuxtLink: nuxtLinkStub } },
    })
  }

  it('steps[].tools 渲染成 a[href="/tools/<slug>"] 卡片，含 name / description，按 slug 去重', () => {
    const wrapper = mountWithSteps([
      {
        name: 'search_tools',
        summary: '匹配「海报」的工具共 2 个',
        args_text: 'keyword="海报"',
        tools: [
          { slug: 'midjourney', name: 'Midjourney', icon: '🎨', description: '以艺术风格见长的 AI 图像生成工具' },
          { slug: 'chatgpt', name: 'ChatGPT', icon: '🤖', description: '通用对话助手' },
        ],
      },
      {
        name: 'get_tool',
        summary: '……',
        tools: [
          { slug: 'midjourney', name: 'Midjourney', icon: '🎨', description: '重复的卡片不该出现' },
        ],
      },
    ])

    const links = wrapper.findAll('a[href^="/tools/"]')
    expect(links.length).toBe(2)
    expect(wrapper.find('a[href="/tools/midjourney"]').exists()).toBe(true)
    expect(wrapper.find('a[href="/tools/chatgpt"]').exists()).toBe(true)

    const mid = wrapper.find('a[href="/tools/midjourney"]')
    expect(mid.text()).toContain('Midjourney')
    expect(mid.text()).toContain('以艺术风格见长的 AI 图像生成工具')
    expect(wrapper.text()).toContain('相关工具')
    expect(wrapper.text()).not.toContain('重复的卡片不该出现')
  })

  it('children[].tools 的卡片也渲染', () => {
    const wrapper = mountWithSteps([
      {
        name: 'task',
        args: { subagent_type: 'profession-analyst' },
        args_text: 'subagent_type="profession-analyst"',
        children: [
          {
            name: 'get_tool',
            summary: '查到 ChatGPT',
            tools: [{ slug: 'chatgpt', name: 'ChatGPT', icon: '🤖', description: '通用对话助手' }],
          },
        ],
      },
    ])

    const link = wrapper.find('a[href="/tools/chatgpt"]')
    expect(link.exists()).toBe(true)
    expect(link.text()).toContain('ChatGPT')
    expect(link.text()).toContain('通用对话助手')
  })

  it('旧消息没有 tools → 不渲染卡片区，不报错', () => {
    const wrapper = mount(MessageList, {
      props: {
        ...BASE,
        messages: [assistantMsg({ steps: [{ name: 'search_tools', summary: '3 个' }] })],
      },
      global: { stubs: { NuxtLink: nuxtLinkStub } },
    })
    expect(wrapper.findAll('a[href^="/tools/"]').length).toBe(0)
    expect(wrapper.text()).not.toContain('相关工具')
    expect(wrapper.text()).toContain('检索工具库')
  })

  it('没有 steps 的旧消息不报错、不渲染卡片区', () => {
    const wrapper = mount(MessageList, {
      props: { ...BASE, messages: [assistantMsg()] },
      global: { stubs: { NuxtLink: nuxtLinkStub } },
    })
    expect(wrapper.findAll('a[href^="/tools/"]').length).toBe(0)
  })
})
