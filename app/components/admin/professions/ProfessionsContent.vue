<template>
  <div class="professions-page">
    <AdminPageHeader
      seal="职"
      kicker="编 辑 台 · PROFESSIONS"
      title="职 业 管 理"
      subtitle="管理职业档案、风险评估与 AI 影响评级"
    >
      <template #actions>
        <AdminCreateButton label="新 建 档 案" @click="openCreateModal" />
      </template>
    </AdminPageHeader>

    <AdminStatsGrid
      :items="[
        { label: '全部职业',  value: totalCount,         icon: '全', accent: 'ink',         active: !filterRiskLevel },
        { label: '低风险',    value: lowRiskCount,       icon: '低', accent: 'moss',        active: filterRiskLevel === 'low' },
        { label: '中风险',    value: mediumRiskCount,    icon: '中', accent: 'ochre',       active: filterRiskLevel === 'medium' },
        { label: '高风险',    value: highRiskCount,      icon: '高', accent: 'vermillion',  active: filterRiskLevel === 'high' },
      ]"
      @click="onStatClick"
    />

    <AdminFilters
      v-model:searchValue="searchQuery"
      search-placeholder="搜索职业名称…"
      :has-active-filters="!!(filterDifficulty || filterRiskLevel || searchQuery)"
      @search="handleSearch"
      @clear="clearFilters"
    >
      <template #filters>
        <select v-model="filterDifficulty" @change="handleSearch">
          <option value="">全部难度</option>
          <option value="入门">入门</option>
          <option value="初级">初级</option>
          <option value="中级">中级</option>
          <option value="高级">高级</option>
          <option value="专家">专家</option>
        </select>
        <select v-model="filterRiskLevel" @change="handleSearch">
          <option value="">全部风险</option>
          <option value="low">低风险</option>
          <option value="medium">中风险</option>
          <option value="high">高风险</option>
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

    <!-- Empty -->
    <AdminEmptyState
      v-else-if="list.length === 0"
      title="暂无职业"
      hint="还没有收录任何职业档案"
      :show-action="true"
      action-label="新 建 档 案"
      @action="openCreateModal"
    />

    <!-- Cards grid -->
    <div v-else class="cards-grid">
      <AdminDataCard
        v-for="(profession, index) in list"
        :key="profession.id"
        :seal="riskSeal(profession.risk_level)"
        :seal-color="riskColor(profession.risk_level)"
        :title="profession.name"
        :description="profession.description || '暂无描述'"
        :badges="[
          { text: getRiskLevelText(profession.risk_level), tone: riskTone(profession.risk_level) },
          { text: profession.difficulty || '未分类', tone: 'mute' },
        ]"
        :meta="[
          { icon: '⚡', text: 'AI 影响：' + (profession.ai_impact || '未知') },
        ]"
        :footer="formatDate(profession.created_at)"
        :style="{ animationDelay: `${index * 40}ms` }"
      >
        <template #actions>
          <button class="action-btn" title="查看" @click="openDetailsModal(profession)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
          <button class="action-btn" title="编辑" @click="openEditModal(profession)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="action-btn action-btn--danger" title="删除" @click="openDeleteConfirm(profession)">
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
    <UiAdminModal v-model="showFormModal" :title="isEditing ? '编辑职业' : '新建职业'" size="lg" theme="paper">
      <div v-if="formLoading" class="modal-loading">
        <div class="spinner" />
        <span>加载中…</span>
      </div>
      <div v-else class="profession-form">
        <div class="form-section">
          <h4 class="form-section-title">基本档案</h4>
          <div class="form-grid">
            <div class="form-item">
              <label class="form-label">职业名称 *</label>
              <input v-model="formData.name" type="text" class="form-input" placeholder="请输入职业名称" />
            </div>
            <div class="form-item">
              <label class="form-label">难度等级 *</label>
              <select v-model="formData.difficulty" class="form-select">
                <option value="">请选择难度</option>
                <option value="入门">入门</option>
                <option value="初级">初级</option>
                <option value="中级">中级</option>
                <option value="高级">高级</option>
                <option value="专家">专家</option>
              </select>
            </div>
          </div>
          <div class="form-item">
            <label class="form-label">职业描述 *</label>
            <textarea v-model="formData.description" class="form-textarea" placeholder="请输入职业描述…" rows="3" />
          </div>
        </div>

        <div class="form-section">
          <h4 class="form-section-title">风险评估</h4>
          <div class="form-grid">
            <div class="form-item">
              <label class="form-label">风险等级 *</label>
              <select v-model="formData.risk_level" class="form-select">
                <option value="">请选择风险等级</option>
                <option value="low">低风险</option>
                <option value="medium">中风险</option>
                <option value="high">高风险</option>
              </select>
            </div>
            <div class="form-item">
              <label class="form-label">AI 影响程度 *</label>
              <select v-model="formData.ai_impact" class="form-select">
                <option value="">请选择 AI 影响</option>
                <option value="极低">极低</option>
                <option value="低">低</option>
                <option value="中等">中等</option>
                <option value="高">高</option>
                <option value="极高">极高</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <button class="btn-cancel" @click="showFormModal = false">取消</button>
        <button class="btn-submit" @click="handleSubmit">
          {{ isEditing ? '保存修改' : '创建职业' }}
        </button>
      </template>
    </UiAdminModal>

    <!-- Details Modal -->
    <UiAdminModal v-model="showDetailsModal" :title="`职业详情 · ${currentProfession?.name || ''}`" size="lg" theme="paper">
      <div v-if="detailsLoading" class="modal-loading">
        <div class="spinner" />
        <span>加载中…</span>
      </div>
      <div v-else-if="currentProfession" class="profession-details">
        <div class="detail-section">
          <h4 class="detail-title">基本档案</h4>
          <div class="detail-grid">
            <div class="detail-item">
              <span class="detail-label">职业名称</span>
              <span class="detail-value">{{ currentProfession.name }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">难度等级</span>
              <span class="detail-value">{{ currentProfession.difficulty || '未分类' }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">AI 影响</span>
              <span class="detail-value">{{ currentProfession.ai_impact || '未知' }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">风险等级</span>
              <span class="detail-value badge-inline" :class="riskTone(currentProfession.risk_level)">
                {{ getRiskLevelText(currentProfession.risk_level) }}
              </span>
            </div>
            <div class="detail-item">
              <span class="detail-label">创建时间</span>
              <span class="detail-value">{{ formatDate(currentProfession.created_at) }}</span>
            </div>
          </div>
        </div>
        <div class="detail-section">
          <h4 class="detail-title">职业描述</h4>
          <p class="detail-description">{{ currentProfession.description || '暂无描述' }}</p>
        </div>
      </div>
      <template #footer>
        <button class="btn-cancel" @click="showDetailsModal = false">关闭</button>
        <button class="btn-submit" @click="openEditModal(currentProfession!); showDetailsModal = false">编辑</button>
      </template>
    </UiAdminModal>

    <UiAdminConfirmDialog
      v-model="showDeleteConfirm"
      title="删除职业"
      :message="`确定要删除职业「${deletingProfession?.name}」吗？此操作不可撤销。`"
      confirm-text="删除"
      theme="paper"
      @confirm="handleDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { adminProfessionApi } from '~/app/lib/api'

const { toastSuccess, toastError } = useToast()

// Types
interface ProfessionListItem {
  id: number
  name: string
  description: string
  difficulty: string
  risk_level: 'low' | 'medium' | 'high'
  ai_impact: string
  created_at: string
}

interface ProfessionFormData {
  name: string
  description: string
  difficulty: string
  risk_level: 'low' | 'medium' | 'high' | ''
  ai_impact: string
}

// Mock data for demo
const mockProfessions: ProfessionListItem[] = [
  { id: 1, name: '数据分析师', description: '负责收集、处理和分析数据，为业务决策提供支持。需要掌握 SQL、Python、数据可视化等技能。', difficulty: '中级', risk_level: 'low', ai_impact: '高', created_at: '2026-05-20T10:30:00Z' },
  { id: 2, name: '机器学习工程师', description: '开发和部署机器学习模型，解决复杂的业务问题。需要扎实的数学基础和编程能力。', difficulty: '高级', risk_level: 'medium', ai_impact: '极高', created_at: '2026-05-18T09:00:00Z' },
  { id: 3, name: '前端开发工程师', description: '开发用户界面，实现交互效果。需要掌握 HTML、CSS、JavaScript 以及主流框架。', difficulty: '初级', risk_level: 'low', ai_impact: '中等', created_at: '2026-05-22T14:30:00Z' },
  { id: 4, name: '传统客服代表', description: '处理客户咨询和投诉，提供优质服务支持。', difficulty: '入门', risk_level: 'high', ai_impact: '极高', created_at: '2026-05-15T11:00:00Z' },
  { id: 5, name: '内容审核员', description: '审核用户生成内容，确保符合平台规范。', difficulty: '入门', risk_level: 'high', ai_impact: '极高', created_at: '2026-05-19T16:45:00Z' },
  { id: 6, name: 'AI 产品经理', description: '负责人工智能产品的规划、设计和迭代，需要深入理解 AI 技术及其应用场景。', difficulty: '高级', risk_level: 'low', ai_impact: '高', created_at: '2026-05-21T08:15:00Z' },
]

// List state
const list = ref<ProfessionListItem[]>([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = 12
const totalCount = ref(0)
const totalPages = ref(1)

// Stats
const lowRiskCount = computed(() => list.value.filter(i => i.risk_level === 'low').length)
const mediumRiskCount = computed(() => list.value.filter(i => i.risk_level === 'medium').length)
const highRiskCount = computed(() => list.value.filter(i => i.risk_level === 'high').length)

// Filters
const searchQuery = ref('')
const filterDifficulty = ref('')
const filterRiskLevel = ref('')

// Form modal
const showFormModal = ref(false)
const isEditing = ref(false)
const formLoading = ref(false)
const formData = ref<ProfessionFormData>({ name: '', description: '', difficulty: '', risk_level: '', ai_impact: '' })
const editingId = ref<number | null>(null)

// Details modal
const showDetailsModal = ref(false)
const currentProfession = ref<ProfessionListItem | null>(null)
const detailsLoading = ref(false)

// Delete confirm
const showDeleteConfirm = ref(false)
const deletingProfession = ref<ProfessionListItem | null>(null)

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
const getRiskLevelText = (level: string) => {
  const map: Record<string, string> = { low: '低风险', medium: '中风险', high: '高风险' }
  return map[level] || level
}

const riskSeal = (level: string) => ({ low: '低', medium: '中', high: '高' } as Record<string, string>)[level] || '·'
const riskColor = (level: string): 'moss' | 'ochre' | 'vermillion' =>
  ({ low: 'moss', medium: 'ochre', high: 'vermillion' } as const)[level] || 'ochre'
const riskTone = (level: string): 'moss' | 'ochre' | 'vermillion' =>
  ({ low: 'moss', medium: 'ochre', high: 'vermillion' } as const)[level] || 'ochre'

const formatDate = (dateStr: string) => {
  if (!dateStr) return '—'
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
}

// Load list
const loadList = async () => {
  loading.value = true
  try {
    const riskLevelMap: Record<string, string> = { low: 'low', medium: 'medium', high: 'high' }
    const response = await adminProfessionApi.getList({
      page: currentPage.value,
      pageSize,
      risk_level: filterRiskLevel.value ? riskLevelMap[filterRiskLevel.value] : undefined,
      search: searchQuery.value || undefined,
    })
    const result = (response as any) || {}

    if (result?.professions && Array.isArray(result.professions)) {
      list.value = result.professions.map((p: any) => ({
        id: p.id,
        name: p.name,
        description: p.description || '',
        difficulty: '中级',
        risk_level: p.risk_level || 'medium',
        ai_impact: p.risk_level === 'low' ? '低' : p.risk_level === 'medium' ? '中' : '高',
        created_at: p.created_at || p.published_at || new Date().toISOString(),
      }))
      totalCount.value = result.total || list.value.length
      totalPages.value = result.total_pages || 1
    } else {
      list.value = [...mockProfessions]
    }
  } catch (error: any) {
    console.error('[ProfessionsContent] Error loading list:', error)
    list.value = [...mockProfessions]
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
  filterRiskLevel.value = ''
  handleSearch()
}

const onStatClick = (idx: number) => {
  // 0=all, 1=low, 2=medium, 3=high
  const map = ['', 'low', 'medium', 'high']
  filterRiskLevel.value = filterRiskLevel.value === map[idx] ? '' : map[idx]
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

const openCreateModal = () => {
  isEditing.value = false
  editingId.value = null
  formData.value = { name: '', description: '', difficulty: '', risk_level: '', ai_impact: '' }
  showFormModal.value = true
}

const openEditModal = (profession: ProfessionListItem) => {
  isEditing.value = true
  editingId.value = profession.id
  formData.value = {
    name: profession.name,
    description: profession.description,
    difficulty: profession.difficulty,
    risk_level: profession.risk_level,
    ai_impact: profession.ai_impact,
  }
  showFormModal.value = true
}

const handleSubmit = async () => {
  if (!formData.value.name.trim()) { toastError('请输入职业名称'); return }
  if (!formData.value.description.trim()) { toastError('请输入职业描述'); return }
  if (!formData.value.difficulty) { toastError('请选择难度等级'); return }
  if (!formData.value.risk_level) { toastError('请选择风险等级'); return }
  if (!formData.value.ai_impact) { toastError('请选择 AI 影响程度'); return }

  const riskScoreMap: Record<string, number> = { '极低': 10, '低': 30, '中等': 55, '高': 70, '极高': 90 }
  const riskLevelMap: Record<string, string> = { '低': 'low', '中': 'medium', '高': 'high' }
  const generateSlug = (name: string) =>
    name.toLowerCase().replace(/[^a-z0-9一-龥]+/g, '-').replace(/^-+|-+$/g, '')

  try {
    const submitData = {
      name: formData.value.name,
      slug: generateSlug(formData.value.name),
      icon: '💼',
      description: formData.value.description || '',
      category_id: 1,
      risk_level: riskLevelMap[formData.value.ai_impact] || formData.value.risk_level,
      risk_score: riskScoreMap[formData.value.ai_impact] || 50,
      sort_order: 0,
      status: 1,
    }
    if (isEditing.value && editingId.value) {
      await adminProfessionApi.update(editingId.value, submitData)
      toastSuccess('职业信息已更新')
    } else {
      await adminProfessionApi.create(submitData)
      toastSuccess('职业已创建')
    }
    showFormModal.value = false
    loadList()
  } catch (error: any) {
    console.error('[ProfessionsContent] Submit error:', error)
    toastError(error?.message || '操作失败')
  }
}

const openDetailsModal = async (profession: ProfessionListItem) => {
  currentProfession.value = profession
  showDetailsModal.value = true
  detailsLoading.value = true
  try {
    const response = await adminProfessionApi.getById(profession.id)
    const result = (response as any)?.data || response
    if (result) currentProfession.value = { ...profession, ...result }
  } catch (error: any) {
    console.error('[ProfessionsContent] Error loading details:', error)
  } finally {
    detailsLoading.value = false
  }
}

const openDeleteConfirm = (profession: ProfessionListItem) => {
  deletingProfession.value = profession
  showDeleteConfirm.value = true
}

const handleDelete = async () => {
  if (!deletingProfession.value) return
  try {
    await adminProfessionApi.delete(deletingProfession.value.id)
    toastSuccess('职业已删除')
    showDeleteConfirm.value = false
    deletingProfession.value = null
    loadList()
  } catch (error: any) {
    console.error('[ProfessionsContent] Delete error:', error)
    toastError(error?.message || '删除失败')
  }
}

onMounted(loadList)
</script>

<style scoped>
.professions-page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0.5rem 0 2rem;
}

.cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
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
  flex-direction: column;
  gap: 0.625rem;
}
.skel-seal {
  width: 2.75rem;
  height: 2.75rem;
  background: var(--rule-faint);
  border-radius: 2px;
}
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

.profession-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.form-section {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.form-section-title {
  margin: 0 0 0.25rem;
  font-family: 'Noto Serif SC', serif;
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--ink);
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--rule-soft);
}
.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}
.form-item {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}
.form-label {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--ink-mute);
}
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

.profession-details {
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
.badge-inline.moss       { color: var(--moss); }
.badge-inline.ochre      { color: var(--ochre); }
.badge-inline.vermillion { color: var(--vermillion); }
.detail-description {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.6;
  color: var(--ink-soft);
}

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
.action-btn--danger:hover { background: rgba(181, 32, 42, 0.08); border-color: var(--vermillion); color: var(--vermillion); }
</style>