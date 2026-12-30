import axios from 'axios'

// 客户端: 浏览器访问 http://127.0.0.1:3000 (Nuxt dev) 时,相对路径 /api/... 会打到 :3000
// 但 :3000 没有 API 路由,只能通过 nginx(:80) 转发到后端。
// ⇒ 客户端强制使用绝对 URL: 当前 hostname 的 80 端口,即 nginx 入口
// 注意: baseURL 不含 /api,因为下方调用路径已经以 /api 开头
// SSR: 同理,服务端也走 nginx(SSR 当前未启用,这里是兜底)
export const API_BASE_URL =
  (typeof window !== 'undefined')
    ? `${window.location.protocol}//${window.location.hostname}`
    : (process.env.NUXT_PUBLIC_API_URL || 'http://localhost')

// eslint-disable-next-line no-console
console.log('[API] Using baseURL:', JSON.stringify(API_BASE_URL) || '(relative)', 'DEV:', process.dev)

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// 设置拦截器
const setupInterceptors = (client: typeof apiClient) => {
  client.interceptors.request.use(
    (config) => {
      // 从 localStorage 获取 token
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
        console.log('[API Request]', config.method?.toUpperCase(), config.url, 'Token:', token.substring(0, 20) + '...')
      } else {
        console.log('[API Request]', config.method?.toUpperCase(), config.url)
      }
      return config
    },
    (error) => {
      return Promise.reject(error)
    }
  )

  // 响应拦截器 - 处理后端返回的 {code, data, message} 格式
  client.interceptors.response.use(
    (response) => {
      console.log('[API Response]', response.config.url, 'Success')
      const responseData = response.data

      // 如果响应包含 code、data、message 字段，说明是标准格式
      if (responseData && typeof responseData === 'object' && 'code' in responseData) {
        // 成功响应 (code === 200 或 0)
        if (responseData.code === 200 || responseData.code === 0) {
          return responseData.data
        } else {
          // 业务错误
          const error: any = new Error(responseData.message || '请求失败')
          error.code = responseData.code
          error.data = responseData.data
          return Promise.reject(error)
        }
      }

      // 兼容旧格式或非标准格式，直接返回数据
      return responseData
    },
    (error) => {
      console.error('[API Error]', error.config?.url, error.response?.status, error.response?.data)

      // 处理 HTTP 错误
      if (error.response) {
        const responseData = error.response.data

        // 如果错误响应也包含标准格式
        if (responseData && typeof responseData === 'object' && 'code' in responseData) {
          error.code = responseData.code
          error.message = responseData.message || error.message
        }

        switch (error.response.status) {
          case 401: {
            // 只在「本来带着 token 但已失效」时才清登录态并跳登录页。
            // 未登录浏览公开页面（文章/学习路径等）时，可选接口（如 user/profile）返回 401
            // 不能把访客踢去登录；带 skipAuthRedirect 的请求同样只静默失败。
            const cfg = error.config as any
            const hadToken = typeof window !== 'undefined' && !!localStorage.getItem('token')
            if (hadToken && !cfg?.skipAuthRedirect) {
              localStorage.removeItem('token')
              localStorage.removeItem('refreshToken')
              localStorage.removeItem('user')
              if (process.client && window.location.pathname !== '/login') {
                window.location.href = '/login'
              }
            }
            break
          }
          case 403:
            console.error('无权限访问')
            break
          case 404:
            console.error('资源不存在')
            break
          case 500:
            console.error('服务器错误')
            break
          default:
            console.error('请求失败')
        }
      }
      return Promise.reject(error)
    }
  )
}

setupInterceptors(apiClient)

// 导出 API 方法
export const articleApi = {
  getCategories() {
    return apiClient.get('/api/articles/categories')
  },
  getList(params?: { page?: number; pageSize?: number; category?: string; keyword?: string }) {
    // Convert camelCase to snake_case for backend compatibility
    const backendParams: any = {
      page: params?.page || 1,
      page_size: params?.pageSize || 10,
    }
    if (params?.category) {
      backendParams.category = params.category
    }
    // 关键词：后端按标题/摘要模糊匹配 —— 不传的话搜索框等于摆设
    if (params?.keyword) {
      backendParams.keyword = params.keyword
    }
    return apiClient.get('/api/articles', { params: backendParams })
  },
  getById(id: string) {
    return apiClient.get(`/api/articles/${id}`)
  },
  create(data: any) {
    return apiClient.post('/api/articles', data)
  },
  update(id: string, data: any) {
    return apiClient.put(`/api/articles/${id}`, data)
  },
  delete(id: string) {
    return apiClient.delete(`/api/articles/${id}`)
  },
}

