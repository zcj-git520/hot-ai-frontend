/**
 * 站内通知类型 —— 契约见 hotAI/docs/article-push-plan.md §3.2 / §4.4
 * 后端 GET /api/notifications 返回 items[]，字段与 notifications 表一致
 * （migrations/008b_create_tools_tables.sql）。
 */
export interface NotificationItem {
  id: number | string
  /** article | review | comment | template ... */
  type: string
  title: string
  content?: string
  /** 跳转地址，后端给的是站内相对路径，如 /articles/12 */
  action_url?: string
  action_target_id?: number | string
  /** article 时点击进文章详情 */
  action_target_type?: string
  is_read: boolean
  read_at?: string
  created_at?: string
}

export interface NotificationListResult {
  items: NotificationItem[]
  total: number
  page: number
  pageSize: number
}

/** 用户邮件推送偏好 —— users.preferences.email_notifications */
export interface EmailNotificationSettings {
  system_update: boolean
  /** 站内通知（新文章）—— 不再发邮件；字段名保留，后端兼容 */
  new_content: boolean
  /** 旧周报通道 —— 后端 timer 已停用，前端不再提供开关，仅原样回传/不写 */
  weekly_digest: boolean
  /** 每日汇总 —— 每天 09:00 送达前一天的文章（后端新增字段） */
  daily_digest: boolean
}
