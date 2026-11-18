import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import AiCommentary from '~/components/ai/AiCommentary.vue'

describe('AiCommentary', () => {
  it('没有要点时不渲染', () => {
    const wrapper = mount(AiCommentary, { props: { points: [] } })
    expect(wrapper.find('section').exists()).toBe(false)
  })

  it('默认折叠，点标题才展开', async () => {
    const wrapper = mount(AiCommentary, { props: { points: ['要点一', '要点二'] } })
    expect(wrapper.find('ol').exists()).toBe(false)
    await wrapper.find('button').trigger('click')
    expect(wrapper.find('ol').exists()).toBe(true)
    expect(wrapper.findAll('li').length).toBe(2)
  })

  it('最多展示 3 条', () => {
    const wrapper = mount(AiCommentary, {
      props: { points: ['一', '二', '三', '四', '五'] }
    })
    expect(wrapper.vm.points?.length).toBe(3)
  })

  it('aria-expanded 跟随展开状态', async () => {
    const wrapper = mount(AiCommentary, { props: { points: ['要点一'] } })
    const btn = wrapper.find('button')
    expect(btn.attributes('aria-expanded')).toBe('false')
    await btn.trigger('click')
    expect(btn.attributes('aria-expanded')).toBe('true')
  })
})
