import { describe, expect, it } from 'vitest'
import {
  STATIC_USAGE_GUIDE,
  USAGE_DEGRADED_NOTICE,
  buildToolContext,
  buildToolUsageTitle,
  difficultyLabel,
  ensureArray,
  formatRelationType,
  formatToolDate,
  isNotFoundError,
  parsePricing,
  pricingModelLabel,
  riskColor,
  riskLabel,
} from '~/app/lib/toolDetailState'

describe('parsePricing · 4 种实测形状', () => {
  it('形状 1 平铺 { price, features }（midjourney）', () => {
    const plans = parsePricing(
      JSON.stringify({ price: '$10/月', features: ['无限生成', '高分辨率输出', '多种风格预设'] })
    )
    expect(plans).toEqual([
      {
        key: 'default',
        label: '标准方案',
        price: '$10/月',
        features: ['无限生成', '高分辨率输出', '多种风格预设'],
      },
    ])
  })

  it('形状 2 分档 { free, plus, ... }（chatgpt）', () => {
    const plans = parsePricing(
      JSON.stringify({
        free: { available: true, limit: '每天消息限额', features: ['基础对话', '基础写作'] },
        plus: { name: 'Plus', price: '$20/月', features: ['无限对话', 'GPT-4访问', '优先支持'] },
      })
    )
    expect(plans).toEqual([
      {
        key: 'free',
        label: '免费版',
        available: true,
        limit: '每天消息限额',
        features: ['基础对话', '基础写作'],
      },
      {
        key: 'plus',
        label: 'Plus',
        price: '$20/月',
        features: ['无限对话', 'GPT-4访问', '优先支持'],
      },
    ])
  })

  it('形状 3 单档 { paid: { name, price, features } }（sora）', () => {
    const plans = parsePricing(
      JSON.stringify({
        paid: { name: 'Access', price: '按需付费', features: ['高质量视频生成', '长视频支持'] },
      })
    )
    expect(plans).toEqual([
      {
        key: 'paid',
        label: 'Access',
        price: '按需付费',
        features: ['高质量视频生成', '长视频支持'],
      },
    ])
  })

  it('形状 4 { free: { available: false, trial }, creator: {...} }（jasper）', () => {
    const plans = parsePricing(
      JSON.stringify({
        free: { available: false, trial: '5天试用' },
        creator: { name: 'Creator', price: '$49/月', features: ['50+模板', '多语言支持'] },
      })
    )
    expect(plans).toEqual([
      { key: 'free', label: '免费版', available: false, trial: '5天试用', features: [] },
      {
        key: 'creator',
        label: 'Creator',
        price: '$49/月',
        features: ['50+模板', '多语言支持'],
      },
    ])
  })

  it('键不固定的档位（pro / professional / unlimited）按 name 显示，缺 name 回落 key', () => {
    expect(
      parsePricing({
        free: { available: true, features: ['无限使用'] },
        unlimited: { name: 'Unlimited', price: '$10/月', features: [] },
      })
    ).toEqual([
      { key: 'free', label: '免费版', available: true, features: ['无限使用'] },
      { key: 'unlimited', label: 'Unlimited', price: '$10/月', features: [] },
    ])
    expect(parsePricing({ pro: { price: '$20/月' } })).toEqual([
      { key: 'pro', label: 'pro', price: '$20/月', features: [] },
    ])
  })

  it('非法 JSON / 空值 / 非对象 → []', () => {
    expect(parsePricing('not-json')).toEqual([])
    expect(parsePricing('')).toEqual([])
    expect(parsePricing('   ')).toEqual([])
    expect(parsePricing(null)).toEqual([])
    expect(parsePricing(undefined)).toEqual([])
    expect(parsePricing('[]')).toEqual([])
    expect(parsePricing('123')).toEqual([])
    expect(parsePricing('"str"')).toEqual([])
    expect(parsePricing({})).toEqual([])
  })

  it('跳过空档位 / 非对象值，不产生空方案', () => {
    expect(parsePricing({ free: {}, junk: 'x', pro: { name: 'Pro', price: '$20/月' } })).toEqual([
      { key: 'pro', label: 'Pro', price: '$20/月', features: [] },
    ])
  })
})

