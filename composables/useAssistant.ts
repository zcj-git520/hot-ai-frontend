import { ref, computed } from 'vue'
import { API_BASE_URL } from '~/app/lib/api'
import { useAuth } from '~/composables/useAuth'

export interface AssistantMessage {
  role: 'user' | 'assistant'
  content: string
  created_at?: number
  /** 「思考链路」：这一轮助手调用了哪些工具、各自查到了什么（后端随消息一起存） */
  steps?: AssistantStep[]
}

/** 工具名 → 中文标签。内部标识不该直接甩给用户看。 */
const TOOL_LABELS: Record<string, string> = {
  query_profession: '查询职业风险',
  search_articles: '检索站内资讯',
  search_tools: '检索工具库',
  get_tool: '查询工具详情',
  recommend_tools: '推荐工具',
  compare_tools: '对比工具',
  get_my_profile: '读取我的画像',
  calculator: '计算',
  web_search: '联网检索',
  wechat_article: '抓取微信文章',
  // 子代理委派 —— 子代理内部的工具调用不在父流里，只能显示这一层
  task: '调用子分析师'
}

export function toolLabel(name: string): string {
  return TOOL_LABELS[name] || name
}

/** 工具参数渲染成一行人能读的文本，如 name="程序员" limit=10 */
export function formatArgs(args: unknown): string {
  if (!args || typeof args !== 'object' || Array.isArray(args)) return ''
  const parts: string[] = []
  for (const [key, value] of Object.entries(args as Record<string, unknown>)) {
    if (typeof value === 'string') parts.push(`${key}="${value}"`)
    else if (typeof value === 'number' || typeof value === 'boolean') parts.push(`${key}=${value}`)
    else if (Array.isArray(value)) parts.push(`${key}=[${value.length} 项]`)
    else if (value && typeof value === 'object') parts.push(`${key}=…`)
  }
  return parts.join(' ')
}

/** 页面上下文 —— 用户正在读的内容，助手得知道「这条」指哪条。 */
export interface AssistantContext {
  type: string
  id?: string | number
  /** 工具页上下文专用：工具 slug */
  slug?: string
  title?: string
  summary?: string
  depth_level?: string
  ai_directness?: string
  confidence?: number
  key_points?: string[]
  profession_impacts?: Array<{ profession: string; relevance: number }>
}

/** 助手回答里提到的工具卡片（steps[].tools，schema 见契约附录 A） */
export interface AssistantToolCard {
  slug: string
  name: string
  icon?: string
  description?: string
}

