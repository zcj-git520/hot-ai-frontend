import { ref, onMounted, onBeforeUnmount, getCurrentInstance } from 'vue'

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
      queueMicrotask(() => { ignoreNext = false })
    }
    active.value = next
  }

  // When called inside a Vue component setup, hook into lifecycle for proper
  // SSR safety and cleanup. When called standalone (tests, plain functions),
  // wire up synchronously since lifecycle hooks won't fire.
  const hasInstance = getCurrentInstance() !== null

  if (hasInstance) {
    onMounted(() => {
      read()
      window.addEventListener('hashchange', onHashChange)
    })
    onBeforeUnmount(() => {
      window.removeEventListener('hashchange', onHashChange)
    })
  } else if (typeof window !== 'undefined') {
    read()
    window.addEventListener('hashchange', onHashChange)
  }

  return { active, set }
}