describe('buildToolUsageTitle', () => {
  it('profession 非空 → 个性化标题 + 「为『X』生成」标注', () => {
    expect(buildToolUsageTitle('设计师')).toEqual({
      title: '在『设计师』岗位上，建议这样用',
      badge: '为『设计师』生成',
    })
    expect(buildToolUsageTitle('  设计师  ').title).toBe('在『设计师』岗位上，建议这样用')
  })

  it('profession 为 null / 空串 → 通用标题、无标注', () => {
    const generic = buildToolUsageTitle(null)
    expect(generic.badge).toBe('')
    expect(generic.title).toBe('通用上手建议')
    expect(generic.title).not.toContain('设计师')
    expect(buildToolUsageTitle(undefined)).toEqual(generic)
    expect(buildToolUsageTitle('')).toEqual(generic)
    expect(buildToolUsageTitle('   ')).toEqual(generic)
  })

  it('静态引导常量：3 条 tips + 非空起手提示词 + 降级文案', () => {
    expect(STATIC_USAGE_GUIDE.tips).toHaveLength(3)
    expect(STATIC_USAGE_GUIDE.starterPrompt.length).toBeGreaterThan(0)
    expect(USAGE_DEGRADED_NOTICE).toContain('静态引导')
  })
})

describe('formatRelationType', () => {
  it('alternative 同类替代 / complement 搭配使用 / related 相关', () => {
    expect(formatRelationType('alternative')).toBe('同类替代')
    expect(formatRelationType('complement')).toBe('搭配使用')
    expect(formatRelationType('related')).toBe('相关')
    expect(formatRelationType('weird')).toBe('weird')
    expect(formatRelationType(null)).toBe('相关')
  })
})

describe('isNotFoundError', () => {
  it('识别 404（axios response.status / error.code / response.data.code）', () => {
    expect(isNotFoundError({ response: { status: 404 } })).toBe(true)
    expect(isNotFoundError({ code: 404, message: 'tool not found' })).toBe(true)
    expect(isNotFoundError({ response: { status: 400 } })).toBe(false)
    expect(isNotFoundError({ code: 500 })).toBe(false)
    expect(isNotFoundError(null)).toBe(false)
    expect(isNotFoundError(new Error('network'))).toBe(false)
  })
})

describe('其它映射 / 小工具', () => {
  it('价格模式 / 难度中文映射', () => {
    expect(pricingModelLabel('free')).toBe('免费')
    expect(pricingModelLabel('freemium')).toBe('免费增值')
    expect(pricingModelLabel('paid')).toBe('付费')
    expect(pricingModelLabel('opensource')).toBe('开源')
    expect(pricingModelLabel('')).toBe('')
    expect(difficultyLabel('beginner')).toBe('入门')
    expect(difficultyLabel('intermediate')).toBe('进阶')
    expect(difficultyLabel('advanced')).toBe('高级')
  })

  it('风险等级配色与文案', () => {
    expect(riskColor('extreme')).toBe('#B5202A')
    expect(riskColor('high')).toBe('#A87326')
    expect(riskColor('medium')).toBe('#1A1714')
    expect(riskColor('low')).toBe('#3F5D3A')
    expect(riskColor('unknown')).toBe('#1A1714')
    expect(riskLabel('high')).toBe('高')
    expect(riskLabel(null)).toBe('中')
  })

  it('buildToolContext 含 slug（D17-04 契约）', () => {
    expect(
      buildToolContext({ id: 7, slug: 'midjourney', name: 'Midjourney', description: 'AI 图像生成' })
    ).toEqual({
      type: 'tool',
      id: 7,
      slug: 'midjourney',
      title: 'Midjourney',
      summary: 'AI 图像生成',
    })
  })

  it('formatToolDate / ensureArray', () => {
    expect(formatToolDate('2026-12-18T00:00:00+08:00')).toBe('2026.12.18')
    expect(formatToolDate('')).toBe('—')
    expect(formatToolDate(null)).toBe('—')
    expect(ensureArray([1, 2])).toEqual([1, 2])
    expect(ensureArray(null)).toEqual([])
    expect(ensureArray(undefined)).toEqual([])
    expect(ensureArray('x')).toEqual([])
  })
})
