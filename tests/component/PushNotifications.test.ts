import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  getUnreadCount: vi.fn(),
  getList: vi.fn(),
  markRead: vi.fn(),
  markAllRead: vi.fn(),
  getProfile: vi.fn(),
  updatePreferences: vi.fn(),
  toastEvents: [] as any[],
}))

vi.mock('~/app/lib/api', () => ({
  notificationApi: {
    getUnreadCount: mocks.getUnreadCount,
    getList: mocks.getList,
    markRead: mocks.markRead,
    markAllRead: mocks.markAllRead,
  },
  userApi: {
    getProfile: mocks.getProfile,
    updatePreferences: mocks.updatePreferences,
  },
}))

import NotificationBell from '~/components/notification/NotificationBell.vue'
import PushSettings from '~/components/profile/PushSettings.vue'

const NuxtLinkStub = {
  name: 'NuxtLink',
  props: ['to'],
  template: '<a :href="to"><slot /></a>',
}

const mountedWrappers: Array<{ unmount: () => void }> = []
const onToast = (event: any) => mocks.toastEvents.push(event.detail)

async function mountBell() {
  const wrapper = mount(NotificationBell, {
    global: { stubs: { NuxtLink: NuxtLinkStub } },
  })
  mountedWrappers.push(wrapper)
  await flushPromises()
  return wrapper
}

async function mountPushSettings() {
  const wrapper = mount(PushSettings, {
    global: { stubs: { NuxtLink: NuxtLinkStub } },
  })
  mountedWrappers.push(wrapper)
  await flushPromises()
  await flushPromises()
  return wrapper
}

beforeEach(() => {
  Object.values(mocks).forEach((m) => {
    if (typeof (m as any)?.mockReset === 'function') (m as any).mockReset()
  })
  mocks.toastEvents.length = 0
  window.addEventListener('toast:add', onToast)

  vi.stubGlobal('definePageMeta', () => {})
  vi.stubGlobal('navigateTo', vi.fn())

  mocks.getUnreadCount.mockResolvedValue({ count: 0 })
  mocks.getList.mockResolvedValue({ total: 0, page: 1, page_size: 20, items: [] })
  mocks.markRead.mockResolvedValue({ success: true })
  mocks.markAllRead.mockResolvedValue({ updated: 0 })
  mocks.getProfile.mockResolvedValue({
    email: 'qa@example.com',
    preferences: { email_notifications: { system_update: true, new_content: false, weekly_digest: false } },
  })
  mocks.updatePreferences.mockResolvedValue({ success: true })
})

afterEach(() => {
  while (mountedWrappers.length) mountedWrappers.pop()!.unmount()
  window.removeEventListener('toast:add', onToast)
  vi.unstubAllGlobals()
})

