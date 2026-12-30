import { describe, expect, it } from 'vitest'

import {
  normalizeNotification,
  normalizeNotificationList,
  normalizeUnreadCount,
  notificationLink,
  relativeTime,
} from '~/app/lib/notificationList'

describe('notificationList · 列表归一', () => {
  it('后端标准形状 {total,page,page_size,items} 能被解析', () => {
    const res = normalizeNotificationList({
      total: 2,
      page: 1,
      page_size: 20,
      items: [
        {
          id: 11,
          type: 'article',
          title: '新文章：Claude 4 来了',
          content: '摘要',
          action_url: '/articles/12',
          action_target_id: 12,
          action_target_type: 'article',
          is_read: false,
          created_at: '2026-12-28 10:00:00',
        },
        { id: 12, type: 'article', title: '已读的一条', is_read: true },
      ],
    })

    expect(res.total).toBe(2)
    expect(res.page).toBe(1)
    expect(res.pageSize).toBe(20)
    expect(res.items).toHaveLength(2)
    expect(res.items[0].is_read).toBe(false)
    expect(res.items[1].is_read).toBe(true)
  })

  it('接口没通时（HTML 兜底 / 空对象）降级为空列表，不抛错', () => {
    expect(normalizeNotificationList('<html>404</html>').items).toEqual([])
    expect(normalizeNotificationList(null).items).toEqual([])
    expect(normalizeNotificationList({}).items).toEqual([])
    expect(normalizeNotificationList({ code: 404, message: 'not found' }).items).toEqual([])
  })

  it('list / notifications 字段名变体也能认', () => {
    const res = normalizeNotificationList({ list: [{ id: 1, title: 'A' }] })
    expect(res.items).toHaveLength(1)
    expect(res.items[0].title).toBe('A')
  })

  it('缺 id 的条目被丢弃', () => {
    expect(normalizeNotification({ title: '没有 id' })).toBeNull()
    expect(normalizeNotificationList({ items: [{ title: 'x' }, { id: 1, title: 'y' }] }).items).toHaveLength(1)
  })

  it('is_read 支持 1 / "1" / true', () => {
    expect(normalizeNotification({ id: 1, is_read: 1 })!.is_read).toBe(true)
    expect(normalizeNotification({ id: 1, is_read: '1' })!.is_read).toBe(true)
    expect(normalizeNotification({ id: 1, is_read: 0 })!.is_read).toBe(false)
  })

  it('缺 title 时回落成「新通知」', () => {
    expect(normalizeNotification({ id: 1 })!.title).toBe('新通知')
  })
})

describe('notificationList · 未读数归一', () => {
  it('标准形状 {count:N}', () => {
    expect(normalizeUnreadCount({ count: 5 })).toBe(5)
  })

  it('unread_count / 裸数字 变体', () => {
    expect(normalizeUnreadCount({ unread_count: 3 })).toBe(3)
    expect(normalizeUnreadCount(7)).toBe(7)
  })

  it('接口没通时归零（不显示假角标）', () => {
    expect(normalizeUnreadCount(undefined)).toBe(0)
    expect(normalizeUnreadCount(null)).toBe(0)
    expect(normalizeUnreadCount('<html>')).toBe(0)
    expect(normalizeUnreadCount({})).toBe(0)
  })
})

describe('notificationList · 跳转地址', () => {
  it('优先用后端给的 action_url', () => {
    const item = normalizeNotification({ id: 1, action_url: '/articles/9' })!
    expect(notificationLink(item)).toBe('/articles/9')
  })

  it('action_target_type=article 时按 action_target_id 拼文章详情', () => {
    const item = normalizeNotification({ id: 1, action_target_type: 'article', action_target_id: 42 })!
    expect(notificationLink(item)).toBe('/articles/42')
  })

  it('两者都没有 → 空串（不跳）', () => {
    const item = normalizeNotification({ id: 1 })!
    expect(notificationLink(item)).toBe('')
  })
})

describe('notificationList · 相对时间', () => {
  it('几分钟/几小时前', () => {
    const now = Date.now()
    expect(relativeTime(new Date(now - 5 * 60_000).toISOString())).toBe('5 分钟前')
    expect(relativeTime(new Date(now - 3 * 3_600_000).toISOString())).toBe('3 小时前')
  })

  it('超过 7 天回落到日期', () => {
    const d = new Date(Date.now() - 30 * 86_400_000)
    expect(relativeTime(d.toISOString())).toMatch(/^\d{4}\.\d{2}\.\d{2}$/)
  })

  it('空 / 非法输入返回空串', () => {
    expect(relativeTime(undefined)).toBe('')
    expect(relativeTime('not-a-date')).toBe('')
  })
})
