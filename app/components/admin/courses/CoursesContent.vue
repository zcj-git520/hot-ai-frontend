<template>
  <div class="courses-page">
    <AdminPageHeader
      seal="课"
      kicker="编 辑 台 · COURSES"
      title="课 程 管 理"
      subtitle="创建、编辑和管理平台课程内容"
    >
      <template #actions>
        <AdminCreateButton label="新 建 课 程" @click="openCreateModal" />
      </template>
    </AdminPageHeader>

    <AdminStatsGrid
      :items="[
        { label: '全部课程',  value: totalCount,     icon: '卷', accent: 'ink',         active: !filterStatus },
        { label: '已发布',    value: publishedCount, icon: '发', accent: 'moss',        active: filterStatus === '1' },
        { label: '草稿',      value: draftCount,     icon: '稿', accent: 'ochre',       active: filterStatus === '0' },
        { label: '精选推荐',  value: featuredCount,  icon: '荐', accent: 'vermillion',  active: filterFeatured },
      ]"
      @click="onStatClick"
    />

    <AdminFilters
      v-model:searchValue="searchQuery"
      search-placeholder="搜索课程标题或内容…"
      :has-active-filters="!!(filterDifficulty || filterStatus || filterFeatured || searchQuery)"
      @search="handleSearch"
      @clear="clearFilters"
    >
      <template #filters>
        <select v-model="filterDifficulty" @change="handleSearch">
          <option value="">全部难度</option>
          <option value="beginner">入门</option>
          <option value="intermediate">进阶</option>
          <option value="advanced">高级</option>
        </select>
        <select v-model="filterStatus" @change="handleSearch">
          <option value="">全部状态</option>
          <option value="0">草稿</option>
          <option value="1">已发布</option>
        </select>
      </template>
    </AdminFilters>

    <!-- Loading skeleton -->
    <div v-if="loading" class="cards-grid">
      <div v-for="i in 6" :key="i" class="skeleton-card">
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
      title="暂无课程"
      hint="开始创建你的第一个课程吧"
      :show-action="true"
      action-label="新 建 课 程"
      @action="openCreateModal"
    />

    <!-- Course grid -->
    <div v-else class="cards-grid">
      <AdminDataCard
        v-for="(item, index) in list"
        :key="item.id"
        :seal="item.icon || '📚'"
        :seal-color="item.is_featured ? 'vermillion' : (item.status === 1 ? 'moss' : 'ochre')"
        :title="item.title"
        :description="item.description || '暂无描述'"
        :badges="[
          { text: item.status === 1 ? '已发布' : '草稿', tone: item.status === 1 ? 'moss' : 'ochre' },
          { text: getDifficultyText(item.difficulty), tone: 'mute' },
          ...(item.is_featured ? [{ text: '精 选', tone: 'vermillion' as const }] : []),
        ]"
        :meta="[
          { icon: '☰', text: `${item.chapter_count || 0} 章节` },
          { icon: '◷', text: `${item.estimated_hours || 0} 小时` },
        ]"
        :footer="formatDate(item.created_at)"
        :style="{ animationDelay: `${index * 40}ms` }"
      >
        <template #actions>
          <button
            class="action-btn"
            :class="item.is_featured ? 'action-btn--featured' : 'action-btn--star'"
            :title="item.is_featured ? '取消推荐' : '设为推荐'"
            @click="handleToggleFeatured(item)"
          >
            <svg viewBox="0 0 24 24" :fill="item.is_featured ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
            </svg>
          </button>
          <button
            v-if="item.status !== 1"
            class="action-btn action-btn--approve"
            title="发布"
            @click="handlePublish(item.id)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </button>
          <button
            v-else
            class="action-btn action-btn--warn"
            title="下架"
            @click="handleUnpublish(item.id)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5m7-7l-7 7 7 7"/></svg>
          </button>
          <button class="action-btn" title="管理章节" @click="openChaptersModal(item)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
          </button>
          <button class="action-btn" title="编辑" @click="openEditModal(item)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="action-btn action-btn--danger" title="删除" @click="handleDelete(item.id)">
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

    <!-- Create/Edit Modal -->
    <UiAdminModal v-model="showFormModal" :title="isEditing ? '编辑课程' : '创建课程'" size="lg" theme="paper">
      <form class="form-grid" @submit.prevent="handleSubmit">
        <div class="form-group full-width">
          <label class="form-label">课程标题 *</label>
          <input
            v-model="formData.title"
            class="form-input"
            :class="{ 'input-error': showValidation && !formData.title.trim() }"
            placeholder="例如：Python 入门指南"
            required
          >
        </div>

        <div class="form-group">
          <label class="form-label">图标</label>
          <div class="icon-picker">
            <button
              v-for="icon in iconOptions"
              :key="icon"
              type="button"
              class="icon-option"
              :class="{ selected: formData.icon === icon }"
              @click="formData.icon = icon"
            >{{ icon }}</button>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">难度等级</label>
          <select v-model="formData.difficulty" class="form-select">
            <option value="beginner">入门</option>
            <option value="intermediate">进阶</option>
            <option value="advanced">高级</option>
          </select>
        </div>

        <div class="form-group full-width">
          <label class="form-label">描述</label>
          <textarea v-model="formData.description" class="form-textarea" placeholder="简要描述这个课程的目标和内容…" rows="3" />
        </div>

        <div class="form-group">
          <label class="form-label">难度标签</label>
          <input v-model="formData.level_label" class="form-input" placeholder="例如：零基础适用">
        </div>

        <div class="form-group">
          <label class="form-label">预计天数</label>
          <input v-model.number="formData.estimated_days" type="number" min="1" class="form-input" placeholder="30">
        </div>

        <div class="form-group">
          <label class="form-label">预计小时数</label>
          <input v-model.number="formData.estimated_hours" type="number" min="1" class="form-input" placeholder="60">
        </div>

        <div class="form-group">
          <label class="form-label">学习目标</label>
          <input v-model="learningGoalsInput" class="form-input" placeholder="用逗号分隔多个目标">
        </div>

        <div class="form-group">
          <label class="form-label">封面图片 URL</label>
          <input v-model="formData.cover_image" class="form-input" placeholder="https://...">
        </div>

        <div class="form-group full-width">
          <label class="form-label">目标受众</label>
          <input v-model="targetAudienceInput" class="form-input" placeholder="用逗号分隔">
        </div>
      </form>

      <template #footer>
        <button class="btn-cancel" @click="showFormModal = false">取消</button>
        <button class="btn-submit" :disabled="submitting" @click="handleSubmit">
          {{ submitting ? '保存中…' : (isEditing ? '保存修改' : '创建') }}
        </button>
      </template>
    </UiAdminModal>

    <!-- Chapters Modal -->
    <UiAdminModal v-model="showChaptersModal" :title="`章节管理 · ${currentPath?.title || ''}`" size="lg" theme="paper">
      <div class="chapters-panel">
        <div class="chapters-header">
          <span class="chapters-count">共 {{ chapters.length }} 个章节</span>
          <div class="chapters-toolbar">
            <button class="btn-tool" @click="openImportArticleModal">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
              导 入 文 章
            </button>
            <button class="btn-tool btn-tool--primary" @click="openAddChapter">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 6v12m6-6H6"/></svg>
              添 加 章 节
            </button>
          </div>
        </div>

        <div v-if="chaptersLoading" class="chapters-loading">
          <div class="spinner" />
          <span>加载中…</span>
        </div>

        <div v-else-if="chapters.length === 0" class="chapters-empty">
          <p>暂无章节，点击上方按钮添加</p>
        </div>

        <div v-else class="chapters-list">
          <div v-for="(chapter, index) in chapters" :key="chapter.id" class="chapter-item">
            <div class="chapter-order">{{ index + 1 }}</div>
            <div class="chapter-info">
              <span class="chapter-title">{{ chapter.title }}</span>
              <span v-if="chapter.description" class="chapter-desc">{{ chapter.description }}</span>
              <span class="chapter-meta">
                {{ getContentTypeText(chapter.content_type) }} · {{ chapter.estimated_hours }}h · {{ chapter.is_free ? '免费' : '付费' }}
              </span>
            </div>
            <div class="chapter-actions">
              <button class="action-btn" title="查看章节内容" @click="openViewChapter(chapter)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
              <button class="action-btn" title="编辑" @click="openEditChapter(chapter)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              <button class="action-btn action-btn--danger" title="删除" @click="handleDeleteChapter(chapter.id)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="showChapterForm" class="chapter-form">
        <h4 class="chapter-form-title">{{ editingChapter ? '编辑章节' : '添加章节' }}</h4>
        <div class="form-grid">
          <div class="form-group full-width">
            <label class="form-label">章节标题 *</label>
            <input v-model="chapterFormData.title" class="form-input" placeholder="章节标题" required>
          </div>
          <div class="form-group full-width">
            <label class="form-label">描述</label>
            <textarea v-model="chapterFormData.description" class="form-textarea" placeholder="章节描述…" rows="2" />
          </div>
          <div class="form-group">
            <label class="form-label">内容类型</label>
            <select v-model="chapterFormData.content_type" class="form-select">
              <option value="article">文章</option>
              <option value="video">视频</option>
              <option value="practice">练习</option>
              <option value="external">外部链接</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">预计小时</label>
            <input v-model.number="chapterFormData.estimated_hours" type="number" min="0.5" step="0.5" class="form-input">
          </div>
          <div v-if="chapterFormData.content_type === 'video'" class="form-group full-width">
            <label class="form-label">视频 URL</label>
            <input v-model="chapterFormData.video_url" class="form-input" placeholder="https://...">
          </div>
          <div v-if="chapterFormData.content_type === 'article'" class="form-group full-width">
            <label class="form-label">内容</label>
            <textarea v-model="chapterFormData.content" class="form-textarea" placeholder="文章内容…" rows="6" />
          </div>
          <div class="form-group">
            <label class="form-label">
              <input v-model="chapterFormData.is_free" type="checkbox" class="checkbox">
              免费章节
            </label>
          </div>
        </div>
        <div class="chapter-form-actions">
          <button class="btn-cancel" @click="cancelChapterForm">取消</button>
          <button class="btn-submit" :disabled="chapterSubmitting" @click="handleSaveChapter">
            {{ chapterSubmitting ? '保存中…' : '保存章节' }}
          </button>
        </div>
      </div>

      <template #footer>
        <button class="btn-cancel" @click="showChaptersModal = false">关闭</button>
      </template>
    </UiAdminModal>

    <!-- Chapter View Modal -->
    <UiAdminModal v-model="showChapterViewModal" :title="`章节详情 · ${viewingChapter?.title || ''}`" size="lg" theme="paper">
      <div v-if="viewingChapter" class="chapter-view">
        <div class="chapter-view-meta">
          <span class="chapter-view-type" :data-type="viewingChapter.content_type">
            {{ getContentTypeText(viewingChapter.content_type) }}
          </span>
          <span class="chapter-view-stat">⏱ {{ viewingChapter.estimated_hours }} 小时</span>
          <span class="chapter-view-stat" :class="viewingChapter.is_free ? 'is-free' : 'is-paid'">
            {{ viewingChapter.is_free ? '免费章节' : '付费章节' }}
          </span>
          <span class="chapter-view-stat">序 #{{ viewingChapter.order_index }}</span>
        </div>

        <div v-if="viewingChapter.description" class="chapter-view-section">
          <h4 class="chapter-view-label">描 述</h4>
          <p class="chapter-view-desc">{{ viewingChapter.description }}</p>
        </div>

        <div v-if="viewingChapter.content_type === 'article' && viewingChapter.content" class="chapter-view-section">
          <h4 class="chapter-view-label">正 文 内 容</h4>
          <div class="chapter-view-content">{{ viewingChapter.content }}</div>
        </div>

        <div v-if="viewingChapter.content_type === 'video' && viewingChapter.video_url" class="chapter-view-section">
          <h4 class="chapter-view-label">视 频 地 址</h4>
          <a class="chapter-view-link" :href="viewingChapter.video_url" target="_blank" rel="noopener">
            {{ viewingChapter.video_url }}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3"/></svg>
          </a>
        </div>

        <div v-if="viewingChapter.content_type === 'article' && !viewingChapter.content" class="chapter-view-section">
          <div class="chapter-view-empty">本章节暂无正文内容</div>
        </div>

        <div v-if="viewingChapter.content_type === 'video' && !viewingChapter.video_url" class="chapter-view-section">
          <div class="chapter-view-empty">本章节暂无视频地址</div>
        </div>

        <div v-if="chapterExternalLinks.length" class="chapter-view-section">
          <h4 class="chapter-view-label">外 部 链 接</h4>
          <ul class="chapter-view-links">
            <li v-for="(link, i) in chapterExternalLinks" :key="i">
              <a :href="link" target="_blank" rel="noopener">{{ link }}</a>
            </li>
          </ul>
        </div>
      </div>

      <template #footer>
        <button class="btn-cancel" @click="showChapterViewModal = false">关 闭</button>
      </template>
    </UiAdminModal>

    <!-- Import Article Modal -->
    <UiAdminModal v-model="showImportModal" title="导入文章为章节" size="lg" theme="paper">
      <div class="import-articles-panel">
        <div class="search-wrapper">
          <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"/>
            <path d="m21 21-4.35-4.35"/>
          </svg>
          <input
            v-model="articleSearchQuery"
            type="text"
            placeholder="搜索文章标题…"
            class="search-input"
            @keyup.enter="loadArticles"
          >
          <button class="btn-tool" @click="loadArticles">搜索</button>
        </div>

        <div v-if="articleLoading" class="chapters-loading">
          <div class="spinner" />
          <span>加载中…</span>
        </div>

        <div v-else-if="articleList.length === 0" class="chapters-empty">
          <p>暂无文章</p>
        </div>

        <div v-else class="articles-list">
          <div
            v-for="article in articleList"
            :key="article.id"
            class="article-item"
            :class="{ selected: selectedArticle?.id === article.id }"
            @click="selectedArticle = article"
          >
            <div class="article-radio">
              <div class="radio-circle" />
            </div>
            <div class="article-info">
              <span class="article-title">{{ article.title }}</span>
              <span class="article-summary">{{ article.summary || '暂无摘要' }}</span>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <button class="btn-cancel" @click="showImportModal = false">取消</button>
        <button class="btn-submit" :disabled="!selectedArticle || chapterSubmitting" @click="handleImportArticle">
          {{ chapterSubmitting ? '导入中…' : '导入选中文章' }}
        </button>
      </template>
    </UiAdminModal>

    <UiAdminConfirmDialog
      v-model="showDeleteConfirm"
      title="确认删除"
      message="确定要删除这个课程吗？此操作不可撤销。"
      confirm-text="删除"
      confirm-type="danger"
      theme="paper"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
