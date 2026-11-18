import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import RelevanceBar from '~/components/ai/RelevanceBar.vue'

describe('RelevanceBar', () => {
  it('没有职业影响时不渲染', () => {
    const wrapper = mount(RelevanceBar, { props: { impacts: [] } })
    expect(wrapper.find('section').exists()).toBe(false)
  })

  it('渲染职业与相关度', () => {
    const wrapper = mount(RelevanceBar, {
      props: { impacts: [{ profession: '交互设计师', relevance: 0.92 }] }
    })
    expect(wrapper.text()).toContain('交互设计师')
    expect(wrapper.text()).toContain('92')
  })

  it('主职业命中时高亮并提示', () => {
    const wrapper = mount(RelevanceBar, {
      props: {
        impacts: [{ profession: '交互设计师', relevance: 0.92 }],
        primaryProfession: '交互设计师'
      }
    })
    expect(wrapper.text()).toContain('与「交互设计师」相关')
    expect(wrapper.find('.text-vermillion').exists()).toBe(true)
  })

  it('没有命中主职业时不显示「与你相关」', () => {
    const wrapper = mount(RelevanceBar, {
      props: {
        impacts: [{ profession: '交互设计师', relevance: 0.92 }],
        primaryProfession: '客服'
      }
    })
    expect(wrapper.text()).not.toContain('相关」')
  })

  it('相关度越界夹到 0~1', () => {
    const wrapper = mount(RelevanceBar, {
      props: { impacts: [{ profession: '甲', relevance: 1.8 }] }
    })
    expect(wrapper.text()).toContain('100')
  })

  it('轨道用的是浅色 rule-soft，不是深色 rule', () => {
    const wrapper = mount(RelevanceBar, {
      props: { impacts: [{ profession: '甲', relevance: 0.5 }] }
    })
    expect(wrapper.find('.bg-rule-soft').exists()).toBe(true)
    expect(wrapper.find('.bg-rule').exists()).toBe(false)
  })
})
