import { describe, expect, it } from 'vitest'

import { toolLabel } from '~/composables/useAssistant'

describe('toolLabel', () => {
  it('把子代理委派显示成人话', () => {
    expect(toolLabel('task')).toBe('调用子分析师')
  })

  it('未知工具名原样返回（不编造标签）', () => {
    expect(toolLabel('some_unknown_tool')).toBe('some_unknown_tool')
  })

  it('工具模块的三个工具标签（D17-03 / 契约 13）', () => {
    expect(toolLabel('get_tool')).toBe('查询工具详情')
    expect(toolLabel('recommend_tools')).toBe('推荐工具')
    expect(toolLabel('compare_tools')).toBe('对比工具')
    expect(toolLabel('search_tools')).toBe('检索工具库')
  })
})
