/**
 * 站内通知的数据整形 —— 纯函数，不依赖 Nuxt runtime，可直接单测。
 *
 * 后端契约见 hotAI/docs/article-push-plan.md §4.4：
 *   GET /api/notifications → {total, page, page_size, items: [...]}
 *   GET /api/notifications/unread-count → {count}
 *
 * 这里对字段做宽松归一（items / list / notifications 都认，page_size / pageSize 都认），
 * 是为了后端落地时字段命名有小差异也不至于白屏。
 */
import type { NotificationItem, NotificationListResult } from '~/app/types/notification'

function firstArray(res: any): any[] {
  if (!res) return []
  if (Array.isArray(res)) return res
  const candidates = [res.items, res.list, res.notifications, res.data]
  for (const c of candidates) {
    if (Array.isArray(c)) return c
    if (c && typeof c === 'object') {
      for (const inner of [c.items, c.list, c.notifications]) {
        if (Array.isArray(inner)) return inner
      }
    }
  }
  return []
}

/** 把后端一条通知归一成 NotificationItem；缺 id 的丢弃 */
export function normalizeNotification(raw: any): NotificationItem | null {
  if (!raw || typeof raw !== 'object') return null
  const id = raw.id ?? raw.notification_id
  if (id === undefined || id === null || id === '') return null

  return {
    id,
    type: String(raw.type ?? 'article'),
    title: String(raw.title ?? '').trim() || '新通知',
    content: raw.content ? String(raw.content) : '',
    action_url: raw.action_url ? String(raw.action_url) : '',
    action_target_id: raw.action_target_id ?? undefined,
    action_target_type: raw.action_target_type ? String(raw.action_target_type) : '',
    is_read: raw.is_read === true || raw.is_read === 1 || raw.is_read === '1',
    read_at: raw.read_at ? String(raw.read_at) : undefined,
    created_at: raw.created_at ? String(raw.created_at) : undefined,
  }
}

/** 归一整个列表响应 */
export function normalizeNotificationList(res: any): NotificationListResult {
  const raw = firstArray(res)
  const items = raw.map(normalizeNotification).filter((x): x is NotificationItem => !!x)
  const meta = res && typeof res === 'object' && !Array.isArray(res) ? res : {}
  const total = Number(meta.total ?? meta.total_count ?? items.length) || items.length
  const page = Number(meta.page ?? 1) || 1
  const pageSize = Number(meta.page_size ?? meta.pageSize ?? items.length) || items.length
  return { items, total, page, pageSize }
}

/** 归一未读数 */
export function normalizeUnreadCount(res: any): number {
  if (typeof res === 'number') return Math.max(0, res)
  if (!res || typeof res !== 'object') return 0
  const candidates = [res.count, res.unread_count, res.unread, res.total, res.data]
  for (const c of candidates) {
    if (typeof c === 'number' && Number.isFinite(c)) return Math.max(0, c)
    if (c && typeof c === 'object') {
      for (const inner of [c.count, c.unread_count, c.unread]) {
        if (typeof inner === 'number' && Number.isFinite(inner)) return Math.max(0, inner)
      }
    }
  }
  return 0
}

/**
 * 通知的跳转地址。
 * 优先用后端给的 action_url（站内相对路径）；没有但 action_target_type='article' 时，
 * 按 action_target_id 拼 /articles/:id —— 方案文档 §4.10 规定文章通知用
 * action_target_type='article' + action_target_id=article_id。
 */
export function notificationLink(item: NotificationItem): string {
  if (item.action_url) return item.action_url
  if (item.action_target_type === 'article' && item.action_target_id !== undefined) {
    return `/articles/${item.action_target_id}`
  }
  return ''
}

/** 相对时间（列表用；超过 7 天回落到日期） */
export function relativeTime(iso?: string): string {
  if (!iso) return ''
  const t = new Date(iso.replace(' ', 'T')).getTime()
  if (!Number.isFinite(t)) return ''
  const diff = Date.now() - t
  if (diff < 0) return '刚刚'
  const min = Math.floor(diff / 60000)
  if (min < 1) return '刚刚'
  if (min < 60) return `${min} 分钟前`
  const hour = Math.floor(min / 60)
  if (hour < 24) return `${hour} 小时前`
  const day = Math.floor(hour / 24)
  if (day < 7) return `${day} 天前`
  const d = new Date(t)
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
}