export const professionApi = {
  getList(params?: { page?: number; pageSize?: number; riskLevel?: string }) {
    // Convert camelCase to snake_case for backend compatibility
    const backendParams: any = {
      page: params?.page || 1,
      page_size: params?.pageSize || 10,
    }
    if (params?.riskLevel) {
      backendParams.risk_level = params.riskLevel
    }
    return apiClient.get('/api/professions', { params: backendParams })
  },
  getById(id: string) {
    return apiClient.get(`/api/professions/${id}`)
  },
  getFeatured() {
    return apiClient.get('/api/professions/featured')
  },
  search(query: string) {
    return apiClient.get('/api/professions/search', { params: { q: query } })
  },
}

// Admin Profession API - 管理后台职业接口
export const adminProfessionApi = {
  getList(params?: { page?: number; pageSize?: number; risk_level?: string; search?: string; keyword?: string }) {
    const backendParams: any = {
      page: params?.page || 1,
      page_size: params?.pageSize || 12,
    }
    if (params?.risk_level) backendParams.risk_level = params.risk_level
    if (params?.search) backendParams.search = params.search
    // 后端 admin /professions 列表的模糊搜索参数名是 keyword（不是 search）
    if (params?.keyword) backendParams.keyword = params.keyword
    return adminApiClient.get('/professions', { params: backendParams })
  },
  getById(id: string | number) {
    return adminApiClient.get(`/professions/${id}`)
  },
  create(data: {
    name: string
    slug?: string
    icon?: string
    description?: string
    category_id?: number
    risk_level: string
    risk_score: number
    sort_order?: number
    status?: number
  }) {
    return adminApiClient.post('/professions', data)
  },
  update(id: string | number, data: {
    name?: string
    slug?: string
    icon?: string
    description?: string
    category_id?: number
    risk_level?: string
    risk_score?: number
    sort_order?: number
    status?: number
  }) {
    return adminApiClient.put(`/professions/${id}`, data)
  },
  delete(id: string | number) {
    return adminApiClient.delete(`/professions/${id}`)
  },
  getCategories() {
    return adminApiClient.get('/professions/categories')
  },
  getRiskLevels() {
    return adminApiClient.get('/professions/risk-levels')
  },
}

export const learningPathApi = {
  // 获取学习路径列表
  getList(params?: { page?: number; pageSize?: number; difficulty?: string }) {
    return apiClient.get('/api/learning-paths', { params })
  },
  // 获取推荐路径
  getFeatured(limit?: number) {
    return apiClient.get('/api/learning-paths/featured', { params: { limit } })
  },
  // 获取难度等级信息
  getLevels() {
    return apiClient.get('/api/learning-paths/levels')
  },
  // 根据 ID 获取学习路径详情
  getById(id: string | number) {
    return apiClient.get(`/api/learning-paths/${id}`)
  },
  // 根据 slug 获取学习路径详情
  getBySlug(slug: string) {
    return apiClient.get(`/api/learning-paths/slug/${slug}`)
  },
  // 获取路径的所有章节
  getChapters(pathId: string | number) {
    return apiClient.get(`/api/learning-paths/${pathId}/chapters`)
  },
  // 根据章节 ID 获取详情
  getChapterById(chapterId: string | number) {
    return apiClient.get(`/api/chapters/${chapterId}`)
  },
  // 根据 slug 获取章节详情
  getChapterBySlug(pathSlug: string, chapterSlug: string) {
    return apiClient.get(`/api/learning-paths/${pathSlug}/chapters/${chapterSlug}`)
  },
  // 获取路径学习仪表盘
  getDashboard(pathId: string | number, userId?: string) {
    return apiClient.get('/api/learning-paths/dashboard', {
      params: { path_id: pathId, user_id: userId }
    })
  },
  // 获取用户的学习进度
  getProgress(pathId: string | number, userId?: string) {
    return apiClient.get('/api/learning-paths/progress', {
      params: { path_id: pathId, user_id: userId }
    })
  },
  // 获取用户已完成的章节列表
  getCompletedChapters(pathId: string | number, userId?: string) {
    return apiClient.get('/api/learning-paths/completed-chapters', {
      params: { path_id: pathId, user_id: userId }
    })
  },
  // 保存学习进度
  saveProgress(data: {
    user_id: string
    session_id?: string
    path_id: number
    chapter_id: number
    status: 'in_progress' | 'completed'
    time_spent?: number
    notes?: string
  }) {
    return apiClient.post('/api/learning-paths/save-progress', data)
  },
}