import type { LearningPathListItem, LearningPathFormData, PathChapterListItem, ChapterFormData } from '~/types/admin'
import { ref, reactive, computed, onMounted } from 'vue'
// articleApi 只用来取文章详情（列表接口不再返回正文全文，见 handleImportArticle）
import { adminApi, articleApi } from '~/app/lib/api'

const { toastSuccess, toastError } = useToast()

// List state
const list = ref<LearningPathListItem[]>([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = 20
const totalCount = ref(0)
const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / pageSize)))

// Filters
const searchQuery = ref('')
const filterDifficulty = ref('')
const filterStatus = ref('')
const filterFeatured = ref(false)

// Stats
const publishedCount = computed(() => list.value.filter(i => i.status === 1).length)
const draftCount = computed(() => list.value.filter(i => i.status !== 1).length)
const featuredCount = computed(() => list.value.filter(i => i.is_featured).length)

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

// Form modal
const showFormModal = ref(false)
const isEditing = ref(false)
const editingId = ref<number | null>(null)
const submitting = ref(false)
const showValidation = ref(false)
const formData = reactive<LearningPathFormData>({
  title: '',
  icon: '📚',
  description: '',
  difficulty: 'beginner',
  level_label: '',
  learning_goals: [],
  target_audience: [],
  estimated_days: 30,
  estimated_hours: 60,
  cover_image: '',
  is_featured: false,
  sort_order: 0,
})
const learningGoalsInput = ref('')
const targetAudienceInput = ref('')