describe('站内通知 · 铃铛', () => {
  it('未读数为 0 时不显示红点角标', async () => {
    const wrapper = await mountBell()
    expect(wrapper.find('[data-testid="notification-bell"]').exists()).toBe(true)
    expect(wrapper.find('.notification-bell__dot').exists()).toBe(false)
  })

  it('未读数 > 0 时显示角标数字', async () => {
    const { useNotifications } = await import('~/composables/useNotifications')
    const store = useNotifications()
    store.unreadCount.value = 3

    const wrapper = await mountBell()
    expect(wrapper.find('.notification-bell__dot').text()).toBe('3')

    store.unreadCount.value = 0
    store.reset()
  })

  it('铃铛下拉与通知列表页各自持有列表，互不覆盖', async () => {
    const { useNotifications } = await import('~/composables/useNotifications')
    const store = useNotifications()
    // composable 不再持有 items —— 列表由调用方各自持有
    expect((store as any).items).toBeUndefined()
    store.reset()
  })

  it('点开面板调 GET /api/notifications 并渲染通知标题', async () => {
    mocks.getList.mockResolvedValue({
      total: 1,
      page: 1,
      page_size: 20,
      items: [
        {
          id: 5,
          type: 'article',
          title: '新文章：模型评测',
          content: '摘要正文',
          action_target_type: 'article',
          action_target_id: 12,
          is_read: false,
          created_at: '2026-12-28 10:00:00',
        },
      ],
    })

    const wrapper = await mountBell()
    await wrapper.find('[data-testid="notification-bell"]').trigger('click')
    await flushPromises()

    expect(mocks.getList).toHaveBeenCalledWith({ page: 1, pageSize: 8 })
    expect(wrapper.find('[data-testid="notification-panel"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('新文章：模型评测')
  })

  it('点通知：调 markRead 并跳文章详情', async () => {
    mocks.getList.mockResolvedValue({
      total: 1,
      page: 1,
      page_size: 20,
      items: [
        {
          id: 5,
          type: 'article',
          title: '新文章：模型评测',
          action_target_type: 'article',
          action_target_id: 12,
          is_read: false,
        },
      ],
    })

    const wrapper = await mountBell()
    await wrapper.find('[data-testid="notification-bell"]').trigger('click')
    await flushPromises()

    await wrapper.find('[data-notification-id="5"]').trigger('click')
    await flushPromises()

    expect(mocks.markRead).toHaveBeenCalledWith(5)
    expect((globalThis as any).navigateTo).toHaveBeenCalledWith('/articles/12')
  })

  it('接口没通 → 空态，不抛错、不显示假数据', async () => {
    mocks.getList.mockRejectedValue({ code: 404, message: 'not found' })

    const wrapper = await mountBell()
    await wrapper.find('[data-testid="notification-bell"]').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('not found')
  })
})

describe('推送订阅 · 账户页开关', () => {
  it('默认展示为「未开启」（以后端返回为准）', async () => {
    const wrapper = await mountPushSettings()
    expect(wrapper.find('[data-testid="push-new-content-switch"]').text()).toContain('未开启')
    expect(wrapper.find('[data-testid="push-new-content-switch"]').attributes('aria-checked')).toBe('false')
  })

  it('后端返回 new_content=true 时展示为「已开启」', async () => {
    mocks.getProfile.mockResolvedValue({
      email: 'qa@example.com',
      preferences: { email_notifications: { system_update: true, new_content: true, weekly_digest: false } },
    })
    const wrapper = await mountPushSettings()
    expect(wrapper.find('[data-testid="push-new-content-switch"]').attributes('aria-checked')).toBe('true')
  })

  it('「新文章」开关是站内通知语义（不发邮件），标题已改', async () => {
    const wrapper = await mountPushSettings()
    expect(wrapper.text()).toContain('站内通知（新文章）')
    expect(wrapper.text()).toContain('收到新文章时在站内铃铛提醒，不发邮件')
    expect(wrapper.text()).not.toContain('新文章邮件推送')
  })

  it('打开开关：整块提交在用通道（后端逐字段合并，整块提交是兼容写法）', async () => {
    const wrapper = await mountPushSettings()
    await wrapper.find('[data-testid="push-new-content-switch"]').trigger('click')
    await flushPromises()

    expect(mocks.updatePreferences).toHaveBeenCalledWith({
      email_notifications: {
        system_update: true,
        new_content: true,
        daily_digest: false,
      },
    })
  })

  it('关闭开关同样整块提交，new_content 变 false', async () => {
    mocks.getProfile.mockResolvedValue({
      email: 'qa@example.com',
      preferences: { email_notifications: { system_update: false, new_content: true, weekly_digest: true } },
    })
    const wrapper = await mountPushSettings()
    await wrapper.find('[data-testid="push-new-content-switch"]').trigger('click')
    await flushPromises()

    expect(mocks.updatePreferences).toHaveBeenCalledWith({
      email_notifications: {
        system_update: false,
        new_content: false,
        // daily_digest 缺失 → 回退读 weekly_digest（存量用户不被静默关掉）
        daily_digest: true,
        // weekly_digest 原值是 true → 原样回传，绝不写成 false
        weekly_digest: true,
      },
    })
  })

  it('保存失败 → 回滚开关状态', async () => {
    mocks.updatePreferences.mockRejectedValue({ message: 'boom' })
    const wrapper = await mountPushSettings()

    await wrapper.find('[data-testid="push-new-content-switch"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('[data-testid="push-new-content-switch"]').attributes('aria-checked')).toBe('false')
  })

  it('每日汇总开关已展示，标题带「每天 09:00 送达」，绑定 daily_digest', async () => {
    const wrapper = await mountPushSettings()
    expect(wrapper.find('[data-testid="push-daily-digest-switch"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('每日汇总')
    expect(wrapper.text()).toContain('每天 09:00 送达')
    expect(wrapper.text()).not.toContain('每周一 09:00 送达')
    // 旧周报开关不再出现
    expect(wrapper.find('[data-testid="push-weekly-digest-switch"]').exists()).toBe(false)
  })

  it('每日汇总开关默认「未开启」，后端 daily_digest=true 时为「已开启」', async () => {
    const wrapper = await mountPushSettings()
    expect(wrapper.find('[data-testid="push-daily-digest-switch"]').text()).toContain('未开启')
    expect(wrapper.find('[data-testid="push-daily-digest-switch"]').attributes('aria-checked')).toBe('false')

    mocks.getProfile.mockResolvedValue({
      email: 'qa@example.com',
      preferences: {
        email_notifications: { system_update: false, new_content: false, weekly_digest: false, daily_digest: true },
      },
    })
    const wrapper2 = await mountPushSettings()
    expect(wrapper2.find('[data-testid="push-daily-digest-switch"]').attributes('aria-checked')).toBe('true')
  })

  it('读兼容：库里只有 weekly_digest=true 时，daily_digest 开关显示为开启', async () => {
    mocks.getProfile.mockResolvedValue({
      email: 'qa@example.com',
      preferences: { email_notifications: { system_update: false, new_content: false, weekly_digest: true } },
    })
    const wrapper = await mountPushSettings()
    expect(wrapper.find('[data-testid="push-daily-digest-switch"]').attributes('aria-checked')).toBe('true')
  })

  it('开每日汇总：payload 带 daily_digest，且不把 weekly_digest 写成 false', async () => {
    mocks.getProfile.mockResolvedValue({
      email: 'qa@example.com',
      preferences: { email_notifications: { system_update: true, new_content: true, weekly_digest: false } },
    })
    const wrapper = await mountPushSettings()
    await wrapper.find('[data-testid="push-daily-digest-switch"]').trigger('click')
    await flushPromises()

    expect(mocks.updatePreferences).toHaveBeenCalledTimes(1)
    const payload = (mocks.updatePreferences.mock.calls[0][0] as any).email_notifications

    expect(payload.daily_digest).toBe(true)
    expect(payload.system_update).toBe(true)
    expect(payload.new_content).toBe(true)
    // weekly_digest 原值是 false —— 绝不能显式写 false（会触发后端退订联动）
    expect(payload.weekly_digest).not.toBe(false)
    expect(payload.weekly_digest).toBeUndefined()
  })

  it('关每日汇总：daily_digest 变 false，new_content 不受影响', async () => {
    mocks.getProfile.mockResolvedValue({
      email: 'qa@example.com',
      preferences: {
        email_notifications: { system_update: false, new_content: true, weekly_digest: false, daily_digest: true },
      },
    })
    const wrapper = await mountPushSettings()
    await wrapper.find('[data-testid="push-daily-digest-switch"]').trigger('click')
    await flushPromises()

    expect(mocks.updatePreferences).toHaveBeenCalledWith({
      email_notifications: {
        system_update: false,
        new_content: true,
        daily_digest: false,
      },
    })
  })

  it('两个开关互不干扰：切每日汇总不会把 new_content 改掉', async () => {
    mocks.getProfile.mockResolvedValue({
      email: 'qa@example.com',
      preferences: { email_notifications: { system_update: false, new_content: true, weekly_digest: false } },
    })
    const wrapper = await mountPushSettings()
    await wrapper.find('[data-testid="push-daily-digest-switch"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('[data-testid="push-new-content-switch"]').attributes('aria-checked')).toBe('true')
    expect(wrapper.find('[data-testid="push-daily-digest-switch"]').attributes('aria-checked')).toBe('true')
  })
})
