import { describe, expect, it } from 'vitest'

import { toolLabel } from '~/composables/useAssistant'

describe('toolLabel', () => {
  it('把子代理委派显示成人话', () => {
    expect(toolLabel('task')).toBe('调用子分析师')
  })

  it('未知工具名原样返回（不编造标签）', () => {
    expect(toolLabel('some_unknown_tool')).toBe('some_unknown_tool')
  })
})
