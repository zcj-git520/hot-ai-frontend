<template>
  <div class="tools-page">
    <AdminPageHeader
      seal="具"
      kicker="编 辑 台 · TOOLS"
      title="工 具 管 理"
      subtitle="审核、编辑和管理 AI 工具库"
    />

    <AdminStatsGrid
      :items="[
        { label: '全部工具', value: totalCount,    icon: '全', accent: 'ink',        active: !filterStatus },
        { label: '待审核',   value: pendingCount,  icon: '审', accent: 'ochre',      active: filterStatus === 'pending' },
        { label: '已通过',   value: approvedCount, icon: '通', accent: 'moss',       active: filterStatus === 'approved' },
        { label: '已拒绝',   value: rejectedCount, icon: '拒', accent: 'vermillion', active: filterStatus === 'rejected' },
      ]"
      @click="onStatClick"
    />

    <AdminFilters
      v-model:searchValue="searchQuery"
      search-placeholder="搜索工具名称…"
      :has-active-filters="!!(filterStatus || searchQuery)"
      @search="handleSearch"
      @clear="clearFilters"
    >
      <template #filters>
        <select v-model="filterStatus" @change="handleSearch">
          <option value="">全部状态</option>
          <option value="pending">待审核</option>
          <option value="approved">已通过</option>
          <option value="rejected">已拒绝</option>
        </select>
      </template>
    </AdminFilters>

    <!-- Loading skeleton -->
    <div v-if="loading" class="cards-grid">
      <div v-for="i in 6" :key="i" class="skeleton-card">
        <div class="skel-seal" />
        <div class="skel-line long" />
        <div class="skel-line short" />
      </div>
    </div>

    <AdminEmptyState
      v-else-if="list.length === 0"
      title="暂无工具"
      hint="没有找到匹配的工具记录"
    />

    <div v-else class="cards-grid">
      <AdminDataCard
        v-for="(tool, index) in list"
        :key="tool.id"
        :seal="getCategoryIcon(tool.category)"
        :seal-color="tool.review_status === 'approved' ? 'moss' : tool.review_status === 'rejected' ? 'vermillion' : 'ochre'"
        :title="tool.name"
        :description="tool.description || '暂无描述'"
        :badges="[
          { text: getStatusText(tool.review_status), tone: tool.review_status === 'approved' ? 'moss' : tool.review_status === 'rejected' ? 'vermillion' : 'ochre' },
          { text: tool.category || '未分类', tone: 'mute' },
          tool.is_online === false ? { text: '已 下 线', tone: 'mute' } : null,
        ].filter(Boolean)"
        :meta="[
          { icon: '👤', text: tool.submitted_by || '未知' },
        ]"
        :footer="formatDate(tool.created_at)"
        :style="{ animationDelay: `${index * 40}ms` }"
      >
        <template #actions>
          <button class="action-btn" title="查看" @click="openDetailsModal(tool)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
          <button v-if="tool.review_status === 'pending'" class="action-btn action-btn--approve" title="通过" @click="handleApprove(tool.id)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="10"/></svg>
          </button>
          <button v-if="tool.review_status === 'pending'" class="action-btn action-btn--danger" title="拒绝" @click="openRejectModal(tool)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>
          </button>
          <button v-if="tool.review_status === 'pending'" class="action-btn" title="要求修改" @click="openRevisionModal(tool)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button v-if="tool.review_status === 'approved'" class="action-btn" :title="tool.is_online === false ? '上线' : '下线'" @click="handleToggleOnline(tool)">
            <svg v-if="tool.is_online === false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5m7-7l-7 7 7 7"/></svg>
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

    <!-- Details Modal -->
    <UiAdminModal v-model="showDetailsModal" :title="`工具详情 · ${currentTool?.name || ''}`" size="lg" theme="paper">
      <div v-if="detailsLoading" class="modal-loading">
        <div class="spinner" />
        <span>加载中…</span>
      </div>
      <div v-else-if="currentTool" class="tool-details">
        <div class="detail-section">
          <h4 class="detail-title">基本信息</h4>
          <div class="detail-grid">
            <div class="detail-item"><span class="detail-label">工具名称</span><span class="detail-value">{{ currentTool.name }}</span></div>
            <div class="detail-item"><span class="detail-label">分类</span><span class="detail-value">{{ currentTool.category || '未分类' }}</span></div>
            <div class="detail-item"><span class="detail-label">提交者</span><span class="detail-value">{{ currentTool.submitter || '未知' }}</span></div>
            <div class="detail-item"><span class="detail-label">状态</span><span class="detail-value badge-inline" :class="reviewTone(currentTool.review_status)">{{ getStatusText(currentTool.review_status) }}</span></div>
            <div class="detail-item"><span class="detail-label">提交时间</span><span class="detail-value">{{ formatDate(currentTool.created_at) }}</span></div>
            <div v-if="currentTool.is_online !== undefined" class="detail-item"><span class="detail-label">上线状态</span><span class="detail-value">{{ currentTool.is_online === false ? '已下线' : '已上线' }}</span></div>
          </div>
        </div>
        <div v-if="currentTool.description" class="detail-section">
          <h4 class="detail-title">工具描述</h4>
          <p class="detail-description">{{ currentTool.description }}</p>
        </div>
        <div v-if="currentTool.website_url" class="detail-section">
          <h4 class="detail-title">官方网站</h4>
          <a :href="currentTool.website_url" target="_blank" class="detail-link">{{ currentTool.website_url }}</a>
        </div>
        <div v-if="currentTool.pricing" class="detail-section">
          <h4 class="detail-title">价格信息</h4>
          <p class="detail-description">{{ currentTool.pricing }}</p>
        </div>
        <div v-if="currentTool.rejection_reason" class="detail-section">
          <h4 class="detail-title">拒绝原因</h4>
          <p class="detail-description rejection">{{ currentTool.rejection_reason }}</p>
        </div>
        <div v-if="currentTool.revision_reason" class="detail-section">
          <h4 class="detail-title">修改要求</h4>
          <p class="detail-description revision">{{ currentTool.revision_reason }}</p>
        </div>
        <div v-if="currentTool.review_history && currentTool.review_history.length > 0" class="detail-section">
          <h4 class="detail-title">审核历史</h4>
          <div class="review-history">
            <div v-for="(record, index) in currentTool.review_history" :key="index" class="review-item">
              <span class="review-action">{{ record.action }}</span>
              <span class="review-time">{{ formatDate(record.time) }}</span>
              <span v-if="record.reason" class="review-reason">{{ record.reason }}</span>
            </div>
          </div>
        </div>
      </div>
      <template #footer>
        <button class="btn-cancel" @click="showDetailsModal = false">关闭</button>
        <button v-if="currentTool?.review_status === 'pending'" class="btn-submit btn-approve" @click="handleApprove(currentTool.id); showDetailsModal = false">通过</button>
        <button v-if="currentTool?.review_status === 'pending'" class="btn-submit btn-reject" @click="openRejectModal(currentTool); showDetailsModal = false">拒绝</button>
      </template>
    </UiAdminModal>

    <UiAdminModal v-model="showRejectModal" title="拒绝工具" size="md" theme="paper">
      <div class="reason-form">
        <p class="reason-desc">请输入拒绝原因，以便提交者了解需要修改的内容：</p>
        <textarea v-model="rejectReason" class="form-textarea" placeholder="请输入拒绝原因…" rows="4" />
      </div>
      <template #footer>
        <button class="btn-cancel" @click="showRejectModal = false; rejectReason = ''">取消</button>
        <button class="btn-submit btn-reject" :disabled="!rejectReason.trim()" @click="handleReject">确认拒绝</button>
      </template>
    </UiAdminModal>

    <UiAdminModal v-model="showRevisionModal" title="要求修改" size="md" theme="paper">
      <div class="reason-form">
        <p class="reason-desc">请输入需要修改的内容：</p>
        <textarea v-model="revisionReason" class="form-textarea" placeholder="请输入修改要求…" rows="4" />
      </div>
      <template #footer>
        <button class="btn-cancel" @click="showRevisionModal = false; revisionReason = ''">取消</button>
        <button class="btn-submit btn-revision" :disabled="!revisionReason.trim()" @click="handleRequestRevision">发送修改要求</button>
      </template>
    </UiAdminModal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { adminApi } from '~/app/lib/api'

