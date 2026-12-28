<template>
  <div class="tools-page">
    <AdminPageHeader
      seal="具"
      kicker="编 辑 台 · TOOLS"
      title="工 具 管 理"
      subtitle="审核、编辑和管理 AI 工具库"
    >
      <template #actions>
        <AdminCreateButton label="新建工具" @click="goCreate" />
      </template>
    </AdminPageHeader>

    <AdminStatsGrid :items="statItems" @click="onStatClick" />

    <AdminFilters
      v-model:searchValue="searchQuery"
      search-placeholder="搜索工具名称 / 描述 / slug…"
      :has-active-filters="!!(filterStatus || searchQuery)"
      @search="handleSearch"
      @clear="clearFilters"
    >
      <template #filters>
        <select v-model="filterStatus" aria-label="审核状态筛选" @change="handleSearch">
          <option value="">全部状态</option>
          <option value="pending">待审核</option>
          <option value="approved">已通过</option>
          <option value="rejected">已拒绝</option>
          <option value="revision_requested">退回修改</option>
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
      :show-action="true"
      action-label="新建工具"
      @action="goCreate"
    />

    <div v-else class="cards-grid">
      <AdminDataCard
        v-for="(tool, index) in list"
        :key="tool.id"
        :seal="toolSeal(tool)"
        :seal-color="sealColor(tool.review_status)"
        :title="tool.name"
        :description="tool.description || '暂无描述'"
        :badges="cardBadges(tool)"
        :meta="cardMeta(tool)"
        :footer="formatAdminDate(tool.created_at)"
        :style="{ animationDelay: `${index * 40}ms` }"
      >
        <template #actions>
          <button class="action-btn" title="查看" aria-label="查看" @click="openDetailsModal(tool)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
          <button v-if="tool.review_status === 'pending'" class="action-btn action-btn--approve" title="通过" aria-label="通过" @click="handleApprove(tool)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="10"/></svg>
          </button>
          <button v-if="tool.review_status === 'pending'" class="action-btn action-btn--danger" title="拒绝" aria-label="拒绝" @click="openRejectModal(tool)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>
          </button>
          <button v-if="tool.review_status === 'pending'" class="action-btn" title="退回修改" aria-label="退回修改" @click="openRevisionModal(tool)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button
            v-if="tool.review_status === 'approved'"
            class="action-btn"
            :title="tool.is_online === false ? '上线' : '下线'"
            :aria-label="tool.is_online === false ? '上线' : '下线'"
            @click="handleToggleOnline(tool)"
          >
            <svg v-if="tool.is_online === false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5m7-7l-7 7 7 7"/></svg>
          </button>
          <button class="action-btn" title="编辑" aria-label="编辑" @click="goEdit(tool.id)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="action-btn action-btn--danger" title="删除" aria-label="删除" @click="openDeleteConfirm(tool)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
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

    <!-- ==================== 详情弹窗 ==================== -->
    <UiAdminModal v-model="showDetailsModal" :title="`工具详情 · ${currentTool?.name || ''}`" size="lg" theme="paper">
      <div v-if="detailsLoading" class="modal-loading">
        <div class="spinner" />
        <span>加载中…</span>
      </div>
      <div v-else-if="currentTool" class="tool-details">
        <div class="detail-section">
          <h4 class="detail-title">基本信息</h4>
          <div class="detail-grid">
            <div class="detail-item"><span class="detail-label">工具名称</span><span class="detail-value">{{ currentTool.name || '—' }}</span></div>
            <div class="detail-item"><span class="detail-label">Slug</span><span class="detail-value mono">{{ currentTool.slug || '—' }}</span></div>
            <div class="detail-item"><span class="detail-label">分类 category_name</span><span class="detail-value">{{ currentTool.category_name || '未分类' }}</span></div>
            <div class="detail-item"><span class="detail-label">提交者 submitted_by</span><span class="detail-value">{{ currentTool.submitted_by || '未知' }}</span></div>
            <div class="detail-item">
              <span class="detail-label">审核状态</span>
              <span class="detail-value badge-inline" :class="statusTone(currentTool.review_status)">
                {{ reviewStatusLabel(currentTool.review_status) }}
              </span>
            </div>
            <div class="detail-item"><span class="detail-label">上线状态</span><span class="detail-value">{{ currentTool.is_online === false ? '已下线' : '已上线' }}</span></div>
            <div class="detail-item"><span class="detail-label">热门序位 hot_rank</span><span class="detail-value">{{ currentTool.hot_rank ?? 0 }}</span></div>
            <div class="detail-item"><span class="detail-label">评分</span><span class="detail-value">暂无评测</span></div>
            <div class="detail-item"><span class="detail-label">价格模式</span><span class="detail-value">{{ pricingLabel(currentTool.pricing_model) }}</span></div>
            <div class="detail-item"><span class="detail-label">难度</span><span class="detail-value">{{ difficultyLabel(currentTool.difficulty) }}</span></div>
            <div class="detail-item"><span class="detail-label">提交时间</span><span class="detail-value">{{ formatAdminDateTime(currentTool.submitted_at || currentTool.created_at) }}</span></div>
            <div class="detail-item"><span class="detail-label">更新时间</span><span class="detail-value">{{ formatAdminDateTime(currentTool.updated_at) }}</span></div>
          </div>
        </div>

        <div v-if="currentTool.description" class="detail-section">
          <h4 class="detail-title">工具描述</h4>
          <p class="detail-description">{{ currentTool.description }}</p>
        </div>

        <div v-if="currentTool.official_url || currentTool.documentation_url" class="detail-section">
          <h4 class="detail-title">链接</h4>
          <div v-if="currentTool.official_url" class="detail-line">
            <span class="detail-label">官方网站 official_url</span>
            <a :href="currentTool.official_url" target="_blank" rel="noopener noreferrer" class="detail-link">{{ currentTool.official_url }}</a>
          </div>
          <div v-if="currentTool.documentation_url" class="detail-line">
            <span class="detail-label">文档 documentation_url</span>
            <a :href="currentTool.documentation_url" target="_blank" rel="noopener noreferrer" class="detail-link">{{ currentTool.documentation_url }}</a>
          </div>
        </div>

        <div class="detail-section">
          <h4 class="detail-title">价格与场景</h4>
          <div class="detail-line">
            <span class="detail-label">价格 pricing</span>
            <p class="detail-description mono">{{ currentTool.pricing || '—' }}</p>
          </div>
          <div v-if="currentTool.pricing_description" class="detail-line">
            <span class="detail-label">价格说明</span>
            <p class="detail-description">{{ currentTool.pricing_description }}</p>
          </div>
          <div class="detail-line">
            <span class="detail-label">使用场景 use_cases</span>
            <p class="detail-description">{{ (currentTool.use_cases || []).join(' / ') || '—' }}</p>
          </div>
          <div class="detail-line">
            <span class="detail-label">标签 tags（名称）</span>
            <p class="detail-description">{{ (currentTool.tags || []).join(' / ') || '—' }}</p>
          </div>
          <div class="detail-line">
            <span class="detail-label">标签 slug tag_slugs</span>
            <p class="detail-description mono">{{ (currentTool.tag_slugs || []).join(' / ') || '—' }}</p>
          </div>
          <div class="detail-line">
            <span class="detail-label">别名 aliases</span>
            <p class="detail-description">{{ (currentTool.aliases || []).join(' / ') || '—' }}</p>
          </div>
        </div>

        <div v-if="currentTool.revision_reason" class="detail-section">
          <h4 class="detail-title">审核意见 / 退回原因 revision_reason</h4>
          <p class="detail-description revision">{{ currentTool.revision_reason }}</p>
        </div>

        <div class="detail-section">
          <h4 class="detail-title">审核历史 reviews</h4>
          <div v-if="currentReviews.length > 0" class="review-history">
            <div v-for="record in currentReviews" :key="record.id" class="review-item">
              <span class="review-action">{{ reviewActionLabel(record.action) }}</span>
              <span class="review-time">{{ formatAdminDateTime(record.created_at) }}</span>
              <span class="review-admin">管理员：{{ record.admin_id || '—' }}</span>
              <span v-if="record.reason" class="review-reason">原因：{{ record.reason }}</span>
            </div>
          </div>
          <p v-else class="detail-description">暂无审核记录</p>
        </div>
      </div>
      <template #footer>
        <button class="btn-cancel" @click="showDetailsModal = false">关闭</button>
        <button v-if="currentTool" class="btn-submit" @click="goEdit(currentTool.id)">编辑</button>
      </template>
    </UiAdminModal>

    <!-- ==================== 拒绝弹窗 ==================== -->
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

    <!-- ==================== 退回修改弹窗 ==================== -->
    <UiAdminModal v-model="showRevisionModal" title="退回修改" size="md" theme="paper">
      <div class="reason-form">
        <p class="reason-desc">请输入需要修改的内容：</p>
        <textarea v-model="revisionReason" class="form-textarea" placeholder="请输入修改要求…" rows="4" />
      </div>
      <template #footer>
        <button class="btn-cancel" @click="showRevisionModal = false; revisionReason = ''">取消</button>
        <button class="btn-submit btn-revision" :disabled="!revisionReason.trim()" @click="handleRequestRevision">发送修改要求</button>
      </template>
    </UiAdminModal>

    <!-- ==================== 删除确认 ==================== -->
    <UiAdminConfirmDialog
      v-model="showDeleteConfirm"
      title="删除工具"
      :message="`确定要删除工具「${deletingTool?.name || ''}」吗？删除后前台不再展示。`"
      confirm-text="删除"
      theme="paper"
      @confirm="handleDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { adminApi } from '~/app/lib/api'
