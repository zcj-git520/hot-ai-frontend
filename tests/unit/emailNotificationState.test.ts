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
}

describe('mergeEmailNotificationSettings', () => {
  it('只给 new_content 时，另外两个字段保持原值', () => {
    const merged = mergeEmailNotificationSettings(current, { new_content: true })

    expect(merged.new_content).toBe(true)
    expect(merged.weekly_digest).toBe(true)
    expect(merged.system_update).toBe(true)
  })

  it('显式给 false 也算「给出了」—— 会被覆盖成 false', () => {
    const merged = mergeEmailNotificationSettings(current, { weekly_digest: false })

    expect(merged.weekly_digest).toBe(false)
    expect(merged.system_update).toBe(true)
    expect(merged.new_content).toBe(false)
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
  it('payload 三字段齐全，被切换的字段取新值', () => {
    const payload = buildEmailNotificationPayload(current, 'new_content', true)

    expect(payload).toEqual({
      system_update: true,
      new_content: true,
      weekly_digest: true,
    })
    expect(Object.keys(payload).sort()).toEqual(['new_content', 'system_update', 'weekly_digest'])
  })

  it('关掉周报：weekly_digest 变 false，其余两个不动', () => {
    const payload = buildEmailNotificationPayload(current, 'weekly_digest', false)

    expect(payload).toEqual({
      system_update: true,
      new_content: false,
      weekly_digest: false,
    })
  })
})
