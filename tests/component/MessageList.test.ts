import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import MessageList from '~/components/assistant/MessageList.vue'

const BASE = { streaming: false, streamingText: '', liveSteps: [] }

function assistantMsg(over: Record<string, any> = {}) {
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
  const messages = [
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
