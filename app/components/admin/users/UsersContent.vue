<template>
  <div class="users-page">
    <AdminPageHeader
      seal="人"
      kicker="编 辑 台 · USERS"
      title="用 户 管 理"
      subtitle="管理系统用户、角色与操作日志"
    >
      <template #actions>
        <AdminCreateButton label="新 建 用 户" @click="openCreateModal" />
      </template>
    </AdminPageHeader>

    <AdminStatsGrid
      :items="[
        { label: '全部用户',  value: totalCount,     icon: '众', accent: 'ink',         active: !filterRole && !filterStatus },
        { label: '管理员',    value: adminCount,     icon: '管', accent: 'vermillion',  active: filterRole === 'admin' },
        { label: '普通用户',  value: userCount,      icon: '人', accent: 'moss',        active: filterRole === 'user' },
        { label: '已禁用',    value: disabledCount,  icon: '禁', accent: 'ochre',       active: filterStatus === 'disabled' },
      ]"
      @click="onStatClick"
    />

    <AdminFilters
      v-model:searchValue="searchQuery"
      search-placeholder="搜索用户名或邮箱…"
      :has-active-filters="!!(filterRole || filterStatus || searchQuery)"
      @search="handleSearch"
      @clear="clearFilters"
    >
      <template #filters>
        <select v-model="filterRole" @change="handleSearch">
          <option value="">全部角色</option>
          <option value="admin">管理员</option>
          <option value="user">普通用户</option>
        </select>
        <select v-model="filterStatus" @change="handleSearch">
          <option value="">全部状态</option>
          <option value="active">正常</option>
          <option value="disabled">已禁用</option>
        </select>
      </template>
    </AdminFilters>

    <!-- Loading skeleton -->
    <div v-if="loading" class="cards-stack">
      <div v-for="i in 5" :key="i" class="skeleton-row">
        <div class="skel-avatar" />
        <div class="skel-body">
          <div class="skel-line long" />
          <div class="skel-line short" />
        </div>
      </div>
    </div>

    <!-- Empty -->
    <AdminEmptyState
      v-else-if="filteredUsers.length === 0"
      title="暂无用户"
      hint="没有找到匹配的用户"
      :show-action="true"
      action-label="新 建 用 户"
      @action="openCreateModal"
    />

    <!-- User rows -->
    <div v-else class="cards-stack">
      <AdminDataCard
        v-for="(user, index) in filteredUsers"
        :key="user.id"
        :seal="getInitials(user.username)"
        :seal-color="roleColor(user.role)"
        :title="user.username"
        :description="user.email || '未设置邮箱'"
        :badges="[
          { text: user.role === 'admin' ? '管理员' : '普通用户', tone: roleTone(user.role) },
          { text: user.status === 'active' ? '正常' : '已禁用', tone: statusTone(user.status) },
        ]"
        :meta="[
          { icon: '◷', text: '注册：' + formatDate(user.created_at) },
        ]"
        :footer="user.last_login ? '最近登录 ' + formatDate(user.last_login) : '尚无登录记录'"
        :style="{ animationDelay: `${index * 40}ms` }"
      >
        <template #actions>
          <button class="action-btn" title="修改角色" @click="openRoleModal(user)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0112 0v1"/><path d="M19 4l1 1-3 3 1 1-3 3-2-2 3-3-1-1 4-2z"/></svg>
          </button>
          <button
            v-if="user.status === 'active'"
            class="action-btn action-btn--warn"
            title="禁用用户"
            @click="handleDisable(user.id)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M4.93 4.93l14.14 14.14"/></svg>
          </button>
          <button
            v-else
            class="action-btn action-btn--approve"
            title="启用用户"
            @click="handleEnable(user.id)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="10"/></svg>
          </button>
          <button class="action-btn" title="修改密码" @click="openPasswordModal(user)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
          </button>
          <button class="action-btn" title="操作日志" @click="openLogsModal(user)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/></svg>
          </button>
        </template>
      </AdminDataCard>
    </div>

    <AdminPagination
      :current="currentPage"
      :total="totalPages"
      :pages="visiblePages"
      @prev="prevPage"
      @next="nextPage"
      @goto="goToPage"
    />

    <!-- Role Management Modal -->
    <UiAdminModal v-model="showRoleModal" title="修改用户角色" size="md" theme="paper">
      <div v-if="currentUser" class="role-form">
        <div class="user-info-header">
          <div class="user-avatar-lg">
            <span>{{ getInitials(currentUser.username) }}</span>
          </div>
          <div class="user-info-text">
            <span class="user-name">{{ currentUser.username }}</span>
            <span class="user-email">{{ currentUser.email || '—' }}</span>
          </div>
        </div>

        <div class="role-select-section">
          <label class="role-label">选择角色</label>
          <div class="role-options">
            <label class="role-option" :class="{ active: newRole === 'user' }">
              <input v-model="newRole" type="radio" value="user">
              <div class="role-option-content">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/>
                  <circle cx="12" cy="7" r="4"/>
                </svg>
                <span class="role-name">普通用户</span>
                <span class="role-desc">基本功能访问权限</span>
              </div>
            </label>

            <label class="role-option" :class="{ active: newRole === 'admin' }">
              <input v-model="newRole" type="radio" value="admin">
              <div class="role-option-content">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 15a3 3 0 100-6 3 3 0 000 6z"/>
                  <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/>
                </svg>
                <span class="role-name">管理员</span>
                <span class="role-desc">完整管理权限</span>
              </div>
            </label>
          </div>
        </div>
      </div>

      <template #footer>
        <button class="btn-cancel" @click="showRoleModal = false">取消</button>
        <button class="btn-submit" @click="handleUpdateRole">确认修改</button>
      </template>
    </UiAdminModal>

    <!-- Logs Modal -->
    <UiAdminModal v-model="showLogsModal" :title="`操作日志 · ${currentUser?.username || ''}`" size="lg" theme="paper">
      <div v-if="logsLoading" class="modal-loading">
        <div class="spinner" />
        <span>加载中…</span>
      </div>

      <div v-else-if="logs.length === 0" class="logs-empty">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
          <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>
        </svg>
        <span>暂无操作记录</span>
      </div>

      <div v-else class="logs-list">
        <div v-for="log in logs" :key="log.id" class="log-item">
          <div class="log-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <path d="M12 6v6l4 2"/>
            </svg>
          </div>
          <div class="log-content">
            <div class="log-header">
              <span class="log-action">{{ log.action }}</span>
              <span class="log-time">{{ formatDateTime(log.created_at) }}</span>
            </div>
            <p class="log-target">目标：{{ log.target }}</p>
          </div>
        </div>
      </div>

      <template #footer>
        <button class="btn-cancel" @click="showLogsModal = false">关闭</button>
      </template>
    </UiAdminModal>

    <!-- Create User Modal -->
    <UiAdminModal v-model="showCreateModal" title="新建用户" size="md" theme="paper">
      <div class="create-form">
        <div class="form-section">
          <h4 class="form-section-title">基本信息</h4>
          <div class="form-item">
            <label class="form-label">邮箱 *</label>
            <input
              v-model="createForm.email"
              type="text"
              class="form-input"
              :class="{ 'input-error': createEmailError }"
              placeholder="请输入邮箱地址"
              @input="createEmailError = ''"
            >
            <span v-if="createEmailError" class="error-text">{{ createEmailError }}</span>
          </div>
          <div class="form-item">
            <label class="form-label">昵称 *</label>
            <input
              v-model="createForm.nickname"
              type="text"
              class="form-input"
              :class="{ 'input-error': createNicknameError }"
              placeholder="请输入用户昵称"
              @input="createNicknameError = ''"
            >
            <span v-if="createNicknameError" class="error-text">{{ createNicknameError }}</span>
          </div>
        </div>
        <div class="form-section">
          <h4 class="form-section-title">账户设置</h4>
          <div class="form-item">
            <label class="form-label">密码 *</label>
            <input
              v-model="createForm.password"
              type="password"
              class="form-input"
              :class="{ 'input-error': createPasswordError }"
              placeholder="请输入密码（至少 6 位）"
              @input="createPasswordError = ''"
            >
            <span v-if="createPasswordError" class="error-text">{{ createPasswordError }}</span>
          </div>
          <div class="form-item">
            <label class="form-label">角色</label>
            <select v-model="createForm.role" class="form-select">
              <option value="user">普通用户</option>
              <option value="admin">管理员</option>
            </select>
          </div>
        </div>
      </div>

      <template #footer>
        <button type="button" class="btn-cancel" @click="showCreateModal = false">取消</button>
        <button type="button" class="btn-submit" @click="handleCreate">创建用户</button>
      </template>
    </UiAdminModal>

    <!-- Password Modal -->
    <UiAdminModal v-model="showPasswordModal" title="修改密码" size="md" theme="paper">
      <div v-if="currentUser" class="password-form">
        <div class="user-info-header">
          <div class="user-avatar-lg">
            <span>{{ getInitials(currentUser.username) }}</span>
          </div>
          <div class="user-info-text">
            <span class="user-name">{{ currentUser.username }}</span>
            <span class="user-email">{{ currentUser.email || '—' }}</span>
          </div>
        </div>
        <div class="form-item">
          <label class="form-label">新密码 *</label>
          <input
            v-model="newPassword"
            type="password"
            class="form-input"
            placeholder="请输入新密码（至少 6 位）"
          >
        </div>
      </div>

      <template #footer>
        <button class="btn-cancel" @click="showPasswordModal = false">取消</button>
        <button class="btn-submit" @click="handleUpdatePassword">确认修改</button>
      </template>
    </UiAdminModal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { adminApi } from '~/app/lib/api'

