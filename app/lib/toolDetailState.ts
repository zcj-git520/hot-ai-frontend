/**
 * 工具详情页（/tools/[slug]）的纯函数与文案常量。
 * 不依赖 Nuxt runtime，可直接单测。
 */
import { PRICING_LABEL, DIFFICULTY_LABEL } from '~/app/lib/toolListState'
import type { Tool } from '~/types/tool'

// ---------------------------------------------------------------------------
// 价格明细：pricing JSON 字符串 → 易读方案列表
// ---------------------------------------------------------------------------
export interface PricingPlan {
  /** 原始档位 key（平铺形状为 'default'） */
  key: string
  /** 展示名：免费版 / Plus / Access / 标准方案 … */
  label: string
  /** 价格，如 "$20/月" / "按需付费" */
  price?: string
  /** 额度 / 限制说明，如 "每天消息限额" */
  limit?: string
  /** 包含的功能列表 */
  features: string[]
  /** 是否可用（free.available === false 时展示不可用） */
  available?: boolean
  /** 试用说明，如 "5天试用" */
  trial?: string
}

function isPlainObject(v: unknown): v is Record<string, any> {
  return !!v && typeof v === 'object' && !Array.isArray(v)
}

function toText(v: unknown): string | undefined {
  if (typeof v === 'string') {
    const s = v.trim()
    return s || undefined
  }
  if (typeof v === 'number' && Number.isFinite(v)) return String(v)
  return undefined
}

function toTextList(v: unknown): string[] {
  if (!Array.isArray(v)) return []
  return v
    .map((item) => {
      if (typeof item === 'string') return item.trim()
      if (typeof item === 'number' && Number.isFinite(item)) return String(item)
      return ''
    })
    .filter(Boolean)
}

/**
 * 解析 pricing（JSON 字符串或已解析对象）。
 * 覆盖 4 种实测形状：
 *   1. 平铺   { price, features[] }
 *   2. 分档   { free: { available, limit?, features? }, plus: { name, price, features[] }, ... }
 *   3. 单档   { paid: { name, price, features[] } }
 *   4. 试用   { free: { available: false, trial }, creator: { name, price, features[] } }
 * 空 / 非法 JSON / 未知形状 → []（调用方不显示该小节）。
 */
export function parsePricing(pricing: unknown): PricingPlan[] {
  let parsed: unknown = pricing
  if (typeof pricing === 'string') {
    const text = pricing.trim()
    if (!text) return []
    try {
      parsed = JSON.parse(text)
    } catch {
      return []
    }
  }
  if (!isPlainObject(parsed)) return []

  // 形状 1：顶层有 price → 单一方案
  const topPrice = toText(parsed.price)
  if (topPrice !== undefined) {
    const plan: PricingPlan = {
      key: 'default',
      label: toText(parsed.name) || '标准方案',
      price: topPrice,
      features: toTextList(parsed.features),
    }
    const limit = toText(parsed.limit)
    if (limit) plan.limit = limit
    const trial = toText(parsed.trial)
    if (trial) plan.trial = trial
    if (typeof parsed.available === 'boolean') plan.available = parsed.available
    return [plan]
  }

  // 形状 2/3/4：按档位遍历（保持原 JSON 的键顺序）
  const plans: PricingPlan[] = []
  for (const [key, raw] of Object.entries(parsed)) {
    if (!isPlainObject(raw)) continue
    const price = toText(raw.price)
    const limit = toText(raw.limit)
    const name = toText(raw.name)
    const features = toTextList(raw.features)
    const trial = toText(raw.trial)
    const available = typeof raw.available === 'boolean' ? raw.available : undefined

    // 跳过既无价格/额度/名称/功能，也无可用标记/试用说明的空对象
    if (
      price === undefined &&
      limit === undefined &&
      name === undefined &&
      features.length === 0 &&
      trial === undefined &&
      available === undefined
    ) {
      continue
    }

    const plan: PricingPlan = {
      key,
      label: key === 'free' ? '免费版' : name || key,
      features,
    }
    if (price !== undefined) plan.price = price
    if (limit !== undefined) plan.limit = limit
    if (trial !== undefined) plan.trial = trial
    if (available !== undefined) plan.available = available
    plans.push(plan)
  }
  return plans
}