export const toolApi = {
  getCategories() {
    return apiClient.get('/api/tools/categories')
  },
  getList(params?: {
    page?: number
    pageSize?: number
    categoryId?: number
    /** 旧名兼容 = categoryId */
    category?: number
    /** free | freemium | paid | opensource */
    pricingModel?: string
    /** beginner | intermediate | advanced */
    difficulty?: string
    /** tool_tags.slug */
    tag?: string
    search?: string
    /** hot | popularity | rating | created_at | name */
    sortBy?: string
    order?: 'asc' | 'desc'
  }) {
    // 将 camelCase 转换为 snake_case 以匹配后端参数
    const backendParams: any = {}
    if (params) {
      if (params.page !== undefined) backendParams.page = params.page
      if (params.pageSize !== undefined) backendParams.page_size = params.pageSize
      const categoryId = params.categoryId ?? params.category
      if (categoryId !== undefined) backendParams.category_id = categoryId
      if (params.pricingModel) backendParams.pricing_model = params.pricingModel
      if (params.difficulty) backendParams.difficulty = params.difficulty
      if (params.tag) backendParams.tag = params.tag
      if (params.search !== undefined && params.search !== '') backendParams.search = params.search
      if (params.sortBy) backendParams.sort_by = params.sortBy
      if (params.order) backendParams.order = params.order
    }
    return apiClient.get('/api/tools', { params: backendParams })
  },
  getRecommend(profession?: string | number) {
    if (profession === undefined || profession === '') {
      return apiClient.get('/api/tools/recommend')
    }
    return apiClient.get('/api/tools/recommend', { params: { profession } })
  },
  getById(slug: string) {
    return apiClient.get(`/api/tools/${slug}`)
  },
}

export const authApi = {
  sendRegistrationCode(email: string) {
    return apiClient.post('/api/auth/send-registration-code', { email })
  },
  register(data: { email: string; password: string; nickname: string; verification_code: string }) {
    return apiClient.post('/api/auth/register', data)
  },
  login(email: string, password: string) {
    return apiClient.post('/api/auth/login', { email, password })
  },
  refreshToken(refreshToken: string) {
    return apiClient.post('/api/auth/refresh', { refresh_token: refreshToken })
  },
  logout() {
    return apiClient.post('/api/auth/logout')
  },
  sendVerificationEmail(email: string) {
    return apiClient.post('/api/auth/send-verification-email', { email })
  },
}

export const userApi = {
  getProfile(config?: Record<string, any>) {
    return apiClient.get('/api/user/profile', config)
  },
  updateProfile(data: any) {
    return apiClient.put('/api/user/profile', data)
  },
  updatePreferences(data: any) {
    return apiClient.put('/api/user/preferences', data)
  },
  changePassword(data: { old_password: string; new_password: string }) {
    return apiClient.post('/api/user/change-password', data)
  },
  /** 收藏列表 —— GET /api/user/favorites（data: FavoriteListData） */
  getFavorites(params?: { type?: string; page?: number; pageSize?: number }) {
    const p: any = {}
    if (params?.type) p.type = params.type
    if (params?.page !== undefined) p.page = params.page
    if (params?.pageSize !== undefined) p.page_size = params.pageSize
    return apiClient.get('/api/user/favorites', { params: p })
  },
  /** 收藏（type='tool' 时 target_id = tools.id 的字符串）；重复收藏幂等 200；data.favorite.id 是 favorite 行 id */
  addFavorite(data: { type: string; target_id: string; target_title?: string; target_summary?: string; tags?: string[]; note?: string }) {
    return apiClient.post('/api/user/favorites', data)
  },
  /** 取消收藏 —— :id 必须是 favorite 行 id（data.favorite.id / items[].id），不是 tool id；传 tool id 会 404 */
  removeFavorite(id: string) {
    return apiClient.delete(`/api/user/favorites/${encodeURIComponent(id)}`)
  },
}