import { useToast } from '~/composables/useToast'
import { PRICING_LABEL, DIFFICULTY_LABEL } from '~/app/lib/toolListState'
import {
  formatAdminDate,
  formatAdminDateTime,
  reviewActionLabel,
  reviewStatusLabel,
  reviewStatusTone,
  type AdminTone,
} from '~/app/lib/toolAdminState'
import type { AdminTool, ToolReviewRecord } from '~/types/tool'

const route = useRoute()
const { toastSuccess, toastError } = useToast()

const pageSize = 12

const readQueryStatus = (): string => {
  const raw = (route.query as Record<string, any>)?.review_status
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === 'string' ? value : ''
}

// 初始 review_status 来自 URL（/admin/tools/pending → ?review_status=pending）
const filterStatus = ref(readQueryStatus())
const searchQuery = ref('')
const currentPage = ref(1)

const list = ref<AdminTool[]>([])
const loading = ref(false)
const totalCount = ref(0)
const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / pageSize)))

const stats = ref({ all: 0, pending: 0, approved: 0, rejected: 0 })

const statItems = computed(() => [
  { label: '全部工具', value: stats.value.all, icon: '全', accent: 'ink' as const, active: !filterStatus.value },
  { label: '待审核', value: stats.value.pending, icon: '审', accent: 'ochre' as const, active: filterStatus.value === 'pending' },
  { label: '已通过', value: stats.value.approved, icon: '通', accent: 'moss' as const, active: filterStatus.value === 'approved' },
  { label: '已拒绝', value: stats.value.rejected, icon: '拒', accent: 'vermillion' as const, active: filterStatus.value === 'rejected' },
])