const { toastSuccess, toastError } = useToast()

// Types
interface UserListItem {
  id: number | string
  username: string
  email: string
  role: 'admin' | 'user'
  status: 'active' | 'disabled'
  created_at: string
  last_login: string
}

interface OperationLog {
  id: number
  user_id: number | string
  action: string
  target: string
  created_at: string
}

interface BackendUser {
  id: number | string
  username: string
  nickname?: string
  email?: string
  status: string
  role: string
  last_login_at?: string
  created_at?: string
}

interface BackendUserListResponse {
  users: BackendUser[]
  total: number
  page: number
  page_size: number
}

const mapBackendUser = (backendUser: BackendUser): UserListItem => {
  let status: 'active' | 'disabled' = 'active'
  if (backendUser.status === 'inactive' || backendUser.status === 'banned') {
    status = 'disabled'
  }
  return {
    id: backendUser.id,
    username: backendUser.username || backendUser.nickname || '',
    email: backendUser.email || '',
    role: (backendUser.role === 'admin' ? 'admin' : 'user') as 'admin' | 'user',
    status,
    created_at: backendUser.created_at || '',
    last_login: backendUser.last_login_at || ''
  }
}

// Mock data fallback
const mockUsers: UserListItem[] = [
  { id: 1, username: 'admin',     email: 'admin@example.com',    role: 'admin', status: 'active',   created_at: '2026-01-15T10:30:00Z', last_login: '2026-05-25T08:00:00Z' },
  { id: 2, username: 'zhang_san', email: 'zhangsan@example.com', role: 'user',  status: 'active',   created_at: '2026-02-20T14:00:00Z', last_login: '2026-05-24T16:30:00Z' },
  { id: 3, username: 'li_si',     email: 'lisi@example.com',     role: 'user',  status: 'active',   created_at: '2026-03-10T09:00:00Z', last_login: '2026-05-23T11:00:00Z' },
  { id: 4, username: 'wang_wu',   email: 'wangwu@example.com',   role: 'user',  status: 'disabled', created_at: '2026-03-15T11:30:00Z', last_login: '2026-04-10T09:00:00Z' },
  { id: 5, username: 'sun_qi',    email: 'sunqi@example.com',    role: 'admin', status: 'active',   created_at: '2026-01-20T08:00:00Z', last_login: '2026-05-25T07:30:00Z' },
]

