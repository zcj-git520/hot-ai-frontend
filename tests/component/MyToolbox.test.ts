import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import MyToolbox from '~/components/profile/MyToolbox.vue'
import { joinFavoriteTools } from '~/app/lib/toolFavoritesView'

const NuxtLinkStub = {
  name: 'NuxtLink',
  props: ['to'],
  template: '<a :href="to"><slot /></a>',
}

const items = joinFavoriteTools(
  [
    { id: 'fav-1', type: 'tool', target_id: '1', target_title: 'ChatGPT' },
    { id: 'fav-2', type: 'tool', target_id: '7', target_title: 'Midjourney' },
    { id: 'fav-3', type: 'tool', target_id: '999', target_title: '已下线工具' },
  ] as any,
  [
    { id: 1, name: 'ChatGPT', slug: 'chatgpt', icon: '🤖', pricing_model: 'freemium' },
    { id: 7, name: 'Midjourney', slug: 'midjourney', icon: '🎨', pricing_model: 'paid' },
  ] as any
)

function mountToolbox(props: Record<string, any> = {}) {
  return mount(MyToolbox, {
    props: { items, ...props },
    global: { stubs: { NuxtLink: NuxtLinkStub } },
  })
}

describe('MyToolbox · 个人中心「我的工具箱」', () => {
  it('渲染标题「我的工具箱」，每条含 icon + 名称 + 价格标签 + 「暂无评测」与 /tools/<slug> 链接', () => {
    const wrapper = mountToolbox()
    const text = wrapper.text()
    expect(text).toContain('我的工具箱')
    expect(wrapper.findAll('.toolbox-card')).toHaveLength(3)

    const links = wrapper.findAll('a[href^="/tools/"]')
    expect(links.map((a) => a.attributes('href'))).toEqual(['/tools/chatgpt', '/tools/midjourney'])

    const cards = wrapper.findAll('.toolbox-card')
    expect(cards[0].text()).toContain('🤖')
    expect(cards[0].text()).toContain('ChatGPT')
    expect(cards[0].text()).toContain('免费增值')
    expect(cards[0].text()).toContain('暂无评测')
    expect(cards[1].text()).toContain('🎨')
    expect(cards[1].text()).toContain('Midjourney')
    expect(cards[1].text()).toContain('付费')
    expect(cards[1].text()).toContain('暂无评测')
    // 3 条收藏 → 3 个「暂无评测」
    expect(text.split('暂无评测').length - 1).toBe(3)
    // 不出现未收藏的工具
    expect(text).not.toContain('Cursor')
    expect(text).not.toContain('4.8')
  })

  it('找不到对应工具（下线/删除）的收藏：只显示名称文本，无链接', () => {
    const wrapper = mountToolbox()
    const cards = wrapper.findAll('.toolbox-card')
    const missing = cards[2]
    expect(missing.text()).toContain('已下线工具')
    expect(missing.text()).toContain('暂无评测')
    expect(missing.find('a').exists()).toBe(false)
  })

  it('点击「取消收藏」emit remove（带该条目）', async () => {
    const wrapper = mountToolbox()
    const btn = wrapper.findAll('button').find((b) => b.text() === '取消收藏')
    expect(btn).toBeTruthy()
    await btn!.trigger('click')
    const emitted = wrapper.emitted('remove')
    expect(emitted).toBeTruthy()
    expect(emitted![0][0]).toMatchObject({
      toolId: '1',
      favoriteId: 'fav-1',
      name: 'ChatGPT',
      slug: 'chatgpt',
    })
  })

  it('loading 时显示加载态；空列表显示「还没有收藏工具」占位', () => {
    const loadingWrapper = mount(MyToolbox, {
      props: { items: [], loading: true },
      global: { stubs: { NuxtLink: NuxtLinkStub } },
    })
    expect(loadingWrapper.text()).toContain('正在整理工具箱')
    expect(loadingWrapper.findAll('.toolbox-card')).toHaveLength(0)

    const emptyWrapper = mount(MyToolbox, {
      props: { items: [], loading: false },
      global: { stubs: { NuxtLink: NuxtLinkStub } },
    })
    expect(emptyWrapper.text()).toContain('还没有收藏工具')
  })

  it('removingId 对应的取消按钮置灰', () => {
    const wrapper = mountToolbox({ removingId: 'fav-1' })
    const btn = wrapper.findAll('button')[0]
    expect(btn.attributes('disabled')).toBeDefined()
  })
})