const showDetailsModal = ref(false)
const currentTool = ref<AdminTool | null>(null)
const currentReviews = ref<ToolReviewRecord[]>([])
const detailsLoading = ref(false)

const showRejectModal = ref(false)
const rejectReason = ref('')
const rejectingToolId = ref<number | null>(null)

const showRevisionModal = ref(false)
const revisionReason = ref('')
const revisionToolId = ref<number | null>(null)

const showDeleteConfirm = ref(false)
const deletingTool = ref<AdminTool | null>(null)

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

const statusTone = (status?: string): AdminTone => reviewStatusTone(status)
const sealColor = (status?: string): 'ink' | 'vermillion' | 'moss' | 'ochre' | 'indigo' => {
  const tone = reviewStatusTone(status)
  return tone === 'mute' ? 'ink' : tone
}
const pricingLabel = (model?: string) => (model && (PRICING_LABEL as Record<string, string>)[model]) || model || '—'
const difficultyLabel = (diff?: string) => (diff && (DIFFICULTY_LABEL as Record<string, string>)[diff]) || diff || '—'
const toolSeal = (tool: AdminTool) => (tool.icon || '').trim() || (tool.name || '·').charAt(0) || '·'

const cardBadges = (tool: AdminTool): Array<{ text: string; tone: AdminTone }> => [
  { text: reviewStatusLabel(tool.review_status), tone: reviewStatusTone(tool.review_status) },
  { text: tool.category_name || '未分类', tone: 'mute' },
  { text: tool.is_online === false ? '已下线' : '已上线', tone: tool.is_online === false ? 'mute' : 'moss' },
  // A2-07：评分区固定显示「暂无评测」，不展示 rating / review_count 数字
  { text: '暂无评测', tone: 'mute' },
]

