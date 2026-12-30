/**
 * 邮件推送开关（`users.preferences.email_notifications`）的状态合并语义。
 *
 * 后端 `UpdateUserPreferences` 对 `email_notifications` 是**逐字段合并**
 * （internal/service/user_service.go）：字段都是 `*bool`，
 * **只有显式传了的字段才写库，缺席 = 不修改**。
 * （早年是整体赋值，前端少传一个字段就会被静默覆盖成 false；那个口径已经过时。）
 *
 * 这里把这套语义做成纯函数，好让「什么算『给了』」有一个可单测的落点，
 * 顺便给组件一个构造 payload 的地方。纯函数，不依赖 Nuxt runtime。
 */

import type { EmailNotificationSettings } from '~/app/types/notification'

/** 开关的键 */
export type EmailNotificationKey = 'system_update' | 'new_content' | 'weekly_digest' | 'daily_digest'

/**
 * 局部更新：只列出「要改的」字段。
 * 缺席的键 = 后端不动它；显式给的 `false` = 要写成 false。
 */
export type EmailNotificationPatch = Partial<Record<EmailNotificationKey, boolean>>

/** 开关的默认值 —— 全关 */
export const DEFAULT_EMAIL_NOTIFICATION_SETTINGS: EmailNotificationSettings = {
  system_update: false,
  new_content: false,
  weekly_digest: false,
  daily_digest: false,
}

/**
 * 逐字段合并：patch 里**显式给出**的字段覆盖 current，其余保持原值。
 *
 * 「显式给出」= 该键在 patch 上存在且值不是 undefined（`false` 也算给出）。
 * 空 patch 不动任何字段。
 */
export function mergeEmailNotificationSettings(
  current: EmailNotificationSettings,
  patch: EmailNotificationPatch = {},
): EmailNotificationSettings {
  const merged: EmailNotificationSettings = { ...current }
  const keys: EmailNotificationKey[] = ['system_update', 'new_content', 'weekly_digest', 'daily_digest']

  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(patch, key)) continue
    const value = patch[key]
    if (value === undefined) continue
    merged[key] = value
  }

  return merged
}

/**
 * 提交给后端的 payload。
 *
 * - `weekly_digest` 是**后端保留字段**（周报 timer 已停用），前端不再提供开关。
 *   只有它的原值为 `true` 时才原样回传；原值为 `false` 时**直接缺席**，
 *   绝不能显式写 `false` —— 后端「显式 false → 写退订记录」的联动会凭空给用户记一条退订。
 *   缺席 = 不修改 ⇒ 库里原值（false）保持不变。
 * - `system_update` / `new_content` / `daily_digest` 是当前仍在用的通道，
 *   整块提交（被切换的取新值，其余原样回传）对「逐字段合并」与旧的「整体赋值」都成立。
 */
export interface EmailNotificationPayload {
  system_update: boolean
  new_content: boolean
  daily_digest: boolean
  /** 仅在原值为 true 时出现 */
  weekly_digest?: boolean
}

export function buildEmailNotificationPayload(
  current: EmailNotificationSettings,
  toggledKey: EmailNotificationKey,
  nextValue: boolean,
): EmailNotificationPayload {
  const merged = mergeEmailNotificationSettings(current, { [toggledKey]: nextValue } as EmailNotificationPatch)

  return {
    system_update: merged.system_update,
    new_content: merged.new_content,
    daily_digest: merged.daily_digest,
    ...(merged.weekly_digest ? { weekly_digest: true } : {}),
  }
}