const mockLogs: OperationLog[] = [
  { id: 1, user_id: 1, action: '登录系统',     target: '后台管理系统', created_at: '2026-05-25T08:00:00Z' },
  { id: 2, user_id: 1, action: '修改用户角色', target: 'user_id: 3',   created_at: '2026-05-24T15:30:00Z' },
  { id: 3, user_id: 1, action: '禁用用户',     target: 'user_id: 4',   created_at: '2026-05-23T10:00:00Z' },
  { id: 4, user_id: 1, action: '审核文章',     target: 'article_id: 5', created_at: '2026-05-22T14:00:00Z' },
]

// List state
const list = ref<UserListItem[]>([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = 10
const totalCount = ref(0)
const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / pageSize)))

// Stats
const adminCount = computed(() => list.value.filter(u => u.role === 'admin').length)
const userCount = computed(() => list.value.filter(u => u.role === 'user').length)
const disabledCount = computed(() => list.value.filter(u => u.status === 'disabled').length)

// Filters
const searchQuery = ref('')
const filterRole = ref('')
const filterStatus = ref('')

const filteredUsers = computed(() => {
  let result = [...list.value]
  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase()
    result = result.filter(u =>
      u.username.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q)
    )
  }
  if (filterRole.value) result = result.filter(u => u.role === filterRole.value)
  if (filterStatus.value) result = result.filter(u => u.status === filterStatus.value)
  return result
})

