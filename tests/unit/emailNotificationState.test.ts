import { describe, it, expect } from 'vitest'
import {
  buildEmailNotificationPayload,
  mergeEmailNotificationSettings,
} from '~/app/lib/emailNotificationState'
import type { EmailNotificationSettings } from '~/app/types/notification'

const current: EmailNotificationSettings = {
  system_update: true,
  new_content: false,
  weekly_digest: true,
  daily_digest: false,
}

describe('mergeEmailNotificationSettings', () => {
  it('只给 new_content 时，其他字段保持原值', () => {
    const merged = mergeEmailNotificationSettings(current, { new_content: true })

    expect(merged.new_content).toBe(true)
    expect(merged.weekly_digest).toBe(true)
    expect(merged.daily_digest).toBe(false)
    expect(merged.system_update).toBe(true)
  })

  it('显式给 false 也算「给出了」—— 会被覆盖成 false', () => {
    const merged = mergeEmailNotificationSettings(current, { weekly_digest: false })

    expect(merged.weekly_digest).toBe(false)
    expect(merged.system_update).toBe(true)
    expect(merged.new_content).toBe(false)
  })

  it('只传 weekly_digest:false：system_update 与 new_content 不被改写', () => {
    const base: EmailNotificationSettings = {
      system_update: false,
      new_content: true,
      weekly_digest: true,
      daily_digest: true,
    }

    const merged = mergeEmailNotificationSettings(base, { weekly_digest: false })

    // 显式传 false = 本次要改（不是「不修改」）
    expect(merged.weekly_digest).toBe(false)
    // 缺席的字段保持原值
    expect(merged.system_update).toBe(false)
    expect(merged.new_content).toBe(true)
    expect(merged.daily_digest).toBe(true)
  })

  it('空 patch 不动任何字段', () => {
    expect(mergeEmailNotificationSettings(current, {})).toEqual(current)
    expect(mergeEmailNotificationSettings(current)).toEqual(current)
  })

  it('不改动传入的 current（纯函数）', () => {
    const before = { ...current }
    mergeEmailNotificationSettings(current, { new_content: true })

    expect(current).toEqual(before)
  })
})

describe('buildEmailNotificationPayload', () => {
  it('payload 带上 daily_digest，被切换的字段取新值', () => {
    const payload = buildEmailNotificationPayload(current, 'daily_digest', true)

    expect(payload).toEqual({
      system_update: true,
      new_content: false,
      daily_digest: true,
      weekly_digest: true,
    })
    expect(Object.keys(payload).sort()).toEqual([
      'daily_digest',
      'new_content',
      'system_update',
      'weekly_digest',
    ])
  })

  it('weekly_digest 原值为 false 时干脆缺席（绝不显式写 false）', () => {
    const base: EmailNotificationSettings = {
      system_update: true,
      new_content: true,
      weekly_digest: false,
      daily_digest: false,
    }

    const payload = buildEmailNotificationPayload(base, 'daily_digest', true)

    // 缺席 = 后端不修改，库里原值保持 false；
    // 显式写 false 会触发后端「显式 false → 写退订记录」的联动。
    expect('weekly_digest' in payload).toBe(false)
    expect(payload.daily_digest).toBe(true)
  })

  it('切 new_content 不会把 daily_digest 改掉', () => {
    const payload = buildEmailNotificationPayload(current, 'new_content', true)

    expect(payload.new_content).toBe(true)
    expect(payload.daily_digest).toBe(false)
    expect(payload.weekly_digest).toBe(true)
  })
})