// Chapters modal
const showChaptersModal = ref(false)
const currentPath = ref<LearningPathListItem | null>(null)
const chapters = ref<PathChapterListItem[]>([])
const chaptersLoading = ref(false)
const showChapterForm = ref(false)
const editingChapter = ref<PathChapterListItem | null>(null)
const chapterSubmitting = ref(false)
const chapterFormData = reactive<ChapterFormData & { order_index?: number }>({
  title: '',
  description: '',
  content_type: 'article',
  content: '',
  video_url: '',
  external_links: [],
  estimated_hours: 1,
  is_free: false,
  order_index: undefined,
})

// Import article modal
const showImportModal = ref(false)
const articleList = ref<any[]>([])
const articleLoading = ref(false)
const articleSearchQuery = ref('')
const selectedArticle = ref<any>(null)

// Chapter view modal
const showChapterViewModal = ref(false)
const viewingChapter = ref<any>(null)

const chapterExternalLinks = computed(() => {
  const raw = viewingChapter.value?.external_links
  if (Array.isArray(raw)) return raw.filter(Boolean)
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed.filter(Boolean)
    } catch {
      // fall through
    }
    return raw.split(/[\n,]/).map(s => s.trim()).filter(Boolean)
  }
  return []
})

// Delete
const showDeleteConfirm = ref(false)
const deleteId = ref<number | null>(null)