// Modals
const showRoleModal = ref(false)
const currentUser = ref<UserListItem | null>(null)
const newRole = ref<'admin' | 'user'>('user')

const showLogsModal = ref(false)
const logs = ref<OperationLog[]>([])
const logsLoading = ref(false)

const showCreateModal = ref(false)
const createForm = ref({ email: '', nickname: '', password: '', role: 'user' })
const createEmailError = ref('')
const createNicknameError = ref('')
const createPasswordError = ref('')

const showPasswordModal = ref(false)
const newPassword = ref('')

// Pagination
const visiblePages = computed(() => {
  const pages: (number | string)[] = []
  const total = totalPages.value
  const current = currentPage.value
  if (total <= 7) {
    for (let i = 1; i <= total; i++) pages.push(i)
  } else if (current <= 3) {
    pages.push(1, 2, 3, 4, '...', total)
  } else if (current >= total - 2) {
    pages.push(1, '...', total - 3, total - 2, total - 1, total)
  } else {
    pages.push(1, '...', current - 1, current, current + 1, '...', total)
  }
  return pages
})

// Helpers
const getInitials = (name: string) => (name || '?').slice(0, 2).toUpperCase()

const roleColor = (role: string): 'vermillion' | 'moss' =>
  role === 'admin' ? 'vermillion' : 'moss'
const roleTone = (role: string): 'vermillion' | 'mute' =>
  role === 'admin' ? 'vermillion' : 'mute'
const statusTone = (status: string): 'moss' | 'ochre' =>
  status === 'active' ? 'moss' : 'ochre'

const formatDate = (dateStr: string) => {
  if (!dateStr) return '—'
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
}

