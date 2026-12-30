import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, ref } from 'vue'

/**
 * 报头「订阅」入口的可达性。
 *
 * 背景（owner 12-29）：报头的「订阅」按钮原本只在游客分支渲染，
 * 登录后走 v-else 分支（问 AI / 铃铛 / 用户名 / 登出）—— 全站点没有订阅入口；
 * 而 middleware/auth.ts 又把已登录用户访问 /register 重定向回 /，
 * 于是登录后完全够不到「推送订阅」开关。
 *
 * 修法：已登录态的报头「订阅」指向 /profile#push-settings（账户页的推送订阅区块）。
 */

vi.mock('vue-router', () => ({
  useRouter: () => ({ currentRoute: { value: { path: '/', hash: '', fullPath: '/' } } }),
}))

vi.mock('~/components/layout/AssistantLauncher.vue', () => ({
  default: { name: 'AssistantLauncher', template: '<div class="assistant-launcher" />' },
}))

vi.mock('~/components/assistant/AssistantDrawer.vue', () => ({
  default: { name: 'AssistantDrawer', template: '<div class="assistant-drawer" />' },
}))

vi.mock('~/components/notification/NotificationBell.vue', () => ({
  default: { name: 'NotificationBell', template: '<div class="notification-bell" />' },
}))

vi.mock('~/composables/useAssistant', () => ({
  useAssistant: () => ({
    open: false,
    messages: [],
    streaming: false,
    streamingText: '',
    steps: [],
    error: '',
    conversations: [],
    visibleConversations: [],
    conversationId: '',
    context: '',
    degraded: false,
    summary: '',
    summaryUpto: '',
    send: vi.fn(),
    toggle: vi.fn(),
    newConversation: vi.fn(),
    clearConversation: vi.fn(),
    openConversation: vi.fn(),
    deleteConversation: vi.fn(),
  }),
}))

vi.mock('~/composables/useNotifications', () => ({
  useNotifications: () => ({
    startPolling: vi.fn(),
    stopPolling: vi.fn(),
    reset: vi.fn(),
  }),
}))

import DefaultLayout from '~/layouts/default.vue'

const NuxtLinkStub = {
  name: 'NuxtLink',
  props: ['to'],
  template: '<a :href="to"><slot /></a>',
}

const wrappers: Array<{ unmount: () => void }> = []

/** 已登录 = true 时报头走 v-else 分支（问 AI / 订阅 / 铃铛 / 用户名 / 登出） */
async function mountLayout(authenticated: boolean) {
  vi.stubGlobal('useAuth', () => ({
    user: ref(authenticated ? { nickname: '测试读者', email: 'qa@example.com' } : null),
    token: ref(authenticated ? 'fake.jwt.token' : null),
    isAuthenticated: ref(authenticated),
    logout: vi.fn(),
    restoreAuth: vi.fn(),
  }))
  vi.stubGlobal('useNotifications', () => ({
    startPolling: vi.fn(),
    stopPolling: vi.fn(),
    reset: vi.fn(),
  }))
  vi.stubGlobal('useAsyncData', async () => ({ data: ref({ total: 0 }) }))
  vi.stubGlobal('$fetch', vi.fn().mockResolvedValue({ data: { total: 0 } }))

  // layout 的 setup 是 async（顶层 await useAsyncData）→ 必须挂在 <Suspense> 下
  const Host = defineComponent({
    components: { DefaultLayout },
    template: '<Suspense><DefaultLayout /></Suspense>',
  })

  const wrapper = mount(Host, {
    global: { stubs: { NuxtLink: NuxtLinkStub } },
  })
  wrappers.push(wrapper)
  await flushPromises()
  await flushPromises()
  return wrapper
}

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  while (wrappers.length) wrappers.pop()!.unmount()
  vi.unstubAllGlobals()
})

describe('报头 · 订阅入口', () => {
  it('已登录：报头有「订阅」入口，指向 /profile#push-settings', async () => {
    const wrapper = await mountLayout(true)
    const entry = wrapper.find('[data-testid="subscribe-entry"]')

    expect(entry.exists()).toBe(true)
    expect(entry.text()).toContain('订阅')
    expect(entry.attributes('href')).toBe('/profile#push-settings')
  })

  it('已登录：窄屏也能到达订阅入口（报头顶条那一处）', async () => {
    const wrapper = await mountLayout(true)
    const narrow = wrapper.find('[data-testid="subscribe-entry-narrow"]')

    expect(narrow.exists()).toBe(true)
    expect(narrow.attributes('href')).toBe('/profile#push-settings')
  })

  it('已登录：走马灯「订阅每日汇总 · 每天 09:00 送达」可点，指向同一区块', async () => {
    const wrapper = await mountLayout(true)
    const ticker = wrapper.find('[data-testid="subscribe-ticker-link"]')

    expect(ticker.exists()).toBe(true)
    expect(ticker.text()).toContain('订阅每日汇总 · 每天 09:00 送达')
    expect(ticker.attributes('href')).toBe('/profile#push-settings')
  })

  it('游客：订阅入口仍指向注册页，走马灯保持纯文本', async () => {
    const wrapper = await mountLayout(false)

    expect(wrapper.find('[data-testid="subscribe-entry"]').attributes('href')).toBe('/register')
    expect(wrapper.find('[data-testid="subscribe-entry-narrow"]').attributes('href')).toBe('/register')
    expect(wrapper.find('[data-testid="subscribe-ticker-link"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('订阅每日汇总 · 每天 09:00 送达')
  })
})