const iconOptions = ['📚', '🚀', '💻', '🎯', '⭐', '🔥', '💡', '🛠️', '📖', '🎓', '💪', '🌟', '🤖', '🎨', '📱', '🌐']

const getDifficultyText = (difficulty: string) => {
  const map: Record<string, string> = { beginner: '入门', intermediate: '进阶', advanced: '高级' }
  return map[difficulty] || difficulty
}

const getContentTypeText = (type: string) => {
  const map: Record<string, string> = { article: '文章', video: '视频', practice: '练习', external: '外部' }
  return map[type] || type
}

const formatDate = (dateStr: string) => {
  if (!dateStr) return '—'
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
}

// Load list
const loadList = async () => {
  loading.value = true
  try {
    const response = await adminApi.learningPath.getList({
      page: currentPage.value,
      pageSize,
      search: searchQuery.value || undefined,
      difficulty: filterDifficulty.value || undefined,
      status: filterStatus.value !== '' ? Number(filterStatus.value) as any : undefined,
      is_featured: filterFeatured.value ? true : undefined,
    })
    const result = response as any
    if (result?.list) {
      list.value = result.list || []
      totalCount.value = result.total || 0
    } else if (result?.data?.list) {
      list.value = result.data.list || []
      totalCount.value = result.data.total || 0
    }
  } catch (error: any) {
    console.error('[CoursesContent] Error loading list:', error)
    toastError(error?.message || '加载失败')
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
  filterDifficulty.value = ''
  filterStatus.value = ''
  filterFeatured.value = false
  handleSearch()
}

const onStatClick = (idx: number) => {
  if (idx === 0) { filterStatus.value = ''; filterFeatured.value = false }
  else if (idx === 1) { filterStatus.value = filterStatus.value === '1' ? '' : '1'; filterFeatured.value = false }
  else if (idx === 2) { filterStatus.value = filterStatus.value === '0' ? '' : '0'; filterFeatured.value = false }
  else if (idx === 3) { filterFeatured.value = !filterFeatured.value; filterStatus.value = '' }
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

const openCreateModal = () => {
  isEditing.value = false
  editingId.value = null
  showValidation.value = false
  Object.assign(formData, {
    title: '',
    icon: '📚',
    description: '',
    difficulty: 'beginner',
    level_label: '',
    learning_goals: [],
    target_audience: [],
    estimated_days: 30,
    estimated_hours: 60,
    cover_image: '',
    is_featured: false,
  })
  learningGoalsInput.value = ''
  targetAudienceInput.value = ''
  showFormModal.value = true
}

const openEditModal = (item: LearningPathListItem) => {
  isEditing.value = true
  editingId.value = item.id
  Object.assign(formData, {
    title: item.title,
    icon: item.icon || '📚',
    description: item.description || '',
    difficulty: item.difficulty,
    level_label: item.level_label || '',
    learning_goals: [],
    target_audience: [],
    estimated_days: item.estimated_days || 30,
    estimated_hours: item.estimated_hours || 60,
    cover_image: item.cover_image || '',
    is_featured: !!item.is_featured,
    sort_order: item.sort_order || 0,
  })
  learningGoalsInput.value = ''
  targetAudienceInput.value = ''
  showFormModal.value = true
}

const handleSubmit = async () => {
  showValidation.value = true
  if (!formData.title.trim()) {
    toastError('请输入课程标题')
    return
  }
  if (learningGoalsInput.value) {
    formData.learning_goals = learningGoalsInput.value.split(',').map(s => s.trim()).filter(Boolean)
  }
  if (targetAudienceInput.value) {
    formData.target_audience = targetAudienceInput.value.split(',').map(s => s.trim()).filter(Boolean)
  }

  submitting.value = true
  try {
    if (isEditing.value && editingId.value) {
      await adminApi.learningPath.update(editingId.value, formData)
      toastSuccess('更新成功')
    } else {
      await adminApi.learningPath.create(formData)
      toastSuccess('创建成功')
    }
    showFormModal.value = false
    loadList()
  } catch (error: any) {
    toastError(error?.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

const handlePublish = async (id: number) => {
  try {
    await adminApi.learningPath.publish(id)
    toastSuccess('发布成功')
    loadList()
  } catch (error: any) {
    toastError(error?.message || '发布失败')
  }
}

const handleUnpublish = async (id: number) => {
  try {
    await adminApi.learningPath.unpublish(id)
    toastSuccess('下架成功')
    loadList()
  } catch (error: any) {
    toastError(error?.message || '下架失败')
  }
}

const handleToggleFeatured = async (item: LearningPathListItem) => {
  try {
    await adminApi.learningPath.setFeatured(item.id, !item.is_featured)
    toastSuccess(item.is_featured ? '已取消推荐' : '已设为推荐')
    loadList()
  } catch (error: any) {
    toastError(error?.message || '操作失败')
  }
}

const handleDelete = (id: number) => {
  deleteId.value = id
  showDeleteConfirm.value = true
}

const confirmDelete = async () => {
  if (!deleteId.value) return
  try {
    await adminApi.learningPath.delete(deleteId.value)
    toastSuccess('删除成功')
    loadList()
  } catch (error: any) {
    toastError(error?.message || '删除失败')
  } finally {
    deleteId.value = null
  }
}

// Chapters
const openChaptersModal = async (item: LearningPathListItem) => {
  currentPath.value = item
  showChaptersModal.value = true
  showChapterForm.value = false
  editingChapter.value = null
  await loadChapters(item.id)
}

const loadChapters = async (pathId: number) => {
  chaptersLoading.value = true
  try {
    const response = await adminApi.chapter.getListByPath(pathId)
    chapters.value = Array.isArray(response) ? response : (response?.list || [])
  } catch (error: any) {
    toastError(error?.message || '加载章节失败')
  } finally {
    chaptersLoading.value = false
  }
}

const openAddChapter = () => {
  editingChapter.value = null
  Object.assign(chapterFormData, {
    title: '',
    description: '',
    content_type: 'article',
    content: '',
    video_url: '',
    external_links: [],
    estimated_hours: 1,
    is_free: false,
  })
  showChapterForm.value = true
}

const openEditChapter = (chapter: PathChapterListItem) => {
  editingChapter.value = chapter
  Object.assign(chapterFormData, {
    title: chapter.title,
    description: chapter.description || '',
    content_type: chapter.content_type,
    content: '',
    video_url: '',
    external_links: [],
    order_index: chapter.order_index,
    estimated_hours: chapter.estimated_hours,
    is_free: Boolean(chapter.is_free),
  })
  showChapterForm.value = true
}

const openViewChapter = async (chapter: PathChapterListItem) => {
  viewingChapter.value = chapter
  showChapterViewModal.value = true
  try {
    const detail = await adminApi.chapter.getById(chapter.id)
    const data = (detail as any)?.data || detail
    if (data && data.id) {
      viewingChapter.value = { ...chapter, ...data }
    }
  } catch (error: any) {
    console.warn('[CoursesContent] Failed to load chapter detail, using list data', error)
  }
}

const cancelChapterForm = () => {
  showChapterForm.value = false
  editingChapter.value = null
}

const openImportArticleModal = async () => {
  showImportModal.value = true
  selectedArticle.value = null
  articleSearchQuery.value = ''
  await loadArticles()
}

const loadArticles = async () => {
  articleLoading.value = true
  try {
    const response = await fetch(`/api/articles?page=1&page_size=20${articleSearchQuery.value ? `&keyword=${encodeURIComponent(articleSearchQuery.value)}` : ''}`)
    const result = await response.json()
    articleList.value = result.data?.articles || []
  } catch (error: any) {
    toastError('加载文章列表失败')
  } finally {
    articleLoading.value = false
  }
}

const handleImportArticle = async () => {
  if (!selectedArticle.value || !currentPath.value) {
    toastError('请选择一篇文章')
    return
  }
  chapterSubmitting.value = true
  try {
    // 列表查询加了 Select 白名单，正文全文（content）已从列表响应中移除。
    // 导入章节需要全文，必须先取详情，否则正文会退化成摘要。
    const detail: any = await articleApi.getById(String(selectedArticle.value.id))
    const fullContent =
      detail?.data?.content ||
      detail?.content ||
      selectedArticle.value.content ||
      selectedArticle.value.summary ||
      ''

    await adminApi.chapter.create(currentPath.value.id, {
      title: selectedArticle.value.title,
      description: selectedArticle.value.summary || '',
      content_type: 'article',
      content: fullContent,
      video_url: '',
      external_links: [],
      estimated_hours: 1,
      is_free: false,
    })
    toastSuccess('文章已导入为章节')
    showImportModal.value = false
    selectedArticle.value = null
    await loadChapters(currentPath.value.id)
    loadList()
  } catch (error: any) {
    toastError(error?.message || '导入失败')
  } finally {
    chapterSubmitting.value = false
  }
}

const handleSaveChapter = async () => {
  if (!chapterFormData.title.trim()) {
    toastError('请输入章节标题')
    return
  }
  if (!currentPath.value) return
  chapterSubmitting.value = true
  try {
    const payload = {
      title: chapterFormData.title,
      description: chapterFormData.description || '',
      content_type: chapterFormData.content_type,
      content: chapterFormData.content || '',
      video_url: chapterFormData.video_url || '',
      external_links: chapterFormData.external_links || [],
      estimated_hours: chapterFormData.estimated_hours || 1,
      is_free: Boolean(chapterFormData.is_free),
    }
    if (editingChapter.value) {
      await adminApi.chapter.update(editingChapter.value.id, { ...payload, order_index: chapterFormData.order_index })
      toastSuccess('章节已更新')
    } else {
      await adminApi.chapter.create(currentPath.value.id, payload)
      toastSuccess('章节已添加')
    }
    showChapterForm.value = false
    editingChapter.value = null
    await loadChapters(currentPath.value.id)
    loadList()
  } catch (error: any) {
    toastError(error?.message || '保存失败')
  } finally {
    chapterSubmitting.value = false
  }
}

const handleDeleteChapter = async (id: number) => {
  if (!confirm('确定要删除这个章节吗？')) return
  try {
    await adminApi.chapter.delete(id)
    toastSuccess('章节已删除')
    if (currentPath.value) {
      await loadChapters(currentPath.value.id)
      loadList()
    }
  } catch (error: any) {
    toastError(error?.message || '删除章节失败')
  }
}

onMounted(loadList)
</script>

<style scoped>
.courses-page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0.5rem 0 2rem;
}

.cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1rem;
}

/* Loading skeleton */
.skeleton-card {
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-top: 2px solid var(--ink);
  border-radius: 4px;
  padding: 1.125rem;
  display: flex;
  align-items: center;
  gap: 0.875rem;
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
.skel-line.long  { width: 70%; }
.skel-line.short { width: 40%; }

/* Form */
.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem 1.25rem;
}
.form-group { display: flex; flex-direction: column; gap: 0.375rem; }
.form-group.full-width { grid-column: 1 / -1; }
.form-label {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--ink-mute);
}
.required { color: var(--vermillion); }
.form-input,
.form-select,
.form-textarea {
  padding: 0.5rem 0.75rem;
  font: inherit;
  font-size: 0.875rem;
  color: var(--ink);
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
  transition: all 160ms ease;
}
.form-textarea { resize: vertical; min-height: 5rem; line-height: 1.5; }
.form-input:focus,
.form-select:focus,
.form-textarea:focus {
  outline: none;
  border-color: var(--ink);
  box-shadow: 0 0 0 2px var(--ink-faint);
}
.form-input.input-error { border-color: var(--vermillion); }
.checkbox { margin-right: 0.375rem; vertical-align: middle; }

/* Icon picker */
.icon-picker {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 0.25rem;
}
.icon-option {
  padding: 0.375rem;
  font-size: 1.125rem;
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
  cursor: pointer;
  transition: all 160ms ease;
}
.icon-option:hover { border-color: var(--ink-mute); }
.icon-option.selected { background: var(--paper); border-color: var(--ink); box-shadow: 0 0 0 1px var(--ink); }

/* Chapters */
.chapters-panel { display: flex; flex-direction: column; gap: 1rem; }
.chapters-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--rule-soft);
}
.chapters-count { font-size: 0.875rem; color: var(--ink-mute); }
.chapters-toolbar { display: flex; gap: 0.5rem; }
.btn-tool {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.375rem 0.75rem;
  font: inherit;
  font-size: 0.75rem;
  color: var(--ink);
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
  cursor: pointer;
  transition: all 160ms ease;
}
.btn-tool svg { width: 13px; height: 13px; }
.btn-tool:hover { border-color: var(--ink); }
.btn-tool--primary { color: var(--paper); background: var(--ink); border-color: var(--ink); }
.btn-tool--primary:hover { background: var(--vermillion); border-color: var(--vermillion); }