const cardMeta = (tool: AdminTool): Array<{ icon?: string; text: string }> => {
  const meta: Array<{ icon?: string; text: string }> = [
    { icon: '👤', text: tool.submitted_by || '未知' },
    { icon: '🔥', text: `热门序位 ${tool.hot_rank ?? 0}` },
  ]
  const tags = Array.isArray(tool.tags) ? tool.tags : []
  if (tags.length) meta.push({ icon: '#', text: tags.join(' / ') })
  return meta
}

const loadList = async () => {
  loading.value = true
  try {
    const response: any = await adminApi.tool.getList({
      page: currentPage.value,
      pageSize,
      search: searchQuery.value.trim() || undefined,
      review_status: filterStatus.value || undefined,
    })
    const payload =
      response && typeof response === 'object' && !Array.isArray(response) && 'list' in response
        ? response
        : response?.data
    const tools: AdminTool[] = Array.isArray(payload?.list) ? payload.list : []
    list.value = tools
    totalCount.value = typeof payload?.total === 'number' ? payload.total : tools.length
  } catch (error: any) {
    console.error('[ToolsContent] Error loading list:', error)
    list.value = []
    totalCount.value = 0
    toastError(error?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

const loadStats = async () => {
  try {
    const [all, pending, approved, rejected] = await Promise.all([
      adminApi.tool.getList({ page: 1, pageSize: 1 }) as any,
      adminApi.tool.getList({ page: 1, pageSize: 1, review_status: 'pending' }) as any,
      adminApi.tool.getList({ page: 1, pageSize: 1, review_status: 'approved' }) as any,
      adminApi.tool.getList({ page: 1, pageSize: 1, review_status: 'rejected' }) as any,
    ])
    stats.value = {
      all: Number(all?.total) || 0,
      pending: Number(pending?.total) || 0,
      approved: Number(approved?.total) || 0,
      rejected: Number(rejected?.total) || 0,
    }
  } catch {
    // 统计失败不影响列表
  }
}

const refreshAll = () => {
  void loadList()
  void loadStats()
}

const handleSearch = () => { currentPage.value = 1; void loadList() }
const clearFilters = () => { searchQuery.value = ''; filterStatus.value = ''; handleSearch() }
const onStatClick = (idx: number) => {
  const map = ['', 'pending', 'approved', 'rejected']
  filterStatus.value = filterStatus.value === map[idx] ? '' : map[idx]
  handleSearch()
}

const goToPage = (page: number | string) => { if (typeof page === 'number') { currentPage.value = page; void loadList() } }
const prevPage = () => { if (currentPage.value > 1) { currentPage.value--; void loadList() } }
const nextPage = () => { if (currentPage.value < totalPages.value) { currentPage.value++; void loadList() } }

const goCreate = () => { navigateTo('/admin/tools/new') }
const goEdit = (id: number | string) => { navigateTo(`/admin/tools/${id}`) }

const openDetailsModal = async (tool: AdminTool) => {
  currentTool.value = tool
  currentReviews.value = []
  showDetailsModal.value = true
  detailsLoading.value = true
  try {
    const res: any = await adminApi.tool.getToolDetail(tool.id)
    const detail = res?.tool ?? (res && typeof res === 'object' && 'id' in res ? res : null)
    if (detail) currentTool.value = detail
    currentReviews.value = Array.isArray(res?.reviews) ? res.reviews : []
  } catch (error: any) {
    console.error('[ToolsContent] Error loading details:', error)
    toastError(error?.message || '加载工具详情失败')
  } finally {
    detailsLoading.value = false
  }
}

const handleApprove = async (tool: AdminTool) => {
  try {
    await adminApi.tool.approveTool(tool.id)
    toastSuccess('工具已通过审核')
    refreshAll()
  } catch (error: any) {
    toastError(error?.message || '操作失败')
  }
}

const openRejectModal = (tool: AdminTool) => {
  rejectingToolId.value = tool.id
  rejectReason.value = ''
  showRejectModal.value = true
}
const handleReject = async () => {
  if (!rejectingToolId.value || !rejectReason.value.trim()) return
  try {
    await adminApi.tool.rejectTool(rejectingToolId.value, rejectReason.value.trim())
    toastSuccess('已拒绝该工具')
    showRejectModal.value = false
    rejectReason.value = ''
    refreshAll()
  } catch (error: any) {
    toastError(error?.message || '操作失败')
  }
}

const openRevisionModal = (tool: AdminTool) => {
  revisionToolId.value = tool.id
  revisionReason.value = ''
  showRevisionModal.value = true
}
const handleRequestRevision = async () => {
  if (!revisionToolId.value || !revisionReason.value.trim()) return
  try {
    await adminApi.tool.requestRevision(revisionToolId.value, revisionReason.value.trim())
    toastSuccess('已发送修改要求')
    showRevisionModal.value = false
    revisionReason.value = ''
    refreshAll()
  } catch (error: any) {
    toastError(error?.message || '操作失败')
  }
}

const handleToggleOnline = async (tool: AdminTool) => {
  try {
    if (tool.is_online === false) {
      await adminApi.tool.setOnline(tool.id)
      toastSuccess('工具已上线')
    } else {
      await adminApi.tool.setOffline(tool.id)
      toastSuccess('工具已下线')
    }
    refreshAll()
  } catch (error: any) {
    toastError(error?.message || '操作失败')
  }
}

const openDeleteConfirm = (tool: AdminTool) => {
  deletingTool.value = tool
  showDeleteConfirm.value = true
}

const handleDelete = async () => {
  const target = deletingTool.value
  if (!target) return
  try {
    await adminApi.tool.deleteTool(target.id)
    toastSuccess('工具已删除')
    showDeleteConfirm.value = false
    if (list.value.length === 1 && currentPage.value > 1) currentPage.value -= 1
    refreshAll()
  } catch (error: any) {
    toastError(error?.message || '删除失败')
  } finally {
    deletingTool.value = null
  }
}

// URL query 里的 review_status 变化（如 /admin/tools/pending 跳转 / 浏览器后退）时同步筛选
watch(
  () => readQueryStatus(),
  (next) => {
    if (next === filterStatus.value) return
    filterStatus.value = next
    currentPage.value = 1
    void loadList()
  }
)

onMounted(() => {
  void loadList()
  void loadStats()
})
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
.detail-item { display: flex; flex-direction: column; gap: 0.25rem; min-width: 0; }
.detail-label { font-size: 0.6875rem; letter-spacing: 0.06em; text-transform: uppercase; color: var(--ink-faint); }
.detail-value { font-size: 0.875rem; color: var(--ink); word-break: break-word; }
.detail-value.mono { font-family: 'IBM Plex Mono', ui-monospace, monospace; font-size: 0.8125rem; }
.detail-line { display: flex; flex-direction: column; gap: 0.25rem; }
.badge-inline { display: inline-block; padding: 0.125rem 0.5rem; font-size: 0.75rem; font-weight: 600; border: 1px solid currentColor; border-radius: 2px; }
.badge-inline.moss       { color: var(--moss); }
.badge-inline.ochre      { color: var(--ochre); }
.badge-inline.vermillion { color: var(--vermillion); }
.badge-inline.indigo     { color: var(--indigo); }
.badge-inline.ink        { color: var(--ink); }
.badge-inline.mute       { color: var(--ink-mute); }
.detail-description { margin: 0; font-size: 0.875rem; line-height: 1.6; color: var(--ink-soft); word-break: break-word; }
.detail-description.mono { font-family: 'IBM Plex Mono', ui-monospace, monospace; font-size: 0.8125rem; }
.detail-description.revision { color: var(--vermillion); }
.detail-link { color: var(--indigo); text-decoration: underline; font-size: 0.875rem; word-break: break-all; }
.review-history { display: flex; flex-direction: column; gap: 0.5rem; }
.review-item { display: flex; flex-wrap: wrap; gap: 0.625rem; padding: 0.625rem 0.75rem; background: var(--paper-soft); border: 1px solid var(--rule-faint); border-radius: 3px; font-size: 0.8125rem; }
.review-action { font-weight: 600; color: var(--ink); }
.review-time   { color: var(--ink-faint); }
.review-admin  { color: var(--ink-mute); }
.review-reason { color: var(--ink-mute); flex: 1 1 100%; }

.reason-form { display: flex; flex-direction: column; gap: 0.75rem; }
.reason-desc { margin: 0; font-size: 0.8125rem; color: var(--ink-mute); }
.form-textarea {
  width: 100%; padding: 0.625rem 0.75rem; font: inherit; font-size: 0.875rem;
  color: var(--ink); background: var(--paper-soft);
  border: 1px solid var(--rule-soft); border-radius: 3px; resize: vertical;
  min-height: 5rem; line-height: 1.5; box-sizing: border-box;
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
.btn-submit.btn-reject { background: var(--vermillion); border-color: var(--vermillion); }
.btn-submit.btn-revision { background: var(--ochre); border-color: var(--ochre); }
</style>