// ============================================================
// 站内通知 API —— 文章推送 Phase 3
// 契约见 hotAI/docs/article-push-plan.md §4.4
//   GET  /api/notifications?page=&page_size=&unread_only=  → {total,page,page_size,items[]}
//   GET  /api/notifications/unread-count                  → {count}
//   POST /api/notifications/:id/read                      → {success:true}
//   POST /api/notifications/read-all                      → {updated:N}
// ⚠️ 生产 nginx 需要新增 `/api/notifications/` 的 location（未列出的 /api 前缀会落到前端兜底路由）。
export const notificationApi = {
  /** 通知列表（分页）。unread_only=true 时只返回未读 */
  getList(params?: { page?: number; pageSize?: number; unreadOnly?: boolean }) {
    const p: any = {}
    if (params?.page !== undefined) p.page = params.page
    if (params?.pageSize !== undefined) p.page_size = params.pageSize
    if (params?.unreadOnly !== undefined) p.unread_only = params.unreadOnly
    return apiClient.get('/api/notifications', { params: p })
  },
  /** 未读数（红点角标） */
  getUnreadCount() {
    return apiClient.get('/api/notifications/unread-count')
  },
  /** 标记单条已读 */
  markRead(id: string | number) {
    return apiClient.post(`/api/notifications/${encodeURIComponent(String(id))}/read`)
  },
  /** 全部标记已读 */
  markAllRead() {
    return apiClient.post('/api/notifications/read-all')
  },
}

// Admin API client - 不带 token 认证
const adminApiClient = axios.create({
  baseURL: '/api/admin',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    // 注意：不要设 Accept-Encoding —— 浏览器禁止 XHR 手动设置这个头，
    // Chrome 会抛 "Refused to set unsafe header" 导致 axios 请求初始化失败，
    // 进而让整个页面的 setup 抛错、渲染成空白。压缩由浏览器自己处理。
  },
})

// Admin API client uses same response interceptor
adminApiClient.interceptors.response.use(
  (response) => {
    const responseData = response.data
    if (responseData && typeof responseData === 'object' && 'code' in responseData) {
      if (responseData.code === 200 || responseData.code === 0) {
        return responseData.data
      } else {
        const error: any = new Error(responseData.message || '请求失败')
        error.code = responseData.code
        error.data = responseData.data
        return Promise.reject(error)
      }
    }
    return responseData
  },
  (error) => {
    console.error('[Admin API Error]', error.config?.url, error.response?.status, error.response?.data)
    if (error.response) {
      const responseData = error.response.data
      if (responseData && typeof responseData === 'object' && 'code' in responseData) {
        error.code = responseData.code
        error.message = responseData.message || error.message
      }
    }
    return Promise.reject(error)
  }
)