.chapters-loading {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 2rem;
  color: var(--ink-mute);
}
.chapters-empty {
  padding: 2rem;
  text-align: center;
  color: var(--ink-mute);
  font-size: 0.875rem;
}
.spinner {
  width: 1rem;
  height: 1rem;
  border: 2px solid var(--rule-soft);
  border-top-color: var(--ink);
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.chapters-list { display: flex; flex-direction: column; gap: 0.5rem; }
.chapter-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.625rem 0.875rem;
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
}
.chapter-order {
  width: 1.75rem;
  height: 1.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--ink);
  color: var(--paper);
  font-family: 'Noto Serif SC', serif;
  font-size: 0.875rem;
  font-weight: 700;
  border-radius: 2px;
  flex-shrink: 0;
}
.chapter-info { flex: 1; display: flex; flex-direction: column; gap: 0.125rem; min-width: 0; }
.chapter-title { font-size: 0.875rem; font-weight: 600; color: var(--ink); }
.chapter-desc {
  font-size: 0.75rem;
  color: var(--ink-mute);
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
}
.chapter-meta { font-size: 0.75rem; color: var(--ink-mute); }
.chapter-actions { display: flex; gap: 0.25rem; }

/* Chapter view modal */
.chapter-view { display: flex; flex-direction: column; gap: 1rem; }
.chapter-view-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--rule-soft);
}
.chapter-view-type {
  display: inline-flex;
  align-items: center;
  padding: 0.25rem 0.625rem;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--paper);
  background: var(--ink);
  border-radius: 2px;
  text-transform: uppercase;
}
.chapter-view-type[data-type="video"]   { background: var(--indigo); }
.chapter-view-type[data-type="article"]  { background: var(--ink); }
.chapter-view-type[data-type="practice"] { background: var(--ochre); }
.chapter-view-type[data-type="external"] { background: var(--moss); }
.chapter-view-stat {
  display: inline-flex;
  align-items: center;
  padding: 0.25rem 0.625rem;
  font-size: 0.75rem;
  color: var(--ink-mute);
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-radius: 2px;
}
.chapter-view-stat.is-free { color: var(--moss); border-color: var(--moss); background: rgba(74, 124, 89, 0.06); }
.chapter-view-stat.is-paid { color: var(--vermillion); border-color: var(--vermillion); background: rgba(181, 32, 42, 0.06); }
.chapter-view-section { display: flex; flex-direction: column; gap: 0.5rem; }
.chapter-view-label {
  margin: 0;
  font-family: 'Noto Serif SC', serif;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--ink-mute);
  text-transform: uppercase;
  border-left: 2px solid var(--ink);
  padding-left: 0.5rem;
}
.chapter-view-desc {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.6;
  color: var(--ink);
  padding: 0.5rem 0.75rem;
  background: var(--paper-soft);
  border-radius: 3px;
}
.chapter-view-content {
  font-size: 0.875rem;
  line-height: 1.7;
  color: var(--ink);
  padding: 0.875rem 1rem;
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
  max-height: 400px;
  overflow-y: auto;
  white-space: pre-wrap;
  word-break: break-word;
}
.chapter-view-link {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.875rem;
  color: var(--indigo);
  word-break: break-all;
  padding: 0.5rem 0.75rem;
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
  text-decoration: none;
}
.chapter-view-link:hover { border-color: var(--indigo); background: rgba(60, 76, 113, 0.06); }
.chapter-view-link svg { width: 12px; height: 12px; flex-shrink: 0; }
.chapter-view-links { margin: 0; padding-left: 1.125rem; display: flex; flex-direction: column; gap: 0.25rem; }
.chapter-view-links a { font-size: 0.8125rem; color: var(--indigo); word-break: break-all; }
.chapter-view-empty {
  padding: 1rem;
  font-size: 0.8125rem;
  color: var(--ink-mute);
  text-align: center;
  background: var(--paper-soft);
  border: 1px dashed var(--rule-soft);
  border-radius: 3px;
}