const formatDateTime = (dateStr: string) => {
  if (!dateStr) return '—'
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

// Load list
const loadList = async () => {
  loading.value = true
  try {
    const params: any = { page: currentPage.value, page_size: pageSize }
    if (searchQuery.value) params.search = searchQuery.value
    if (filterRole.value) params.role = filterRole.value
    if (filterStatus.value) params.status = filterStatus.value

    const response = await adminApi.user.getList(params)
    const result = response as BackendUserListResponse

    if (result?.users && Array.isArray(result.users)) {
      list.value = result.users.map(mapBackendUser)
      totalCount.value = result.total || result.users.length
    } else if (Array.isArray(result)) {
      list.value = (result as BackendUser[]).map(mapBackendUser)
      totalCount.value = list.value.length
    } else {
      list.value = [...mockUsers]
      totalCount.value = mockUsers.length
    }
  } catch (error: any) {
    console.error('[UsersContent] Error loading list:', error)
    toastError('加载用户列表失败')
    list.value = [...mockUsers]
    totalCount.value = mockUsers.length
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  currentPage.value = 1
  loadList()
}

const clearFilters = () => {
  searchQuery.value = ''
  filterRole.value = ''
  filterStatus.value = ''
  handleSearch()
}

const onStatClick = (idx: number) => {
  if (idx === 0) { filterRole.value = ''; filterStatus.value = '' }
  else if (idx === 1) { filterRole.value = filterRole.value === 'admin' ? '' : 'admin'; filterStatus.value = '' }
  else if (idx === 2) { filterRole.value = filterRole.value === 'user' ? '' : 'user'; filterStatus.value = '' }
  else if (idx === 3) { filterStatus.value = filterStatus.value === 'disabled' ? '' : 'disabled'; filterRole.value = '' }
  handleSearch()
}

const goToPage = (page: number | string) => {
  if (typeof page === 'number') {
    currentPage.value = page
    loadList()
  }
}
const prevPage = () => { if (currentPage.value > 1) { currentPage.value--; loadList() } }
const nextPage = () => { if (currentPage.value < totalPages.value) { currentPage.value++; loadList() } }

const openRoleModal = (user: UserListItem) => {
  currentUser.value = user
  newRole.value = user.role
  showRoleModal.value = true
}

const handleUpdateRole = async () => {
  if (!currentUser.value) return
  const userId = currentUser.value.id
  const role = newRole.value
  try {
    await adminApi.user.updateRole(userId, { role })
    toastSuccess(`用户角色已更新为 ${role === 'admin' ? '管理员' : '普通用户'}`)
    const i = list.value.findIndex(u => u.id === userId)
    if (i !== -1) list.value[i].role = role
  } catch (error: any) {
    console.error('[UsersContent] Error updating role:', error)
    toastError('更新角色失败')
  }
  showRoleModal.value = false
}

const handleDisable = async (id: number | string) => {
  try {
    await adminApi.user.disable(id)
    toastSuccess('用户已禁用')
    const i = list.value.findIndex(u => u.id === id)
    if (i !== -1) list.value[i].status = 'disabled'
  } catch (error: any) {
    console.error('[UsersContent] Error disabling user:', error)
    toastError('禁用用户失败')
  }
}

const handleEnable = async (id: number | string) => {
  try {
    await adminApi.user.enable(id)
    toastSuccess('用户已启用')
    const i = list.value.findIndex(u => u.id === id)
    if (i !== -1) list.value[i].status = 'active'
  } catch (error: any) {
    console.error('[UsersContent] Error enabling user:', error)
    toastError('启用用户失败')
  }
}

const openLogsModal = async (user: UserListItem) => {
  currentUser.value = user
  showLogsModal.value = true
  logsLoading.value = true
  logs.value = []
  try {
    const response = await adminApi.user.getLogs(user.id)
    const result = (response as any) || {}
    if (Array.isArray(result)) {
      logs.value = result
    } else {
      logs.value = mockLogs.filter(log => log.user_id === user.id)
    }
  } catch (error: any) {
    console.error('[UsersContent] Error loading logs:', error)
    logs.value = mockLogs.filter(log => log.user_id === user.id)
  } finally {
    logsLoading.value = false
  }
}

const openCreateModal = () => {
  createForm.value = { email: '', nickname: '', password: '', role: 'user' }
  createEmailError.value = ''
  createNicknameError.value = ''
  createPasswordError.value = ''
  showCreateModal.value = true
}

const handleCreate = async () => {
  createEmailError.value = ''
  createNicknameError.value = ''
  createPasswordError.value = ''

  const email = createForm.value.email.trim()
  if (!email) { createEmailError.value = '请输入邮箱'; return }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) { createEmailError.value = '邮箱格式不正确'; return }

  if (!createForm.value.nickname.trim()) { createNicknameError.value = '请输入昵称'; return }
  if (!createForm.value.password || createForm.value.password.length < 6) {
    createPasswordError.value = '密码至少 6 位'
    return
  }

  try {
    await adminApi.user.create(createForm.value)
    toastSuccess('用户创建成功')
    showCreateModal.value = false
    loadList()
  } catch (error: any) {
    console.error('[UsersContent] Error creating user:', error)
    toastError(error?.message || '创建用户失败')
  }
}

const openPasswordModal = (user: UserListItem) => {
  currentUser.value = user
  newPassword.value = ''
  showPasswordModal.value = true
}

const handleUpdatePassword = async () => {
  if (!newPassword.value || newPassword.value.length < 6) {
    toastError('密码至少 6 位')
    return
  }
  if (!currentUser.value) return
  try {
    await adminApi.user.updatePassword(currentUser.value.id, { password: newPassword.value })
    toastSuccess('密码修改成功')
    showPasswordModal.value = false
  } catch (error: any) {
    console.error('[UsersContent] Error updating password:', error)
    toastError(error?.message || '修改密码失败')
  }
}

onMounted(loadList)
</script>

<style scoped>
.users-page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0.5rem 0 2rem;
}