// Admin API - 管理后台接口 (无需认证)
export const adminApi = {
  user: {
    // 获取用户列表
    getList(params?: {
      page?: number
      pageSize?: number
      search?: string
      role?: string
      status?: string
    }) {
      const backendParams: any = {}
      if (params?.page) backendParams.page = params.page
      if (params?.pageSize) backendParams.page_size = params.pageSize
      if (params?.search) backendParams.search = params.search
      if (params?.role) backendParams.role = params.role
      if (params?.status) backendParams.status = params.status
      return adminApiClient.get('/users', { params: backendParams })
    },

    // 获取用户详情
    getById(id: string | number) {
      return adminApiClient.get(`/users/${id}`)
    },

    // 更新用户角色
    updateRole(id: string | number, data: { role: 'admin' | 'user' }) {
      return adminApiClient.put(`/users/${id}/role`, data)
    },

    // 禁用用户
    disable(id: string | number) {
      return adminApiClient.post(`/users/${id}/disable`)
    },

    // 启用用户
    enable(id: string | number) {
      return adminApiClient.post(`/users/${id}/enable`)
    },

    // 获取用户操作日志
    getLogs(id: string | number) {
      return adminApiClient.get(`/users/${id}/logs`)
    },

    // 创建用户
    create(data: { email: string; nickname: string; password: string; role?: string }) {
      return adminApiClient.post('/users', data)
    },

    // 修改密码
    updatePassword(id: string | number, data: { password: string }) {
      return adminApiClient.put(`/users/${id}/password`, data)
    },
  },

  learningPath: {
    // 获取学习路径列表
    getList(params?: {
      page?: number
      pageSize?: number
      difficulty?: string
      status?: number
      search?: string
    }) {
      const backendParams: any = {}
      if (params?.page) backendParams.page = params.page
      if (params?.pageSize) backendParams.page_size = params.pageSize
      if (params?.difficulty) backendParams.difficulty = params.difficulty
      if (params?.status !== undefined) backendParams.status = params.status
      if (params?.search) backendParams.search = params.search
      return adminApiClient.get('/learning-paths', { params: backendParams })
    },

    // 获取学习路径详情
    getById(id: string | number) {
      return adminApiClient.get(`/learning-paths/${id}`)
    },

    // 创建学习路径
    create(data: any) {
      return adminApiClient.post('/learning-paths', data)
    },

    // 更新学习路径
    update(id: string | number, data: any) {
      return adminApiClient.put(`/learning-paths/${id}`, data)
    },

    // 删除学习路径 (软删除)
    delete(id: string | number) {
      return adminApiClient.delete(`/learning-paths/${id}`)
    },

    // 发布
    publish(id: string | number) {
      return adminApiClient.post(`/learning-paths/${id}/publish`)
    },

    // 下架
    unpublish(id: string | number) {
      return adminApiClient.post(`/learning-paths/${id}/unpublish`)
    },

    // 设置推荐
    setFeatured(id: string | number, featured: boolean) {
      return adminApiClient.post(`/learning-paths/${id}/feature`, { featured })
    },
  },

  tool: {
    // 获取工具列表（T14：统一 GET /tools，/tools/pending 为同 handler 的兼容别名）
    getList(params?: {
      page?: number
      pageSize?: number
      search?: string
      review_status?: string
      category_id?: number
      status?: number
    }) {
      const backendParams: any = {}
      if (params?.page) backendParams.page = params.page
      if (params?.pageSize) backendParams.page_size = params.pageSize
      if (params?.search) backendParams.search = params.search
      if (params?.review_status) backendParams.review_status = params.review_status
      if (params?.category_id !== undefined) backendParams.category_id = params.category_id
      if (params?.status !== undefined) backendParams.status = params.status
      return adminApiClient.get('/tools', { params: backendParams })
    },

    // 旧名兼容：直接走 /tools（等价于 /tools/pending 别名）
    getPendingTools(params?: { page?: number; pageSize?: number; search?: string; review_status?: string }) {
      return adminApi.tool.getList(params)
    },

    // 新建工具 → data:{success:true, id, tool}
    createTool(data: any) {
      return adminApiClient.post('/tools', data)
    },

    // 更新工具（部分更新）→ data:{success:true}
    updateTool(id: string | number, data: any) {
      return adminApiClient.put(`/tools/${id}`, data)
    },

    // 软删除工具 → data:{success:true}
    deleteTool(id: string | number) {
      return adminApiClient.delete(`/tools/${id}`)
    },

    // 获取工具详情（含审核历史 reviews）→ data:{tool, reviews}
    getToolDetail(id: string | number) {
      return adminApiClient.get(`/tools/${id}`)
    },

    // 关联编辑：GET 四类关联（带展示名便利键）
    getRelations(id: string | number) {
      return adminApiClient.get(`/tools/${id}/relations`)
    },

    // 关联编辑：PUT 四键各自整体替换 → data:{success:true}
    updateRelations(id: string | number, data: any) {
      return adminApiClient.put(`/tools/${id}/relations`, data)
    },

    // AI 文章关联确认：source ai → manual（幂等）；无关联行 → 404 relation not found
    confirmArticleRelation(toolId: string | number, articleId: string | number) {
      return adminApiClient.post(`/tools/${toolId}/articles/${articleId}/confirm`)
    },

    // 审核通过
    approveTool(id: string | number) {
      return adminApiClient.post(`/tools/${id}/approve`)
    },

    // 审核拒绝
    rejectTool(id: string | number, reason: string) {
      return adminApiClient.post(`/tools/${id}/reject`, { reason })
    },

    // 退回修改
    requestRevision(id: string | number, reason: string) {
      return adminApiClient.post(`/tools/${id}/request-revision`, { reason })
    },

    // 上线工具
    setOnline(id: string | number) {
      return adminApiClient.post(`/tools/${id}/online`)
    },

    // 下线工具
    setOffline(id: string | number) {
      return adminApiClient.post(`/tools/${id}/offline`)
    },
  },

  article: {
    // 获取文章列表
    getPendingArticles(params?: { page?: number; pageSize?: number; search?: string; review_status?: string }) {
      const backendParams: any = {}
      if (params?.page) backendParams.page = params.page
      if (params?.pageSize) backendParams.page_size = params.pageSize
      if (params?.search) backendParams.search = params.search
      if (params?.review_status) backendParams.review_status = params.review_status
      return adminApiClient.get('/articles/pending', { params: backendParams })
    },

    // 审核通过
    approveArticle(id: string | number) {
      return adminApiClient.post(`/articles/${id}/approve`)
    },

    // 拒绝文章
    rejectArticle(id: string | number, reason: string) {
      return adminApiClient.post(`/articles/${id}/reject`, { reason })
    },

    // 发布文章
    publishArticle(id: string | number) {
      return adminApiClient.post(`/articles/${id}/publish`)
    },

    // 下架文章
    unpublishArticle(id: string | number) {
      return adminApiClient.post(`/articles/${id}/unpublish`)
    },
  },

  chapter: {
    // 获取章节列表
    getListByPath(pathId: string | number) {
      return adminApiClient.get(`/learning-paths/${pathId}/chapters`)
    },

    // 获取章节详情
    getById(id: string | number) {
      return adminApiClient.get(`/chapters/${id}`)
    },

    // 创建章节
    create(pathId: string | number, data: any) {
      return adminApiClient.post(`/learning-paths/${pathId}/chapters`, data)
    },

    // 更新章节
    update(id: string | number, data: any) {
      return adminApiClient.put(`/chapters/${id}`, data)
    },

    // 删除章节 (软删除)
    delete(id: string | number) {
      return adminApiClient.delete(`/chapters/${id}`)
    },
  },
}