const { toastSuccess, toastError } = useToast()

interface ToolListItem {
  id: number
  name: string
  description: string
  category: string
  review_status: 'pending' | 'approved' | 'rejected'
  submitted_by: string
  created_at: string
  website_url?: string
  pricing?: string
  is_online?: boolean
  rejection_reason?: string
  revision_reason?: string
  review_history?: Array<{ action: string; time: string; reason?: string }>
}
interface ToolDetail extends ToolListItem {}

const list = ref<ToolListItem[]>([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = 12
const totalCount = ref(0)
const totalPages = computed(() => Math.ceil(totalCount.value / pageSize))

const pendingCount = computed(() => list.value.filter(i => i.review_status === 'pending').length)
const approvedCount = computed(() => list.value.filter(i => i.review_status === 'approved').length)
const rejectedCount = computed(() => list.value.filter(i => i.review_status === 'rejected').length)

const searchQuery = ref('')
const filterStatus = ref('')

const showDetailsModal = ref(false)
const currentTool = ref<ToolDetail | null>(null)
const detailsLoading = ref(false)

const showRejectModal = ref(false)
const rejectReason = ref('')
const rejectingToolId = ref<number | null>(null)

const showRevisionModal = ref(false)
const revisionReason = ref('')
const revisionToolId = ref<number | null>(null)

const visiblePages = computed(() => {
  const pages: (number | string)[] = []
  const total = totalPages.value
  const current = currentPage.value
  if (total <= 7) { for (let i = 1; i <= total; i++) pages.push(i) }
  else if (current <= 3) pages.push(1, 2, 3, 4, '...', total)
  else if (current >= total - 2) pages.push(1, '...', total - 3, total - 2, total - 1, total)
  else pages.push(1, '...', current - 1, current, current + 1, '...', total)
  return pages
})

const getStatusText = (status: string) => ({ pending: '待审核', approved: '已通过', rejected: '已拒绝' } as Record<string, string>)[status] || status
const reviewTone = (status: string): 'moss' | 'ochre' | 'vermillion' => ({ approved: 'moss', pending: 'ochre', rejected: 'vermillion' } as const)[status] || 'ochre'

const getCategoryIcon = (category: string) => {
  const icons: Record<string, string> = {
    'AI聊天': '💬', 'AI图像': '🎨', 'AI音频': '🎵', 'AI视频': '🎬',
    'AI写作': '✍️', 'AI编程': '💻', 'AI搜索': '🔍', 'AI设计': '🎯',
    'AI营销': '📢', 'AI效率': '⚡',
  }
  return icons[category] || '🤖'
}

const formatDate = (dateStr: string) => {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
}

const loadList = async () => {
  loading.value = true
  try {
    const params: any = { page: currentPage.value, pageSize }
    if (searchQuery.value) params.search = searchQuery.value
    const response = await adminApi.tool.getPendingTools(params)
    const result = response.data || response

    let tools: any[] = []
    if (result?.list) tools = result.list
    else if (Array.isArray(result)) tools = result

    if (filterStatus.value) tools = tools.filter((t: any) => t.review_status === filterStatus.value)
    list.value = tools
    totalCount.value = result?.total || tools.length
  } catch (error: any) {
    console.error('[ToolsContent] Error loading list:', error)
    toastError(error.message || '加载失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => { currentPage.value = 1; loadList() }
const clearFilters = () => { searchQuery.value = ''; filterStatus.value = ''; handleSearch() }
const onStatClick = (idx: number) => {
  const map = ['', 'pending', 'approved', 'rejected']
  filterStatus.value = filterStatus.value === map[idx] ? '' : map[idx]
  handleSearch()
}

const goToPage = (page: number | string) => { if (typeof page === 'number') { currentPage.value = page; loadList() } }
const prevPage = () => { if (currentPage.value > 1) { currentPage.value--; loadList() } }
const nextPage = () => { if (currentPage.value < totalPages.value) { currentPage.value++; loadList() } }

const openDetailsModal = async (tool: ToolListItem) => {
  currentTool.value = tool as ToolDetail
  showDetailsModal.value = true
  detailsLoading.value = true
  try {
    const response = await adminApi.tool.getToolDetail(tool.id)
    const result = response.data || response
    if (result) currentTool.value = { ...tool, ...result }
  } catch (error: any) {
    console.error('[ToolsContent] Error loading details:', error)
  } finally { detailsLoading.value = false }
}

const handleApprove = async (id: number) => {
  try { await adminApi.tool.approveTool(id); toastSuccess('工具已通过审核'); loadList() }
  catch (error: any) { toastError(error.message || '操作失败') }
}

const openRejectModal = (tool: ToolListItem) => { rejectingToolId.value = tool.id; rejectReason.value = ''; showRejectModal.value = true }
const handleReject = async () => {
  if (!rejectingToolId.value || !rejectReason.value.trim()) return
  try {
    await adminApi.tool.rejectTool(rejectingToolId.value, rejectReason.value)
    toastSuccess('已拒绝该工具'); showRejectModal.value = false; rejectReason.value = ''; loadList()
  } catch (error: any) { toastError(error.message || '操作失败') }
}

const openRevisionModal = (tool: ToolListItem) => { revisionToolId.value = tool.id; revisionReason.value = ''; showRevisionModal.value = true }
const handleRequestRevision = async () => {
  if (!revisionToolId.value || !revisionReason.value.trim()) return
  try {
    await adminApi.tool.requestRevision(revisionToolId.value, revisionReason.value)
    toastSuccess('已发送修改要求'); showRevisionModal.value = false; revisionReason.value = ''; loadList()
  } catch (error: any) { toastError(error.message || '操作失败') }
}

const handleToggleOnline = async (tool: ToolListItem) => {
  try {
    if (tool.is_online === false) { await adminApi.tool.setOnline(tool.id); toastSuccess('工具已上线') }
    else { await adminApi.tool.setOffline(tool.id); toastSuccess('工具已下线') }
    loadList()
  } catch (error: any) { toastError(error.message || '操作失败') }
}

onMounted(loadList)
</script>

<style scoped>
.tools-page { max-width: 1200px; margin: 0 auto; padding: 0.5rem 0 2rem; }
.cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1rem; }

.skeleton-card {
  background: var(--paper-soft); border: 1px solid var(--rule-soft);
  border-top: 2px solid var(--ink); border-radius: 4px; padding: 1.125rem;
  display: flex; flex-direction: column; gap: 0.625rem;
}
.skel-seal { width: 2.75rem; height: 2.75rem; background: var(--rule-faint); border-radius: 2px; }
.skel-line { height: 0.75rem; background: var(--rule-faint); border-radius: 2px; }
.skel-line.long { width: 80%; } .skel-line.short { width: 50%; }

.action-btn {
  display: inline-flex; align-items: center; justify-content: center;
  width: 2rem; height: 2rem; background: transparent; border: 1px solid transparent;
  border-radius: 3px; color: var(--ink-mute); cursor: pointer; transition: all 160ms ease;
}
.action-btn svg { width: 15px; height: 15px; }
.action-btn:hover { background: var(--paper-soft); border-color: var(--rule-soft); color: var(--ink); }
.action-btn--approve:hover { background: rgba(63, 93, 58, 0.1); border-color: var(--moss); color: var(--moss); }
.action-btn--danger:hover { background: rgba(181, 32, 42, 0.08); border-color: var(--vermillion); color: var(--vermillion); }

.modal-loading { display: flex; align-items: center; gap: 0.75rem; padding: 3rem; color: var(--ink-mute); }
.spinner {
  width: 1.25rem; height: 1.25rem;
  border: 2px solid var(--rule-soft); border-top-color: var(--ink);
  border-radius: 50%; animation: spin 0.7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.tool-details { display: flex; flex-direction: column; gap: 1.5rem; }
.detail-section { display: flex; flex-direction: column; gap: 0.75rem; }
.detail-title {
  margin: 0 0 0.25rem; font-family: 'Noto Serif SC', serif;
  font-size: 0.9375rem; font-weight: 700; color: var(--ink);
  padding-bottom: 0.5rem; border-bottom: 1px solid var(--rule-soft);
}
.detail-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.75rem 1.25rem; }
.detail-item { display: flex; flex-direction: column; gap: 0.25rem; }
.detail-label { font-size: 0.6875rem; letter-spacing: 0.06em; text-transform: uppercase; color: var(--ink-faint); }
.detail-value { font-size: 0.875rem; color: var(--ink); }
.badge-inline { display: inline-block; padding: 0.125rem 0.5rem; font-size: 0.75rem; font-weight: 600; border: 1px solid currentColor; border-radius: 2px; }
.badge-inline.moss       { color: var(--moss); }
.badge-inline.ochre      { color: var(--ochre); }
.badge-inline.vermillion { color: var(--vermillion); }
.detail-description { margin: 0; font-size: 0.875rem; line-height: 1.6; color: var(--ink-soft); }
.detail-description.rejection { color: var(--vermillion); }
.detail-description.revision  { color: var(--ochre); }
.detail-link { color: var(--indigo); text-decoration: underline; font-size: 0.875rem; word-break: break-all; }
.review-history { display: flex; flex-direction: column; gap: 0.5rem; }
.review-item { display: flex; flex-wrap: wrap; gap: 0.625rem; padding: 0.625rem 0.75rem; background: var(--paper-soft); border: 1px solid var(--rule-faint); border-radius: 3px; font-size: 0.8125rem; }
.review-action { font-weight: 600; color: var(--ink); }
.review-time   { color: var(--ink-faint); }
.review-reason { color: var(--ink-mute); flex: 1 1 100%; }

.reason-form { display: flex; flex-direction: column; gap: 0.75rem; }
.reason-desc { margin: 0; font-size: 0.8125rem; color: var(--ink-mute); }
.form-textarea {
  width: 100%; padding: 0.625rem 0.75rem; font: inherit; font-size: 0.875rem;
  color: var(--ink); background: var(--paper-soft);
  border: 1px solid var(--rule-soft); border-radius: 3px; resize: vertical;
  min-height: 5rem; line-height: 1.5;
}
.form-textarea:focus { outline: none; border-color: var(--ink); box-shadow: 0 0 0 2px var(--ink-faint); }

.btn-cancel {
  padding: 0.5rem 1rem; font: inherit; font-size: 0.8125rem;
  color: var(--ink-mute); background: transparent;
  border: 1px solid var(--rule-soft); border-radius: 3px;
  cursor: pointer; margin-right: 0.5rem;
}
.btn-cancel:hover { color: var(--ink); border-color: var(--ink); }
.btn-submit {
  padding: 0.5rem 1.25rem; font: inherit; font-size: 0.8125rem;
  font-weight: 600; color: var(--paper); background: var(--ink);
  border: 1px solid var(--ink); border-radius: 3px; cursor: pointer;
}
.btn-submit:hover:not(:disabled) { background: var(--vermillion); border-color: var(--vermillion); }
.btn-submit:disabled { opacity: 0.4; cursor: not-allowed; }
.btn-submit.btn-approve { background: var(--moss); border-color: var(--moss); }
.btn-submit.btn-approve:hover { background: var(--moss); filter: brightness(0.92); border-color: var(--moss); }
.btn-submit.btn-reject { background: var(--vermillion); border-color: var(--vermillion); }
.btn-submit.btn-reject:hover { background: var(--vermillion-deep); border-color: var(--vermillion-deep); }
.btn-submit.btn-revision { background: var(--ochre); border-color: var(--ochre); }
.btn-submit.btn-revision:hover { background: var(--ochre); filter: brightness(0.92); border-color: var(--ochre); }
</style>