.cards-stack {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
}

/* Loading skeleton */
.skeleton-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1.125rem;
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-top: 2px solid var(--ink);
  border-radius: 4px;
}
.skel-avatar {
  width: 2.75rem;
  height: 2.75rem;
  background: var(--rule-faint);
  border-radius: 2px;
  flex-shrink: 0;
}
.skel-body { flex: 1; display: flex; flex-direction: column; gap: 0.5rem; }
.skel-line {
  height: 0.75rem;
  background: var(--rule-faint);
  border-radius: 2px;
}
.skel-line.long  { width: 60%; }
.skel-line.short { width: 40%; }

/* Modal pieces */
.modal-loading {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 3rem;
  color: var(--ink-mute);
}
.spinner {
  width: 1.25rem;
  height: 1.25rem;
  border: 2px solid var(--rule-soft);
  border-top-color: var(--ink);
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.role-form,
.password-form,
.create-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.form-section { display: flex; flex-direction: column; gap: 1rem; }
.form-section-title {
  margin: 0 0 0.25rem;
  font-family: 'Noto Serif SC', serif;
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--ink);
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--rule-soft);
}
.form-item { display: flex; flex-direction: column; gap: 0.375rem; }
.form-label {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--ink-mute);
}
.form-input,
.form-select {
  padding: 0.5rem 0.75rem;
  font: inherit;
  font-size: 0.875rem;
  color: var(--ink);
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
  transition: all 160ms ease;
}
.form-input:focus,
.form-select:focus {
  outline: none;
  border-color: var(--ink);
  box-shadow: 0 0 0 2px var(--ink-faint);
}
.form-input.input-error { border-color: var(--vermillion); }
.error-text { font-size: 0.75rem; color: var(--vermillion); }