.chapter-form {
  margin-top: 1rem;
  padding: 1rem;
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-top: 2px solid var(--ink);
  border-radius: 3px;
}
.chapter-form-title {
  margin: 0 0 0.75rem;
  font-family: 'Noto Serif SC', serif;
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--ink);
}
.chapter-form-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 0.75rem;
}

/* Import article */
.import-articles-panel { display: flex; flex-direction: column; gap: 0.75rem; }
.search-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.search-wrapper .search-icon {
  position: absolute;
  left: 0.75rem;
  width: 14px;
  height: 14px;
  color: var(--ink-mute);
  pointer-events: none;
}
.search-wrapper .search-input {
  flex: 1;
  padding: 0.5rem 0.75rem 0.5rem 2.25rem;
  font: inherit;
  font-size: 0.875rem;
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
}
.search-wrapper .search-input:focus {
  outline: none;
  border-color: var(--ink);
  box-shadow: 0 0 0 2px var(--ink-faint);
}
.articles-list { display: flex; flex-direction: column; gap: 0.375rem; max-height: 360px; overflow-y: auto; }
.article-item {
  display: flex;
  align-items: flex-start;
  gap: 0.625rem;
  padding: 0.625rem 0.875rem;
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
  cursor: pointer;
  transition: all 160ms ease;
}
.article-item:hover { border-color: var(--ink-mute); }
.article-item.selected { background: var(--paper); border-color: var(--ink); box-shadow: 0 0 0 1px var(--ink); }
.article-radio {
  width: 1rem;
  height: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--ink-mute);
  border-radius: 50%;
  margin-top: 0.125rem;
  flex-shrink: 0;
}
.article-item.selected .article-radio { border-color: var(--ink); }
.article-item.selected .radio-circle { background: var(--ink); transform: scale(0.5); }
.radio-circle { width: 100%; height: 100%; border-radius: 50%; }
.article-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.125rem; }
.article-title { font-size: 0.875rem; font-weight: 600; color: var(--ink); }
.article-summary { font-size: 0.75rem; color: var(--ink-mute); line-height: 1.4; }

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
.btn-submit:hover:not(:disabled) { background: var(--vermillion); border-color: var(--vermillion); }
.btn-submit:disabled { opacity: 0.5; cursor: not-allowed; }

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
.action-btn--star:hover    { color: var(--vermillion); border-color: var(--vermillion); }
.action-btn--featured     { color: var(--vermillion); }
.action-btn--featured:hover { background: rgba(181, 32, 42, 0.08); }
.action-btn--approve:hover { background: rgba(74, 124, 89, 0.1); border-color: var(--moss); color: var(--moss); }
.action-btn--warn:hover    { background: rgba(184, 134, 56, 0.1); border-color: var(--ochre); color: var(--ochre); }
.action-btn--danger:hover  { background: rgba(181, 32, 42, 0.08); border-color: var(--vermillion); color: var(--vermillion); }
</style>