/** 思考链路的一环：查了什么工具 + 用了什么参数 + 查到了什么。 */
export interface AssistantStep {
  name: string
  summary?: string
  /** 模型给的参数，渲染成给人看的一行，如 name="程序员" */
  args_text?: string
  /** 模型给的参数（dict）—— task 那一步的 subagent_type 在这里 */
  args?: Record<string, any>
  /** 这一步查到的工具卡片（旧消息 / 旧帧没有该键） */
  tools?: AssistantToolCard[]
  /** 05B：子代理内部的步骤（只有 task 那一步有） */
  children?: AssistantStep[]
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
const createAssistant = () => {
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
  /** 本轮已调用过的工具 + 查到的结果，按顺序 —— 实时显示的「思考链路」 */
  const steps = ref<AssistantStep[]>([])
  /** 用户当前正在读的内容（文章等），随请求发给助手 */
  const context = ref<AssistantContext | null>(null)
  const error = ref('')
  /** 04C：harness 是否降级（true → 每条回答下挂「备用引擎」小标） */
  const degraded = ref(false)
  /** 07A：会话的前情摘要 + 它覆盖到第几条消息（压缩水位线） */
  const summary = ref('')
  const summaryUpto = ref(0)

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

  /**
   * 要显示的会话列表 = 服务端列表 + 本地追踪但不在服务端列表里的。
   *
   * 匿名用户的会话不在服务端任何用户列表下（后端 create 里 `if user_id:` 才挂），
   * 只靠服务端列表的话匿名用户永远看不到自己的历史 —— 也就永远清不掉。
   * 本地追踪的那份补上这个缺口。
   */
  const visibleConversations = computed<AssistantConversation[]>(() => {
    const server = conversations.value
    const known = new Set(server.map((c) => c.id))
    const local = trackedConversations()
      .filter((id) => !known.has(id))
      .map((id) => ({
        id,
        title: '未命名会话',
        created_at: 0,
        updated_at: 0
      }))
    return [...local, ...server]
  })

  /** 04C：读 harness 降级状态（失败时不误报，保持原值）。 */
  async function loadHealth() {
    try {
      const res: any = await $fetch(`${apiBase()}/health`)
      degraded.value = Boolean(res?.harness_degraded)
    } catch (e) {
      // 拿不到健康态 → 保持原值
    }
  }

  /** 07A：读会话的前情摘要 + 水位线。 */
  async function loadSummary(id: string) {
    if (!id) {
      summary.value = ''
      summaryUpto.value = 0
      return
    }
    try {
      const res: any = await $fetch(`${apiBase()}/conversations/${id}/summary`, {
        headers: authHeaders(),
      })
      const data = res?.data || {}
      summary.value = String(data.summary || '')
      summaryUpto.value = Number(data.summary_upto_count || 0)
    } catch (e) {
      summary.value = ''
      summaryUpto.value = 0
    }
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
    await loadSummary(id)
  }

  // 并发去重：toggle()（开抽屉）和 send()（发第一条消息）可能几乎同时触发建会话。
  // 不去重的话会建出两个会话 —— 先建那个被丢在后台（空会话），
  // 而用户的消息落进了后建的那个，看起来像「消息丢了」。
  let conversationPending: Promise<string> | null = null

  /**
   * 记住本浏览器创建过的会话 id。
   *
   * 为什么本地也要记一份：匿名用户的会话不会进用户列表（后端 create 里
   * `if user_id:` 才挂），所以「清空全部」光靠列表找不到它们。
   */
  const TRACKED_KEY = 'ai_assistant_convs'

  function trackedConversations(): string[] {
    try {
      const raw = localStorage.getItem(TRACKED_KEY)
      const arr = raw ? JSON.parse(raw) : []
      return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : []
    } catch (e) {
      return []
    }
  }

  function trackConversation(id: string) {
    if (!id) return
    try {
      const arr = trackedConversations()
      if (!arr.includes(id)) {
        arr.unshift(id)
        localStorage.setItem(TRACKED_KEY, JSON.stringify(arr.slice(0, 50)))
      }
    } catch (e) {
      // localStorage 不可用就算了，不影响主流程
    }
  }

  function untrackConversation(id: string) {
    try {
      localStorage.setItem(
        TRACKED_KEY,
        JSON.stringify(trackedConversations().filter((x) => x !== id))
      )
    } catch (e) {
      // 忽略
    }
  }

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
        trackConversation(conversationId.value)
        messages.value = []
        summary.value = ''
        summaryUpto.value = 0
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
    loadHealth()
    streaming.value = true
    streamingText.value = ''
    activeTool.value = ''
    steps.value = []

    try {
      const res = await fetch(`${apiBase()}/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
          ...authHeaders(),
        },
        body: JSON.stringify({
          conversation_id: conversationId.value,
          message: content,
          // 助手要知道用户正在读什么，「这条」才有明确所指
          context: context.value ?? undefined
        }),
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
          // 「它决定查什么」—— 参数是推理的一环
          if (evt.name && !steps.value.some((s) => s.name === evt.name)) {
            steps.value.push({
              name: evt.name,
              summary: '',
              args_text: evt.args_text || formatArgs(evt.args)
            })
          }
        } else if (evt?.type === 'tool_result') {
          // 「查到了什么」—— 只有工具名的话用户看不到推理的依据
          const hit = steps.value.find((s) => s.name === evt.name)
          const toolCards: AssistantToolCard[] | undefined =
            Array.isArray(evt.tools) && evt.tools.length ? evt.tools : undefined
          if (hit) {
            hit.summary = evt.summary ?? ''
            if (!hit.args_text && evt.args_text) hit.args_text = evt.args_text
            if (toolCards) hit.tools = toolCards
          } else if (evt.name) {
            steps.value.push({
              name: evt.name,
              summary: evt.summary ?? '',
              args_text: evt.args_text || formatArgs(evt.args),
              ...(toolCards ? { tools: toolCards } : {})
            })
          }
        } else if (evt?.type === 'done') {
          if (evt.conversation_id) conversationId.value = evt.conversation_id
          const content = evt.content || streamingText.value
          if (content) {
            messages.value.push({
              role: 'assistant',
              content,
              steps: Array.isArray(evt.steps) ? evt.steps : steps.value.slice()
            })
          }
          streamingText.value = ''
          // 07A：这一轮可能触发了压缩（水位线变了）→ 刷新前情摘要
          loadSummary(conversationId.value)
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

  /** 删掉一个会话（后端 + 本地追踪 + 当前状态）。 */
  async function deleteConversation(id: string) {
    if (!id) return
    try {
      await $fetch(`${apiBase()}/conversations/${id}`, {
        method: 'DELETE',
        headers: authHeaders()
      })
    } catch (e) {
      // 删不掉也继续 —— 本地先清干净，别让用户卡在这
    }
    untrackConversation(id)
    if (id === conversationId.value) {
      messages.value = []
      conversationId.value = ''
      steps.value = []
      activeTool.value = ''
    }
    await loadConversations()
  }

  /**
   * 清空聊天数据 —— 把这个浏览器/账号下的会话全删了，再开一个新的。
   *
   * 删的范围 = 后端用户列表里的会话 + 本地追踪到的会话
   * （匿名会话不在用户列表里，只有本地追踪知道）。
   */
  async function clearConversation() {
    const ids = Array.from(
      new Set([...trackedConversations(), ...conversations.value.map((c) => c.id)])
    )
    for (const id of ids) {
      try {
        await $fetch(`${apiBase()}/conversations/${id}`, {
          method: 'DELETE',
          headers: authHeaders()
        })
      } catch (e) {
        // 删不掉的跳过，继续清其他的
      }
      untrackConversation(id)
    }
    try {
      localStorage.removeItem(TRACKED_KEY)
    } catch (e) {
      // 忽略
    }
    messages.value = []
    conversationId.value = ''
    steps.value = []
    activeTool.value = ''
    await newConversation()
    await loadConversations()
  }

  /** 设置/清除页面上下文（文章页调用）。 */
  function setContext(ctx: AssistantContext | null) {
    context.value = ctx
  }

  function toggle() {
    open.value = !open.value
    if (!open.value) return
    loadHealth()
    if (!conversationId.value) newConversation()
    else loadConversations()
  }

  return {
    open,
    conversationId,
    conversations,
    visibleConversations,
    context,
    messages,
    streaming,
    streamingText,
    activeTool,
    steps,
    error,
    degraded,
    summary,
    summaryUpto,
    loadConversations,
    openConversation,
    newConversation,
    clearConversation,
    deleteConversation,
    setContext,
    trackedConversations,
    send,
    toggle,
  }
}

/**
 * 全站共用同一个助手实例。
 *
 * 为什么必须是单例：布局里挂着抽屉，文章页要把「用户正在读的这篇」
 * 塞进上下文 —— 如果 useAssistant() 每次调用都新建 ref，
 * 两边拿到的是两份独立状态，上下文永远传不过去。
 * 跟 Pinia 的做法一样：状态放模块级，用一个函数包起来。
 */
let shared: ReturnType<typeof createAssistant> | null = null

export const useAssistant = () => {
  if (!shared) {
    shared = createAssistant()
  }
  return shared
}
