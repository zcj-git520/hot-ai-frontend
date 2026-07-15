import { effectScope, getCurrentInstance, getCurrentScope, onBeforeUnmount, onMounted, onScopeDispose, ref } from 'vue'

export function useTabHash<K extends string>(validKeys: readonly K[]) {
  const first = validKeys[0]
  const validSet = new Set<string>(validKeys)
  const active = ref<K>(first)
  let ignoreNext = false

  function read() {
    const raw = (typeof window !== 'undefined' ? window.location.hash : '').replace(/^#/, '')
    active.value = (validSet.has(raw) ? raw : first) as K
  }

  function onHashChange() {
    if (ignoreNext) { ignoreNext = false; return }
    read()
  }

  function set(next: K) {
    if (!validSet.has(next)) return
    ignoreNext = true
    if (typeof window !== 'undefined') {
      window.location.hash = `#${next}`
      // 安全网：极少数情况下 hashchange 异步派发时再重置一次
      queueMicrotask(() => { ignoreNext = false })
    }
    active.value = next
  }

  const hasInstance = getCurrentInstance() !== null
  const hasScopeOwner = getCurrentScope() !== undefined
  const scope = effectScope()

  scope.run(() => {
    const removeHashChangeListener = () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('hashchange', onHashChange)
      }
    }

    onScopeDispose(removeHashChangeListener)

    if (hasInstance) {
      onMounted(() => {
        read()
        window.addEventListener('hashchange', onHashChange)
      })
      onBeforeUnmount(removeHashChangeListener)
    } else if (typeof window !== 'undefined') {
      read()
      if (hasScopeOwner) {
        window.addEventListener('hashchange', onHashChange)
      }
    }
  })

  return { active, set }
}