// ============================================================
// AI 能力接口 —— 走 /api/ai/ 前缀（nginx → agent 服务）
// ============================================================

// ⚠️ apiClient 默认 timeout 10s；AI 解读 / 学习推荐是**一次模型调用**（可能几十秒）
// → 单独给 120s（agent 侧能力层的 timeout_s 是 120）。
const AI_LONG_TIMEOUT = 120000

export const aiApi = {
  /** 职业 AI 解读（PRD B1）—— POST /api/ai/analysis → 信封 data: {profession, analysis, …} */
  analysis(profession: string, userProfile?: string) {
    return apiClient.post(
      '/api/ai/analysis',
      { profession, ...(userProfile ? { user_profile: userProfile } : {}) },
      { timeout: AI_LONG_TIMEOUT },
    )
  },
  /** 学习路径推荐（PRD C1）—— POST /api/ai/recommend */
  recommend(payload: {
    user_profession: string
    learning_goals?: string[]
    target_days?: number
  }) {
    return apiClient.post('/api/ai/recommend', payload, { timeout: AI_LONG_TIMEOUT })
  },
  /** 按天 AI 成本 —— 必须带 X-Costs-Token 头（没配 / 不对 → 403） */
  costs(date: string, token: string) {
    return apiClient.get('/api/ai/costs', {
      params: { date },
      headers: { 'X-Costs-Token': token },
    })
  },
  /** 健康态 —— 含 harness_degraded（降级时助手在用旧内核） */
  health() {
    return apiClient.get('/api/ai/health')
  },
  /** D1 工具用法 —— POST /api/ai/tool-usage，body 只传 { tool_slug }。
   *  agent 硬截止 20s（超时返回 source='fallback'），前端 30s 兜底（apiClient 默认 10s，必须单独传 timeout）。
   *  缺 slug / 未知 slug 是 HTTP 200 + code 400/404 → 拦截器会 reject（error.code=400/404），调用方按静态降级处理。 */
  toolUsage(toolSlug: string) {
    return apiClient.post('/api/ai/tool-usage', { tool_slug: toolSlug }, { timeout: 30000 })
  },
}

export default apiClient
