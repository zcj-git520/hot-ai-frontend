import { ref } from 'vue'
import { notificationApi } from '~/app/lib/api'
import {
  normalizeNotificationList,
  normalizeUnreadCount,
} from '~/app/lib/notificationList'
import type { NotificationItem } from '~/app/types/notification'

/**
 * 站内通知状态（全站单例）—— 顶部栏铃铛（红点 + 未读数）与通知列表页共用。
 *
 * 契约见 hotAI/docs/article-push-plan.md §4.4：
 *   GET  /api/notifications?page=&page_size=&unread_only=
 *   GET  /api/notifications/unread-count
 *   POST /api/notifications/:id/read
 *   POST /api/notifications/read-all
 *
 * ⚠️ 后端接口与生产 nginx 的 `/api/notifications/` location 都还没就绪，
 * 此时接口会 404 或落到前端兜底路由（返回 HTML）。所以归一函数
 * 对「非预期响应」一律降级成空列表 / 0 未读，不抛错、不伪造数据。
 *
 * ⚠️ 列表**不放共享态**：铃铛下拉（8 条）与通知列表页（20 条 + 分页）是两个
 * 不同的视图，共用一份 items 会互相覆盖（下拉一开就把整页列表冲掉）。
 * 所以 fetchList 只返回结果，调用方自己持有列表。
 */

const POLL_INTERVAL_MS = 60_000

export function createNotifications() {
  /** 未读数（铃铛角标） */
  const unreadCount = ref(0)
  /** 列表总条数（分页用） */
  const total = ref(0)
  const loading = ref(false)
  const error = ref('')
  /** 是否已成功拉过至少一次（用于区分「空列表」与「接口还没通」） */
  const loaded = ref(false)

  let pollTimer: ReturnType<typeof setInterval> | null = null

  const fetchUnreadCount = async (): Promise<number> => {
    try {
      const res: any = await notificationApi.getUnreadCount()
      unreadCount.value = normalizeUnreadCount(res)
    } catch {
      // 接口未就绪 / 网络失败：不打扰用户，保持 0
      unreadCount.value = 0
    }
    return unreadCount.value
  }

  /**
   * 拉列表。**不写共享 items**，返回本次结果由调用方持有。
   * 副作用只有 total（总数与页大小无关，可共享）。
   */
  const fetchList = async (params?: {
    page?: number
    pageSize?: number
    unreadOnly?: boolean
  }): Promise<NotificationItem[]> => {
    loading.value = true
    error.value = ''
    try {
      const res: any = await notificationApi.getList(params)
      const normalized = normalizeNotificationList(res)
      total.value = normalized.total
      loaded.value = true
      return normalized.items
    } catch (e: any) {
      total.value = 0
      loaded.value = true
      error.value = e?.message || '通知加载失败'
      return []
    } finally {
      loading.value = false
    }
  }

  /** 标记单条已读（乐观更新：本地先变，失败再回滚） */
  const markRead = async (item: NotificationItem): Promise<void> => {
    if (item.is_read) return
    unreadCount.value = Math.max(0, unreadCount.value - 1)
    try {
      await notificationApi.markRead(item.id)
    } catch {
      unreadCount.value += 1
    }
  }

  /** 全部标记已读 */
  const markAllRead = async (): Promise<void> => {
    const prevUnread = unreadCount.value
    unreadCount.value = 0
    try {
      await notificationApi.markAllRead()
    } catch {
      unreadCount.value = prevUnread
    }
  }

  /** 登出 / 切账号时清空本地态 */
  const reset = () => {
    total.value = 0
    unreadCount.value = 0
    loaded.value = false
    error.value = ''
    stopPolling()
  }

  /** 开始轮询未读数（60s 一次，方案文档 §4.10） */
  const startPolling = (intervalMs: number = POLL_INTERVAL_MS) => {
    stopPolling()
    void fetchUnreadCount()
    pollTimer = setInterval(() => {
      void fetchUnreadCount()
    }, intervalMs)
  }

  const stopPolling = () => {
    if (pollTimer) {
      clearInterval(pollTimer)
      pollTimer = null
    }
  }

  return {
    unreadCount,
    total,
    loading,
    error,
    loaded,
    fetchUnreadCount,
    fetchList,
    markRead,
    markAllRead,
    reset,
    startPolling,
    stopPolling,
  }
}

/** 全站共用同一份通知状态（同 useToolFavorites 的单例做法）。 */
let shared: ReturnType<typeof createNotifications> | null = null

export const useNotifications = () => {
  if (!shared) {
    shared = createNotifications()
  }
  return shared
}
