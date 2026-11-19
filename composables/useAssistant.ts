import { ref } from 'vue'
import { API_BASE_URL } from '~/app/lib/api'
import { useAuth } from '~/composables/useAuth'

export interface AssistantMessage {
  role: 'user' | 'assistant'
  content: string
  created_at?: number
}

export interface AssistantConversation {
  id: string
  title: string
  created_at: number
  updated_at: number
}

/**
 * 助手会话状态。
 *
 * SSE 用 fetch + ReadableStream 而不是 EventSource ——
 * EventSource 不能带 Authorization 头，而助手要靠 token 装配用户态工具。
 *
 * API base 复用 app/lib/api.ts 的 API_BASE_URL（当前 hostname → nginx），
 * 不要用 useRuntimeConfig().public.apiBaseUrl ——
 * 生产上没设 NUXT_PUBLIC_API_URL 时它会退回 http://localhost/api，
 * 浏览器就拿它去请求用户自己机器，助手直接打不通。
 *
 * 注意：API_BASE_URL 不含 /api，下面的调用路径自带 /api 前缀，别重复拼。
 */
export const useAssistant = () => {
  // useAuth() 内部用了 useState —— 必须在 setup 上下文里调用。
  // 所以在 composable 创建时就把 token 的 ref 拿稳（ref 本身是全局共享的，
  // 之后随时读 .value 都不会丢响应性），事件处理器里只读不建。
  const { token } = useAuth()

  const open = ref(false)
  const conversationId = ref('')
  const conversations = ref<AssistantConversation[]>([])
  const messages = ref<AssistantMessage[]>([])
  const streaming = ref(false)
  const streamingText = ref('')
  const activeTool = ref('')
  const error = ref('')

  const apiBase = () => `${API_BASE_URL}/api/ai`

  function authHeaders(): Record<string, string> {
    // token 优先取 useState 里的（登录态同步的），
    // 兜底读 localStorage —— 跟 app/lib/api.ts 的 axios 拦截器同一口径，
    // 避免 restoreAuth() 还没跑完就发请求。
    const t =
      token.value ||
      (typeof window !== 'undefined' ? localStorage.getItem('token') : null) ||
      ''
    return t ? { Authorization: `Bearer ${t}` } : {}
  }

  async function loadConversations() {
    try {
      const res: any = await $fetch(`${apiBase()}/conversations`, { headers: authHeaders() })
      conversations.value = res?.data ?? []
    } catch (e) {
      conversations.value = []
    }
  }

  async function openConversation(id: string) {
    conversationId.value = id
    try {
      const res: any = await $fetch(`${apiBase()}/conversations/${id}/messages`, {
        headers: authHeaders(),
      })
      messages.value = res?.data ?? []
    } catch (e) {
      messages.value = []
    }
  }

  // 并发去重：toggle()（开抽屉）和 send()（发第一条消息）可能几乎同时触发建会话。
  // 不去重的话会建出两个会话 —— 先建那个被丢在后台（空会话），
  // 而用户的消息落进了后建的那个，看起来像「消息丢了」。
  let conversationPending: Promise<string> | null = null

  function newConversation(): Promise<string> {
    if (conversationPending) return conversationPending

    const p = (async () => {
      try {
        const res: any = await $fetch(`${apiBase()}/conversations`, {
          method: 'POST',
          headers: authHeaders(),
          body: { title: '新会话' },
        })
        conversationId.value = res?.data?.id ?? ''
        messages.value = []
        await loadConversations()
        return conversationId.value
      } catch (e) {
        error.value = '创建会话失败'
        return ''
      }
    })()

    conversationPending = p
    // 完成后放掉，下一次可以再建新会话
    p.then(() => {
      if (conversationPending === p) conversationPending = null
    })
    return p
  }

  async function send(text: string) {
    const content = text.trim()
    if (!content || streaming.value) return
    if (!conversationId.value) await newConversation()
    if (!conversationId.value) return

    error.value = ''
    messages.value.push({ role: 'user', content })
    streaming.value = true
    streamingText.value = ''
    activeTool.value = ''

    try {
      const res = await fetch(`${apiBase()}/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
          ...authHeaders(),
        },
        body: JSON.stringify({ conversation_id: conversationId.value, message: content }),
      })

      // 后端的错误路径（消息空 / 会话 id 空 / 队列满 429）走的是 fail() ——
      // 返回 HTTP 200 + application/json 的 {code,message,data}，**不是** SSE 帧。
      // 不看 content-type 就会把这段 JSON 当 SSE 解析，最后什么都不显示。
      const contentType = res.headers.get('content-type') || ''
      if (!res.ok || !res.body || !contentType.includes('text/event-stream')) {
        const body = await res.text().catch(() => '')
        let msg = ''
        try {
          msg = JSON.parse(body)?.message || ''
        } catch {
          // 不是 JSON —— 用原始文本的前 80 字
        }
        error.value = msg || `请求失败（${res.status}）${body.slice(0, 80)}`
        return
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      const handleFrame = (raw: string) => {
        // 一个帧里可能有多行 data:（SSE 允许），这里拼起来再解析
        const payload = raw
          .split('\n')
          .filter((l) => l.startsWith('data:'))
          .map((l) => l.slice(5).trimStart())
          .join('\n')
        if (!payload) return

        let evt: any
        try {
          evt = JSON.parse(payload)
        } catch (e) {
          // 半截 JSON —— 下一帧补上（正常情况下不会走到这里）
          return
        }

        if (evt?.type === 'token') {
          // 后端只在工具「开始调用」时发 tool 帧，没有「工具结束」帧 ——
          // 不在这里清掉的话，「正在查询 X」会一直挂到整段回答结束。
          // 一旦开始吐字，说明工具已经查完、模型在写了。
          if (activeTool.value) activeTool.value = ''
          streamingText.value += evt.content ?? ''
        } else if (evt?.type === 'tool') {
          activeTool.value = evt.name ?? ''
        } else if (evt?.type === 'done') {
          if (evt.conversation_id) conversationId.value = evt.conversation_id
          const content = evt.content || streamingText.value
          if (content) messages.value.push({ role: 'assistant', content })
          streamingText.value = ''
        } else if (evt?.type === 'error') {
          error.value = evt.message ?? '出错了'
        }
      }

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        // SSE 以空行分帧
        const frames = buffer.split('\n\n')
        buffer = frames.pop() ?? ''
        for (const frame of frames) handleFrame(frame)
      }

      // 流结束但没收到 done 帧（连接被掐断）：
      // 缓冲里剩下的最后一帧补处理，已收到的文本收尾
      if (buffer.trim()) handleFrame(buffer)
      if (streamingText.value) {
        messages.value.push({ role: 'assistant', content: streamingText.value })
        streamingText.value = ''
      }
    } catch (e: any) {
      error.value = e?.message || '连接中断'
      if (streamingText.value) {
        messages.value.push({ role: 'assistant', content: streamingText.value })
        streamingText.value = ''
      }
    } finally {
      streaming.value = false
      activeTool.value = ''
    }
  }

  function toggle() {
    open.value = !open.value
    if (!open.value) return
    if (!conversationId.value) newConversation()
    else loadConversations()
  }

  return {
    open,
    conversationId,
    conversations,
    messages,
    streaming,
    streamingText,
    activeTool,
    error,
    loadConversations,
    openConversation,
    newConversation,
    send,
    toggle,
  }
}