/* User info header (role & password modals) */
.user-info-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem 1rem;
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-left: 2px solid var(--ink);
  border-radius: 3px;
}
.user-avatar-lg {
  width: 2.75rem;
  height: 2.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--ink);
  color: var(--paper);
  font-family: 'Noto Serif SC', serif;
  font-weight: 700;
  border-radius: 2px;
}
.user-avatar-lg span { font-size: 0.9375rem; letter-spacing: 0.04em; }
.user-info-text { display: flex; flex-direction: column; gap: 0.125rem; }
.user-name { font-size: 0.9375rem; font-weight: 600; color: var(--ink); }
.user-email { font-size: 0.75rem; color: var(--ink-mute); }

/* Role select */
.role-select-section { display: flex; flex-direction: column; gap: 0.625rem; }
.role-label {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--ink-mute);
}
.role-options { display: grid; grid-template-columns: 1fr 1fr; gap: 0.625rem; }
.role-option {
  display: block;
  padding: 0.75rem 0.875rem;
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
  cursor: pointer;
  transition: all 160ms ease;
}
.role-option input { display: none; }
.role-option:hover { border-color: var(--ink-mute); }
.role-option.active {
  background: var(--paper);
  border-color: var(--ink);
  box-shadow: 0 0 0 1px var(--ink);
}
.role-option-content {
  display: grid;
  grid-template-columns: 1.5rem 1fr;
  grid-template-rows: auto auto;
  column-gap: 0.625rem;
  align-items: center;
}
.role-option-content svg {
  grid-row: 1 / span 2;
  width: 1.25rem;
  height: 1.25rem;
  color: var(--ink-mute);
}
.role-option.active .role-option-content svg { color: var(--ink); }
.role-name { font-size: 0.875rem; font-weight: 600; color: var(--ink); }
.role-desc { font-size: 0.75rem; color: var(--ink-mute); }

/* Logs */
.logs-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 3rem 1rem;
  color: var(--ink-mute);
}
.logs-empty svg { width: 1.75rem; height: 1.75rem; opacity: 0.5; }
.logs-list { display: flex; flex-direction: column; gap: 0.5rem; }
.log-item {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
}
.log-icon {
  width: 1.75rem;
  height: 1.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--paper);
  border: 1px solid var(--rule-soft);
  border-radius: 50%;
  flex-shrink: 0;
  color: var(--ink-mute);
}
.log-icon svg { width: 0.875rem; height: 0.875rem; }
.log-content { flex: 1; display: flex; flex-direction: column; gap: 0.25rem; }
.log-header { display: flex; align-items: baseline; justify-content: space-between; gap: 0.5rem; }
.log-action { font-size: 0.875rem; font-weight: 600; color: var(--ink); }
.log-time { font-size: 0.75rem; color: var(--ink-mute); }
.log-target { margin: 0; font-size: 0.75rem; color: var(--ink-mute); }

/* Buttons */
.btn-cancel {
  padding: 0.5rem 1rem;
  font: inherit;
  font-size: 0.8125rem;
  color: var(--ink-mute);
  background: transparent;
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
  cursor: pointer;
  margin-right: 0.5rem;
}
.btn-cancel:hover { color: var(--ink); border-color: var(--ink); }
.btn-submit {
  padding: 0.5rem 1.25rem;
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--paper);
  background: var(--ink);
  border: 1px solid var(--ink);
  border-radius: 3px;
  cursor: pointer;
}
.btn-submit:hover { background: var(--vermillion); border-color: var(--vermillion); }

/* Action buttons (inside AdminDataCard footer slot) */
.action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 3px;
  color: var(--ink-mute);
  cursor: pointer;
  transition: all 160ms ease;
}
.action-btn svg { width: 15px; height: 15px; }
.action-btn:hover { background: var(--paper-soft); border-color: var(--rule-soft); color: var(--ink); }
.action-btn--approve:hover { background: rgba(74, 124, 89, 0.1); border-color: var(--moss); color: var(--moss); }
.action-btn--warn:hover    { background: rgba(184, 134, 56, 0.1); border-color: var(--ochre); color: var(--ochre); }
</style>