// ---------------------------------------------------------------------------
// 文案映射
// ---------------------------------------------------------------------------
export function pricingModelLabel(model?: string | null): string {
  if (!model) return ''
  return (PRICING_LABEL as Record<string, string>)[model] || model
}

export function difficultyLabel(diff?: string | null): string {
  if (!diff) return ''
  return (DIFFICULTY_LABEL as Record<string, string>)[diff] || diff
}

export const RELATION_TYPE_LABEL: Record<string, string> = {
  alternative: '同类替代',
  complement: '搭配使用',
  related: '相关',
}

export function formatRelationType(type?: string | null): string {
  if (!type) return '相关'
  return RELATION_TYPE_LABEL[type] || type
}

// ---------------------------------------------------------------------------
// 风险等级配色（与 components/profession/RiskSuite.vue 的 RISK_META 一致）
// ---------------------------------------------------------------------------
export const RISK_COLOR: Record<string, string> = {
  extreme: '#B5202A',
  high: '#A87326',
  medium: '#1A1714',
  low: '#3F5D3A',
}

export const RISK_LABEL: Record<string, string> = {
  extreme: '极高',
  high: '高',
  medium: '中',
  low: '低',
}

export function riskColor(level?: string | null): string {
  return (level && RISK_COLOR[level]) || RISK_COLOR.medium
}

export function riskLabel(level?: string | null): string {
  return (level && RISK_LABEL[level]) || RISK_LABEL.medium
}

// ---------------------------------------------------------------------------
// D1 用法卡
// ---------------------------------------------------------------------------
export interface ToolUsageTitle {
  /** 「在『设计师』岗位上，建议这样用」或通用标题 */
  title: string
  /** 「为『设计师』生成」；profession 为空时为 '' */
  badge: string
}

export function buildToolUsageTitle(profession?: string | null): ToolUsageTitle {
  const name = typeof profession === 'string' ? profession.trim() : ''
  if (name) {
    return {
      title: `在『${name}』岗位上，建议这样用`,
      badge: `为『${name}』生成`,
    }
  }
  return { title: '通用上手建议', badge: '' }
}

/** 前端静态引导（D1 请求失败 / 超时 / code!==200 时的兜底，固定 3 条） */
export const STATIC_USAGE_GUIDE = {
  title: '通用上手建议',
  tips: [
    '先用一句话写清你要得到的产出（文档、图片、代码或分析），再补充对象与约束条件。',
    '把任务拆成「输入材料 → 期望结果 → 格式要求」三步，分步追问往往比一次长提示更稳。',
    '先用工具的免费额度完成一个小样例，确认效果符合预期后再投入正式工作流。',
  ] as string[],
  starterPrompt:
    '请帮我完成一个「[具体任务]」：输入材料是 [材料/背景]，希望得到 [产出形式]，请按 [步骤/格式] 给出结果。',
}

/** 降级标识文案（fallback / 前端静态引导共用） */
export const USAGE_DEGRADED_NOTICE = 'AI 暂不可用，以下为静态引导'

// ---------------------------------------------------------------------------
// 工具上下文（问 AI / 助手「正在读」）
// ---------------------------------------------------------------------------
export function buildToolContext(
  tool: Pick<Tool, 'id' | 'slug' | 'name' | 'description'>
): { type: 'tool'; id: number; slug: string; title: string; summary: string } {
  return {
    type: 'tool',
    id: tool.id,
    slug: tool.slug,
    title: tool.name,
    summary: tool.description,
  }
}

// ---------------------------------------------------------------------------
// 其它小工具
// ---------------------------------------------------------------------------
export function isNotFoundError(err: any): boolean {
  return (
    err?.response?.status === 404 ||
    err?.status === 404 ||
    err?.code === 404 ||
    err?.response?.data?.code === 404
  )
}

/** 详情页/相关列表统一的日期展示（YYYY.MM.DD） */
export function formatToolDate(value?: string | null): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
}

/** 关联数组兜底：缺失 / null / 非数组 → [] */
export function ensureArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : []
}
