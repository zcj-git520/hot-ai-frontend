import { describe, it, expect, beforeEach } from 'vitest'
import { useTabHash } from '~/app/composables/useTabHash'

describe('useTabHash', () => {
  beforeEach(() => {
    window.location.hash = ''
  })

  it('初始无 hash 时返回第一个合法 key', () => {
    const { active } = useTabHash(['risk', 'learning', 'recruit'] as const)
    expect(active.value).toBe('risk')
  })

  it('解析当前 URL hash 为合法 key', () => {
    window.location.hash = '#learning'
    const { active } = useTabHash(['risk', 'learning', 'recruit'] as const)
    expect(active.value).toBe('learning')
  })

  it('非法 hash fallback 到第一个 key', () => {
    window.location.hash = '#bogus'
    const { active } = useTabHash(['risk', 'learning', 'recruit'] as const)
    expect(active.value).toBe('risk')
  })

  it('set 写入 hash 触发 active 更新', () => {
    const { active, set } = useTabHash(['risk', 'learning', 'recruit'] as const)
    set('recruit')
    expect(active.value).toBe('recruit')
    expect(window.location.hash).toBe('#recruit')
  })

  it('监听 hashchange 事件跨组件/浏览器返回按钮同步', () => {
    const { active } = useTabHash(['risk', 'learning', 'recruit'] as const)
    window.location.hash = '#recruit'
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    expect(active.value).toBe('recruit')
  })
})