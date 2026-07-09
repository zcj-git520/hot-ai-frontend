<template>
  <div class="articles-page">
    <AdminPageHeader
      seal="稿"
      kicker="编 辑 台 · ARTICLES"
      title="文 章 管 理"
      subtitle="审核、编辑和管理文章内容"
    />

    <AdminStatsGrid
      :items="[
        { label: '全部文章',  value: totalCount,     icon: '全', accent: 'ink',         active: !filterStatus },
        { label: '草 稿',     value: draftCount,     icon: '稿', accent: 'ochre',       active: filterStatus === '0' },
        { label: '已发布',    value: publishedCount, icon: '发', accent: 'moss',        active: filterStatus === '1' },
        { label: '已拒绝',    value: rejectedCount,  icon: '拒', accent: 'vermillion',  active: filterStatus === '3' },
      ]"
      @click="onStatClick"
    />

    <AdminFilters
      v-model:searchValue="searchQuery"
      search-placeholder="搜索文章标题…"
      :has-active-filters="!!(filterCategory || filterStatus || searchQuery)"
      @search="handleSearch"
      @clear="clearFilters"
    >
      <template #filters>
        <select v-model="filterCategory" @change="handleSearch">
          <option value="">全部分类</option>
          <option value="AI技术">AI技术</option>
          <option value="职业发展">职业发展</option>
          <option value="学习指南">学习指南</option>
          <option value="行业动态">行业动态</option>
        </select>
        <select v-model="filterStatus" @change="handleSearch">
          <option value="">全部状态</option>
          <option value="0">草稿</option>
          <option value="1">已发布</option>
          <option value="3">已拒绝</option>
        </select>
      </template>
    </AdminFilters>

    <!-- Loading skeleton -->
    <div v-if="loading" class="cards-stack">
      <div v-for="i in 5" :key="i" class="skeleton-row">
        <div class="skel-seal" />
        <div class="skel-body">
          <div class="skel-line long" />
          <div class="skel-line short" />
        </div>
      </div>
    </div>

    <!-- Empty -->
    <AdminEmptyState
      v-else-if="list.length === 0"
      title="暂无文章"
      hint="没有找到匹配的文章"
    />

    <!-- Article rows -->
    <div v-else class="cards-stack">
      <AdminDataCard
        v-for="(article, index) in list"
        :key="article.id"
        :seal="statusSeal(article.status)"
        :seal-color="statusColor(article.status)"
        :title="article.title"
        :description="article.summary || '暂无摘要'"
        :badges="[
          { text: getStatusText(article.status), tone: statusTone(article.status) },
          { text: article.category || '未分类', tone: 'mute' },
        ]"
        :meta="[
          { icon: '✎', text: '作者：' + (article.author || '未知') },
        ]"
        :footer="formatDate(article.created_at)"
        :style="{ animationDelay: `${index * 40}ms` }"
      >
        <template #actions>
          <button
            v-if="article.status === 0"
            class="action-btn action-btn--approve"
            title="通过审核"
            @click="handleApprove(article.id)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="10"/></svg>
          </button>
          <button
            v-if="article.status === 0"
            class="action-btn action-btn--danger"
            title="拒绝"
            @click="openRejectModal(article)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>
          </button>
          <button
            v-if="article.status === 1"
            class="action-btn action-btn--warn"
            title="取消发布"
            @click="handleUnpublish(article.id)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5m7-7l-7 7 7 7"/></svg>
          </button>
          <button
            v-if="article.status === 3"
            class="action-btn action-btn--approve"
            title="重新通过"
            @click="handleApprove(article.id)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="10"/></svg>
          </button>
          <button
            v-if="article.status === 3"
            class="action-btn action-btn--publish"
            title="直接发布"
            @click="handlePublish(article.id)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </button>
          <button class="action-btn" title="查看详情" @click="openDetailsModal(article)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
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
    <UiAdminModal v-model="showDetailsModal" :title="`文章详情 · ${currentArticle?.title || ''}`" size="lg" theme="paper">
      <div v-if="detailsLoading" class="modal-loading">
        <div class="spinner" />
        <span>加载中…</span>
      </div>
      <div v-else-if="currentArticle" class="article-details">
        <div class="detail-section">
          <h4 class="detail-title">基本信息</h4>
          <div class="detail-grid">
            <div class="detail-item">
              <span class="detail-label">文章标题</span>
              <span class="detail-value">{{ currentArticle.title }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">分类</span>
              <span class="detail-value">{{ currentArticle.category || '未分类' }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">作者</span>
              <span class="detail-value">{{ currentArticle.author || '未知作者' }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">状态</span>
              <span class="detail-value badge-inline" :class="statusTone(currentArticle.status)">
                {{ getStatusText(currentArticle.status) }}
              </span>
            </div>
            <div class="detail-item">
              <span class="detail-label">创建时间</span>
              <span class="detail-value">{{ formatDate(currentArticle.created_at) }}</span>
            </div>
            <div v-if="currentArticle.published_at" class="detail-item">
              <span class="detail-label">发布时间</span>
              <span class="detail-value">{{ formatDate(currentArticle.published_at) }}</span>
            </div>
          </div>
        </div>

        <div class="detail-section">
          <h4 class="detail-title">文章摘要</h4>
          <p class="detail-description">{{ currentArticle.summary || '暂无摘要' }}</p>
        </div>

        <div v-if="currentArticle.content" class="detail-section">
          <h4 class="detail-title">文章内容</h4>
          <p class="detail-description content-preview">{{ currentArticle.content }}</p>
        </div>

        <div v-if="currentArticle.rejection_reason" class="detail-section">
          <h4 class="detail-title">拒绝原因</h4>
          <p class="detail-description rejection">{{ currentArticle.rejection_reason }}</p>
        </div>
      </div>

      <template #footer>
        <button class="btn-cancel" @click="showDetailsModal = false">关闭</button>
        <button
          v-if="currentArticle?.status === 0"
          class="btn-submit btn-submit--approve"
          @click="handleApprove(currentArticle.id); showDetailsModal = false"
        >
          通过审核
        </button>
        <button
          v-if="currentArticle?.status === 0"
          class="btn-submit btn-submit--danger"
          @click="openRejectModal(currentArticle); showDetailsModal = false"
        >
          拒绝
        </button>
      </template>
    </UiAdminModal>

    <!-- Reject Reason Modal -->
    <UiAdminModal v-model="showRejectModal" title="拒绝文章" size="md" theme="paper">
      <div class="reason-form">
        <p class="reason-desc">请输入拒绝原因，以便作者了解需要修改的内容：</p>
        <textarea
          v-model="rejectReason"
          class="form-textarea"
          placeholder="请输入拒绝原因…"
          rows="4"
        />
      </div>

      <template #footer>
        <button class="btn-cancel" @click="showRejectModal = false; rejectReason = ''">取消</button>
        <button
          class="btn-submit btn-submit--danger"
          :disabled="!rejectReason.trim()"
          @click="handleReject"
        >
          确认拒绝
        </button>
      </template>
    </UiAdminModal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { adminApi, articleApi } from '~/app/lib/api'

const { toastSuccess, toastError } = useToast()

// Types
interface ArticleListItem {
  id: number
  title: string
  summary: string
  category: string
  status: 0 | 1 | 3
  author: string
  created_at: string
  published_at?: string
  content?: string
  rejection_reason?: string
}

// List state
const list = ref<ArticleListItem[]>([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = 12
const totalCount = ref(0)
const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / pageSize)))

// Stats
const draftCount = computed(() => list.value.filter(i => i.status === 0).length)
const publishedCount = computed(() => list.value.filter(i => i.status === 1).length)
const rejectedCount = computed(() => list.value.filter(i => i.status === 3).length)

// Filters
const searchQuery = ref('')
const filterCategory = ref('')
const filterStatus = ref('')

// Details modal
const showDetailsModal = ref(false)
const currentArticle = ref<ArticleListItem | null>(null)
const detailsLoading = ref(false)

// Reject modal
const showRejectModal = ref(false)
const rejectReason = ref('')
const rejectingArticleId = ref<number | null>(null)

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
const getStatusText = (status: number) => {
  const map: Record<number, string> = { 0: '草稿', 1: '已发布', 3: '已拒绝' }
  return map[status] || String(status)
}

const statusSeal = (status: number) => ({ 0: '稿', 1: '发', 3: '拒' } as Record<number, string>)[status] || '·'
const statusColor = (status: number): 'ochre' | 'moss' | 'vermillion' =>
  ({ 0: 'ochre', 1: 'moss', 3: 'vermillion' } as const)[status] || 'ochre'
const statusTone = (status: number): 'ochre' | 'moss' | 'vermillion' =>
  ({ 0: 'ochre', 1: 'moss', 3: 'vermillion' } as const)[status] || 'ochre'

const formatDate = (dateStr: string) => {
  if (!dateStr) return '—'
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
}

// Load list
const loadList = async () => {
  loading.value = true
  try {
    const params: any = { page: currentPage.value, pageSize }
    if (searchQuery.value) params.search = searchQuery.value
    if (filterStatus.value) params.review_status = filterStatus.value

    const response = await adminApi.article.getPendingArticles(params)
    const result = response as any

    if (result?.list && Array.isArray(result.list)) {
      list.value = result.list
      totalCount.value = result.total || result.list.length
    } else if (Array.isArray(response)) {
      list.value = response as any[]
      totalCount.value = list.value.length
    } else {
      list.value = []
      totalCount.value = 0
    }
  } catch (error: any) {
    console.error('[ArticlesContent] Error loading list:', error)
    list.value = []
    totalCount.value = 0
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
  filterCategory.value = ''
  filterStatus.value = ''
  handleSearch()
}

const onStatClick = (idx: number) => {
  // 0=all, 1=draft, 2=published, 3=rejected
  const map = ['', '0', '1', '3']
  filterStatus.value = filterStatus.value === map[idx] ? '' : map[idx]
  handleSearch()
}

const goToPage = (page: number | string) => {
  if (typeof page === 'number') {
    currentPage.value = page
    loadList()
  }
}

const prevPage = () => {
  if (currentPage.value > 1) {
    currentPage.value--
    loadList()
  }
}

const nextPage = () => {
  if (currentPage.value < totalPages.value) {
    currentPage.value++
    loadList()
  }
}

const openDetailsModal = async (article: ArticleListItem) => {
  currentArticle.value = article
  showDetailsModal.value = true
  detailsLoading.value = true
  try {
    const response = await articleApi.getById(article.id.toString())
    const result = (response as any)?.data || response
    if (result) currentArticle.value = { ...article, ...result }
  } catch (error: any) {
    console.error('[ArticlesContent] Error loading details:', error)
  } finally {
    detailsLoading.value = false
  }
}

const handleApprove = async (id: number) => {
  try {
    await adminApi.article.approveArticle(id)
    toastSuccess('文章已通过审核')
    loadList()
  } catch (error: any) {
    toastError(error?.message || '操作失败')
  }
}

const openRejectModal = (article: ArticleListItem) => {
  rejectingArticleId.value = article.id
  rejectReason.value = ''
  showRejectModal.value = true
}

const handleReject = async () => {
  if (!rejectingArticleId.value || !rejectReason.value.trim()) return
  try {
    await adminApi.article.rejectArticle(rejectingArticleId.value, rejectReason.value)
    toastSuccess('已拒绝该文章')
    showRejectModal.value = false
    rejectReason.value = ''
    loadList()
  } catch (error: any) {
    toastError(error?.message || '操作失败')
  }
}

const handlePublish = async (id: number) => {
  try {
    await adminApi.article.publishArticle(id)
    toastSuccess('文章已发布')
    loadList()
  } catch (error: any) {
    toastError(error?.message || '操作失败')
  }
}

const handleUnpublish = async (id: number) => {
  try {
    await adminApi.article.unpublishArticle(id)
    toastSuccess('文章已下架')
    loadList()
  } catch (error: any) {
    toastError(error?.message || '操作失败')
  }
}

onMounted(loadList)
</script>

<style scoped>
.articles-page {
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
.skel-seal {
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
.skel-line.long  { width: 80%; }
.skel-line.short { width: 50%; }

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

.article-details {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.detail-section {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.detail-title {
  margin: 0 0 0.25rem;
  font-family: 'Noto Serif SC', serif;
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--ink);
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--rule-soft);
}
.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.75rem 1.25rem;
}
.detail-item { display: flex; flex-direction: column; gap: 0.25rem; }
.detail-label {
  font-size: 0.6875rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--ink-faint);
}
.detail-value {
  font-size: 0.875rem;
  color: var(--ink);
}
.badge-inline {
  display: inline-block;
  padding: 0.125rem 0.5rem;
  font-size: 0.75rem;
  font-weight: 600;
  border: 1px solid currentColor;
  border-radius: 2px;
}
.badge-inline.ochre      { color: var(--ochre); }
.badge-inline.moss       { color: var(--moss); }
.badge-inline.vermillion { color: var(--vermillion); }
.detail-description {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.6;
  color: var(--ink-soft);
}
.content-preview {
  max-height: 200px;
  overflow-y: auto;
  padding: 0.75rem;
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
  white-space: pre-wrap;
}
.detail-description.rejection {
  color: var(--vermillion);
}

.reason-form {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.reason-desc {
  margin: 0;
  font-size: 0.875rem;
  color: var(--ink-mute);
}
.form-textarea {
  width: 100%;
  padding: 0.625rem 0.875rem;
  font: inherit;
  font-size: 0.875rem;
  color: var(--ink);
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
  transition: all 160ms ease;
  resize: vertical;
  min-height: 6rem;
  line-height: 1.5;
}
.form-textarea:focus {
  outline: none;
  border-color: var(--ink);
  box-shadow: 0 0 0 2px var(--ink-faint);
}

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
.btn-cancel:disabled { opacity: 0.5; cursor: not-allowed; }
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
  margin-right: 0.5rem;
}
.btn-submit:hover:not(:disabled) { background: var(--vermillion); border-color: var(--vermillion); }
.btn-submit:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-submit--approve { background: var(--moss); border-color: var(--moss); }
.btn-submit--approve:hover:not(:disabled) { background: #2f5d3a; border-color: #2f5d3a; }
.btn-submit--danger { background: var(--vermillion); border-color: var(--vermillion); }
.btn-submit--danger:hover:not(:disabled) { background: var(--vermillion-deep); border-color: var(--vermillion-deep); }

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
.action-btn--danger:hover  { background: rgba(181, 32, 42, 0.08); border-color: var(--vermillion); color: var(--vermillion); }
.action-btn--warn:hover    { background: rgba(184, 134, 56, 0.1); border-color: var(--ochre); color: var(--ochre); }
.action-btn--publish:hover { background: rgba(58, 80, 122, 0.1); border-color: var(--indigo); color: var(--indigo); }
</style>
