import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import AiBadge from '~/components/ai/AiBadge.vue'

describe('AiBadge', () => {
  it('三个字段全空时不渲染任何东西', () => {
    const wrapper = mount(AiBadge, { props: {} })
    expect(wrapper.find('div').exists()).toBe(false)
  })

  it('渲染直接相关的朱砂点与文案', () => {
    const wrapper = mount(AiBadge, {
      props: { directness: 'direct', depthLevel: 'surface', confidence: 0.95 }
    })
    expect(wrapper.text()).toContain('AI 直击')
    expect(wrapper.text()).toContain('表层快讯')
    expect(wrapper.text()).toContain('置信度 95%')
    expect(wrapper.find('.bg-vermillion').exists()).toBe(true)
  })

  it('间接相关用弱化点', () => {
    const wrapper = mount(AiBadge, { props: { directness: 'indirect' } })
    expect(wrapper.text()).toContain('AI 相关')
    expect(wrapper.find('.bg-ink-mute').exists()).toBe(true)
  })

  it('置信度低于 0.6 时整行弱化', () => {
    const wrapper = mount(AiBadge, {
      props: { directness: 'direct', depthLevel: 'surface', confidence: 0.4 }
    })
    expect(wrapper.find('div').classes()).toContain('text-ink-mute')
  })

  it('未知枚举不崩，也不显示对应文案', () => {
    const wrapper = mount(AiBadge, { props: { directness: 'weird', depthLevel: 'weird' } })
    expect(wrapper.text()).not.toContain('AI 直击')
    expect(wrapper.text()).not.toContain('表层快讯')
  })

  it('只有深度分级时不应该出现没有文字的圆点', () => {
    const wrapper = mount(AiBadge, { props: { depthLevel: 'research' } })
    expect(wrapper.text()).toContain('研究级')
    expect(wrapper.find('.rounded-full').exists()).toBe(false)
  })

  it('缺少 directness 时不会出现开头的顿号', () => {
    const wrapper = mount(AiBadge, {
      props: { depthLevel: 'surface', confidence: 0.9 }
    })
    expect(wrapper.text().trim().startsWith('·')).toBe(false)
    expect(wrapper.text()).toContain('表层快讯')
  })

  it('缺少 directness 时两段文案之间仍有分隔点', () => {
    const wrapper = mount(AiBadge, {
      props: { depthLevel: 'surface', confidence: 0.9 }
    })
    expect(wrapper.text()).toContain('表层快讯·')
  })
})
