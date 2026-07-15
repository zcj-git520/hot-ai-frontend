import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { effectScope } from 'vue'
import { useTabHash } from '~/app/composables/useTabHash'

type TabKey = 'risk' | 'learning' | 'recruit'
type TabHashResult = ReturnType<typeof useTabHash<TabKey>>

const validKeys = ['risk', 'learning', 'recruit'] as const

describe('useTabHash', () => {
  beforeEach(() => {
    window.location.hash = ''
  })

  // 显式管理 scope：每个测试创建独立的 effectScope，结束时 stop()，
  // 确保 onScopeDispose 触发、hashchange listener 被移除。
  let scope: ReturnType<typeof effectScope> | null = null
  afterEach(() => {
    scope?.stop()
    scope = null
  })

  function useScopedTabHash() {
    let result!: TabHashResult
    scope = effectScope()
    scope.run(() => { result = useTabHash(validKeys) })
    return result
  }

  it('初始无 hash 时返回第一个合法 key', () => {
    const { active } = useScopedTabHash()
    expect(active.value).toBe('risk')
  })

  it('解析当前 URL hash 为合法 key', () => {
    window.location.hash = '#learning'
    const { active } = useScopedTabHash()
    expect(active.value).toBe('learning')
  })

  it('非法 hash fallback 到第一个 key', () => {
    window.location.hash = '#bogus'
    const { active } = useScopedTabHash()
    expect(active.value).toBe('risk')
  })

  it('set 写入 hash 触发 active 更新', () => {
    const { active, set } = useScopedTabHash()
    set('recruit')
    expect(active.value).toBe('recruit')
    expect(window.location.hash).toBe('#recruit')
  })

  it('监听 hashchange 事件跨组件/浏览器返回按钮同步', () => {
    const { active } = useScopedTabHash()
    window.location.hash = '#recruit'
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    expect(active.value).toBe('recruit')

    scope?.stop()
    scope = null
    window.location.hash = '#learning'
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    expect(active.value).toBe('recruit')

    // 无 owner scope 的同步调用只能读取初始 hash，不能注册无法清理的 listener。
    window.location.hash = '#risk'
    const unscoped = useTabHash(validKeys)
    window.location.hash = '#learning'
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    expect(unscoped.active.value).toBe('risk')
  })

  it('set 触发的 hashchange 被忽略，但后续外部 hashchange 仍生效', () => {
    const { active, set } = useScopedTabHash()
    set('recruit')
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    expect(active.value).toBe('recruit')

    window.location.hash = '#learning'
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    expect(active.value).toBe('learning')
  })

  it('set 非法 key 是 no-op（不改 active 也不改 hash）', () => {
    const { active, set } = useScopedTabHash()
    set('risk')
    // @ts-expect-error testing runtime no-op for an invalid key
    set('bogus')
    expect(active.value).toBe('risk')
    expect(window.location.hash).toBe('#risk')
  })
})
