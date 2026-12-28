import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  getProfile: vi.fn(),
  getFavorites: vi.fn(),
  removeFavorite: vi.fn(),
  updateProfile: vi.fn(),
  changePassword: vi.fn(),
  toolGetList: vi.fn(),
  auth: null as any,
  toastEvents: [] as any[],
}))

vi.mock('~/app/lib/api', () => ({
  userApi: {
    getProfile: mocks.getProfile,
    getFavorites: mocks.getFavorites,
    removeFavorite: mocks.removeFavorite,
    updateProfile: mocks.updateProfile,
    changePassword: mocks.changePassword,
  },
  toolApi: {
    getList: mocks.toolGetList,
  },
}))

vi.mock('~/composables/useAuth', async () => {
  const { ref } = await import('vue')
  const user = ref<any>(null)
  const token = ref<string | null>(null)
  mocks.auth = { user, token }
  return {
    useAuth: () => ({
      user,
      token,
      logout: vi.fn(),
      restoreAuth: () => {
        const saved = typeof window !== 'undefined' ? window.localStorage.getItem('token') : null
        token.value = saved || null
      },
    }),
  }
})

vi.mock('~/components/profile/MyDossier.vue', () => ({
  default: { name: 'MyDossier', template: '<div class="my-dossier-stub" />' },
}))

import ProfilePage from '~/pages/profile/index.vue'

const NuxtLinkStub = {
  name: 'NuxtLink',
  props: ['to'],
  template: '<a :href="to"><slot /></a>',
}

const favItems = [
  { id: 'fav-1', type: 'tool', target_id: '1', target_title: 'ChatGPT' },
  { id: 'fav-2', type: 'tool', target_id: '7', target_title: 'Midjourney' },
]

const toolList = [
  { id: 1, name: 'ChatGPT', slug: 'chatgpt', icon: '🤖', pricing_model: 'freemium' },
  { id: 7, name: 'Midjourney', slug: 'midjourney', icon: '🎨', pricing_model: 'paid' },
  { id: 11, name: 'Runway', slug: 'runway', icon: '🎬', pricing_model: 'paid' },
]

const mountedWrappers: Array<{ unmount: () => void }> = []
const onToast = (event: any) => mocks.toastEvents.push(event.detail)

async function mountProfile() {
  const wrapper = mount(ProfilePage, {
    global: {
      stubs: { NuxtLink: NuxtLinkStub },
    },
  })
  mountedWrappers.push(wrapper)
  await flushPromises()
  await flushPromises()
  await flushPromises()
  return wrapper
}

beforeEach(() => {
  Object.values(mocks).forEach((m) => {
    if (typeof (m as any)?.mockReset === 'function') (m as any).mockReset()
  })
  mocks.toastEvents.length = 0
  window.localStorage.clear()
  window.addEventListener('toast:add', onToast)

  vi.stubGlobal('definePageMeta', () => {})
  vi.stubGlobal('navigateTo', vi.fn())

  mocks.getProfile.mockResolvedValue({ nickname: 'QA', bio: '' })
  mocks.getFavorites.mockResolvedValue({
    items: favItems,
    page: 1,
    page_size: 100,
    total: 2,
    total_pages: 1,
    stats: { articles: 0, professions: 0, learning_paths: 0, tools: 2 },
  })
  mocks.toolGetList.mockResolvedValue({ list: toolList, total: 3, page: 1, page_size: 50 })
  mocks.removeFavorite.mockResolvedValue({ success: true })
})

afterEach(() => {
  while (mountedWrappers.length) mountedWrappers.pop()!.unmount()
  window.removeEventListener('toast:add', onToast)
  vi.unstubAllGlobals()
  window.localStorage.clear()
})

describe('个人中心 ·「我的工具箱」（A2-06 / C13-08）', () => {
  it('已登录：调 favorites(type=tool) + tools，渲染收藏工具卡（名称/图标/价格/「暂无评测」/链接），不出现未收藏工具', async () => {
    window.localStorage.setItem('token', 'qa-token-a')

    const wrapper = await mountProfile()
    const text = wrapper.text()

    expect(mocks.getFavorites).toHaveBeenCalledWith({ type: 'tool', page: 1, pageSize: 100 })
    expect(mocks.toolGetList).toHaveBeenCalledWith({ page: 1, pageSize: 50 })

    expect(text).toContain('我的工具箱')
    expect(wrapper.findAll('.toolbox-card')).toHaveLength(2)
    expect(wrapper.find('a[href="/tools/chatgpt"]').exists()).toBe(true)
    expect(wrapper.find('a[href="/tools/midjourney"]').exists()).toBe(true)
    expect(text).toContain('ChatGPT')
    expect(text).toContain('Midjourney')
    expect(text.split('暂无评测').length - 1).toBe(2)
    // 未收藏的工具不出现
    expect(text).not.toContain('Runway')
    expect(wrapper.find('a[href="/tools/runway"]').exists()).toBe(false)
  })

  it('未登录：不调用 getFavorites / tools.getList（避免 401 被踢去 /login）', async () => {
    const wrapper = await mountProfile()

    expect(mocks.getFavorites).not.toHaveBeenCalled()
    expect(mocks.toolGetList).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('我的工具箱')
    expect(wrapper.text()).toContain('还没有收藏工具')
  })

  it('取消收藏：调 removeFavorite(favorite 行 id)，成功后从本地列表移除', async () => {
    window.localStorage.setItem('token', 'qa-token-a')
    const wrapper = await mountProfile()

    const btn = wrapper.findAll('button').find((b) => b.text() === '取消收藏')
    expect(btn).toBeTruthy()
    await btn!.trigger('click')
    await flushPromises()
    await flushPromises()

    expect(mocks.removeFavorite).toHaveBeenCalledWith('fav-1')
    expect(wrapper.findAll('.toolbox-card')).toHaveLength(1)
    expect(wrapper.find('a[href="/tools/chatgpt"]').exists()).toBe(false)
    expect(wrapper.find('a[href="/tools/midjourney"]').exists()).toBe(true)
  })

  it('取收藏失败：静默降级为「还没有收藏工具」，不拖垮个人中心', async () => {
    window.localStorage.setItem('token', 'qa-token-a')
    mocks.getFavorites.mockRejectedValueOnce({ code: 500, message: 'boom' })

    const wrapper = await mountProfile()
    expect(wrapper.text()).toContain('我的工具箱')
    expect(wrapper.text()).toContain('还没有收藏工具')
    expect(wrapper.text()).toContain('基 本 资 料')
  })
})
