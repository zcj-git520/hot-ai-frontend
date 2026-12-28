<template>
  <section class="relations-editor" aria-label="关联编辑">
    <header class="rel-head">
      <div>
        <h2 class="rel-title">关 联 编 辑</h2>
        <p class="rel-subtitle">
          维护工具与职业、文章、路径章节、相关工具的关联；文章关联显示来源标签（ai / manual），AI 关联可点「确认」改为 manual。
        </p>
      </div>
      <div class="rel-head-actions">
        <button
          type="button"
          class="btn-save"
          :disabled="saving || loading"
          @click="saveRelations"
        >
          {{ saving ? '保存中…' : '保存关联' }}
        </button>
      </div>
    </header>

    <div v-if="loading" class="rel-loading">加载关联中…</div>

    <div v-else-if="loadError" class="rel-error">
      <p>{{ loadError }}</p>
      <button type="button" class="btn-mini" @click="loadRelations">重试</button>
    </div>

    <div v-else class="rel-sections">
      <!-- ==================== 职业 ==================== -->
      <section class="rel-card" data-section="professions">
        <h3 class="rel-card-title">适用职业</h3>

        <div v-if="relations.professions.length === 0" class="rel-empty">暂无关联职业</div>
        <div
          v-for="(row, idx) in relations.professions"
          :key="`prof-${row.profession_id}-${idx}`"
          class="rel-row"
          data-row="profession"
        >
          <div class="rel-row-main">
            <span class="rel-name">{{ row.profession_name || `职业 #${row.profession_id}` }}</span>
            <span class="rel-id">#{{ row.profession_id }}</span>
          </div>
          <div class="rel-row-fields">
            <label class="rel-field">
              <span>场景标签 scene_label</span>
              <input v-model="row.scene_label" type="text" class="rel-input" placeholder="如：概念图" />
            </label>
            <label class="rel-field rel-field--wide">
              <span>推荐理由 reason</span>
              <input v-model="row.reason" type="text" class="rel-input" placeholder="为什么适合这个职业" />
            </label>
            <label class="rel-field rel-field--num">
              <span>排序</span>
              <input v-model.number="row.sort_order" type="number" class="rel-input" />
            </label>
          </div>
          <button
            type="button"
            class="btn-mini btn-mini--danger"
            @click="relations.professions.splice(idx, 1)"
          >
            删除
          </button>
        </div>

        <div class="rel-add">
          <input
            v-model="professionKeyword"
            type="text"
            class="rel-input"
            placeholder="按关键词搜索职业（keyword）"
            @keyup.enter="loadProfessions"
          />
          <button type="button" class="btn-mini" :disabled="professionLoading" @click="loadProfessions">
            {{ professionLoading ? '搜索中…' : '搜索职业' }}
          </button>
          <select v-model="selectedProfessionId" class="rel-input" aria-label="选择职业">
            <option value="">选择职业…</option>
            <option v-for="p in availableProfessions" :key="p.id" :value="p.id">
              {{ p.name }}（#{{ p.id }}）
            </option>
          </select>
          <button type="button" class="btn-mini btn-mini--add" @click="addProfession">添加职业</button>
        </div>
      </section>

      <!-- ==================== 文章 ==================== -->
      <section class="rel-card" data-section="articles">
        <h3 class="rel-card-title">相关文章</h3>

        <div v-if="relations.articles.length === 0" class="rel-empty">暂无关联文章</div>
        <div
          v-for="(row, idx) in relations.articles"
          :key="`art-${row.article_id}`"
          class="rel-row"
          data-row="article"
          :data-article-id="row.article_id"
        >
          <div class="rel-row-main">
            <span class="rel-id">#{{ row.article_id }}</span>
            <span class="rel-name">{{ row.title || '（无标题）' }}</span>
            <span
              class="source-badge"
              :class="row.source === 'ai' ? 'source-badge--ai' : 'source-badge--manual'"
            >
              {{ row.source === 'ai' ? 'ai' : 'manual' }}
            </span>
            <span class="source-hint">{{ row.source === 'ai' ? 'AI 建议' : '人工确认' }}</span>
            <span class="rel-meta">score {{ row.score }}</span>
            <span class="rel-meta">{{ formatAdminDateTime(row.created_at) }}</span>
          </div>
          <div class="rel-row-actions">
            <button
              v-if="row.source === 'ai'"
              type="button"
              class="btn-mini btn-mini--confirm"
              :disabled="confirmingArticleId === row.article_id"
              @click="confirmArticleSource(row)"
            >
              {{ confirmingArticleId === row.article_id ? '确认中…' : '确认' }}
            </button>
            <button
              type="button"
              class="btn-mini btn-mini--danger"
              @click="relations.articles.splice(idx, 1)"
            >
              删除
            </button>
          </div>
        </div>

        <div class="rel-add">
          <input
            v-model="articleKeyword"
            type="text"
            class="rel-input"
            placeholder="按标题搜索文章"
            @keyup.enter="loadArticles"
          />
          <button type="button" class="btn-mini" :disabled="articleLoading" @click="loadArticles">
            {{ articleLoading ? '搜索中…' : '搜索文章' }}
          </button>
          <select v-model="selectedArticleId" class="rel-input" aria-label="选择文章">
            <option value="">选择文章…</option>
            <option v-for="a in availableArticles" :key="a.id" :value="a.id">
              #{{ a.id }} {{ a.title }}
            </option>
          </select>
          <button type="button" class="btn-mini btn-mini--add" @click="addArticle">添加文章</button>
        </div>
      </section>

      <!-- ==================== 路径 / 章节 ==================== -->
      <section class="rel-card" data-section="paths">
        <h3 class="rel-card-title">相关学习路径 / 章节</h3>

        <div v-if="relations.paths.length === 0" class="rel-empty">暂无关联学习路径</div>
        <div
          v-for="(row, idx) in relations.paths"
          :key="`path-${row.path_id}-${row.chapter_id}-${idx}`"
          class="rel-row"
          data-row="path"
        >
          <div class="rel-row-main">
            <span class="rel-name">{{ row.path_title || `路径 #${row.path_id}` }}</span>
            <span class="rel-chapter">
              {{ row.chapter_id === 0 ? '整条路径' : (row.chapter_title || `章节 #${row.chapter_id}`) }}
            </span>
            <span class="rel-id">path #{{ row.path_id }} / chapter {{ row.chapter_id }}</span>
          </div>
          <div class="rel-row-fields">
            <label class="rel-field rel-field--wide">
              <span>备注 note</span>
              <input v-model="row.note" type="text" class="rel-input" placeholder="例如：第 2 章会用到" />
            </label>
            <label class="rel-field rel-field--num">
              <span>排序</span>
              <input v-model.number="row.sort_order" type="number" class="rel-input" />
            </label>
          </div>
          <button
            type="button"
            class="btn-mini btn-mini--danger"
            @click="relations.paths.splice(idx, 1)"
          >
            删除
          </button>
        </div>

        <div class="rel-add rel-add--stack">
          <div class="rel-add-line">
            <input
              v-model="pathKeyword"
              type="text"
              class="rel-input"
              placeholder="按标题搜索学习路径"
              @keyup.enter="loadPaths"
            />
            <button type="button" class="btn-mini" @click="loadPaths">搜索路径</button>
            <select v-model="selectedPathId" class="rel-input" aria-label="选择学习路径">
              <option value="">选择路径…</option>
              <option v-for="p in pathOptions" :key="p.id" :value="p.id">
                {{ p.title }}（#{{ p.id }}）
              </option>
            </select>
          </div>
          <div class="rel-add-line">
            <select
              v-model="selectedChapterId"
              class="rel-input"
              aria-label="选择章节"
              :disabled="!selectedPathId || chapterLoading"
            >
              <option :value="0">整条路径（chapter_id=0）</option>
              <option v-for="ch in chapterOptions" :key="ch.id" :value="ch.id">
                {{ ch.title }}（#{{ ch.id }}）
              </option>
            </select>
            <button
              type="button"
              class="btn-mini btn-mini--add"
              :disabled="!selectedPathId"
              @click="addPathRelation"
            >
              添加路径章节
            </button>
          </div>
        </div>
      </section>

      <!-- ==================== 相关工具 ==================== -->
      <section class="rel-card" data-section="related-tools">
        <h3 class="rel-card-title">相关工具</h3>

        <div v-if="relations.related_tools.length === 0" class="rel-empty">暂无相关工具</div>
        <div
          v-for="(row, idx) in relations.related_tools"
          :key="`tool-${row.related_tool_id}-${idx}`"
          class="rel-row"
          data-row="related-tool"
        >
          <div class="rel-row-main">
            <span class="rel-icon">{{ row.icon || '·' }}</span>
            <span class="rel-name">{{ row.name || `工具 #${row.related_tool_id}` }}</span>
            <span class="rel-id">#{{ row.related_tool_id }} {{ row.slug }}</span>
          </div>
          <div class="rel-row-fields">
            <label class="rel-field">
              <span>关系类型 relation_type</span>
              <select v-model="row.relation_type" class="rel-input">
                <option v-for="opt in RELATION_TYPE_OPTIONS" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </option>
              </select>
            </label>
            <label class="rel-field rel-field--wide">
              <span>备注 note</span>
              <input v-model="row.note" type="text" class="rel-input" placeholder="例如：常搭配使用" />
            </label>
            <label class="rel-field rel-field--num">
              <span>排序</span>
              <input v-model.number="row.sort_order" type="number" class="rel-input" />
            </label>
          </div>
          <button
            type="button"
            class="btn-mini btn-mini--danger"
            @click="relations.related_tools.splice(idx, 1)"
          >
            删除
          </button>
        </div>

        <div class="rel-add">
          <input
            v-model="toolKeyword"
            type="text"
            class="rel-input"
            placeholder="按名称/描述搜索工具"
            @keyup.enter="loadRelatedToolOptions"
          />
          <button type="button" class="btn-mini" @click="loadRelatedToolOptions">搜索工具</button>
          <select v-model="selectedRelatedToolId" class="rel-input" aria-label="选择相关工具">
            <option value="">选择工具…</option>
            <option v-for="t in availableRelatedTools" :key="t.id" :value="t.id">
              {{ t.icon }} {{ t.name }}（#{{ t.id }}）
            </option>
          </select>
          <button type="button" class="btn-mini btn-mini--add" @click="addRelatedTool">添加相关工具</button>
        </div>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { adminApi, adminProfessionApi } from '~/app/lib/api'
import { useToast } from '~/composables/useToast'
import {
  RELATION_TYPE_OPTIONS,
  buildRelationsPayload,
  describeRelationsSaveError,
  formatAdminDateTime,
  nextSortOrder,
  normalizeRelations,
} from '~/app/lib/toolAdminState'
import type {
  ToolRelationArticle,
  ToolRelationsData,
} from '~/types/tool'

const props = defineProps<{
  toolId: number | string
}>()

const { toastSuccess, toastError } = useToast()

interface ProfessionOption { id: number; name: string }
interface ArticleOption { id: number; title: string }
interface PathOption { id: number; title: string }
interface ChapterOption { id: number; title: string; order_index: number }
interface ToolOption { id: number; name: string; slug: string; icon: string }

const relations = ref<ToolRelationsData>({
  professions: [],
  articles: [],
  paths: [],
  related_tools: [],
})
const loading = ref(true)
const saving = ref(false)
const loadError = ref('')
let initialized = false

// ---------------------------------------------------------------------------
// 加载 / 保存
// ---------------------------------------------------------------------------
const loadRelations = async () => {
  if (!initialized) loading.value = true
  loadError.value = ''
  try {
    const res: any = await adminApi.tool.getRelations(props.toolId)
    const payload =
      res && typeof res === 'object' && !Array.isArray(res) ? res : res?.data
    relations.value = normalizeRelations(payload)
    initialized = true
  } catch (error: any) {
    loadError.value =
      error?.code === 404 ? '工具不存在或已删除' : error?.message || '加载关联失败'
  } finally {
    loading.value = false
  }
}

const saveRelations = async () => {
  saving.value = true
  try {
    const payload = buildRelationsPayload(relations.value)
    await adminApi.tool.updateRelations(props.toolId, payload)
    toastSuccess('关联已保存')
    await loadRelations()
  } catch (error: any) {
    toastError(describeRelationsSaveError(error))
  } finally {
    saving.value = false
  }
}

// ---------------------------------------------------------------------------
// 职业
// ---------------------------------------------------------------------------
const professionKeyword = ref('')
const professionOptions = ref<ProfessionOption[]>([])
const selectedProfessionId = ref<number | ''>('')
const professionLoading = ref(false)

const loadProfessions = async () => {
  professionLoading.value = true
  try {
    const res: any = await adminProfessionApi.getList({
      page: 1,
      pageSize: 100,
      keyword: professionKeyword.value.trim() || undefined,
    })
    const list: any[] = Array.isArray(res?.professions)
      ? res.professions
      : Array.isArray(res?.list)
        ? res.list
        : Array.isArray(res)
          ? res
          : []
    professionOptions.value = list
      .map((p) => ({ id: Number(p?.id), name: String(p?.name ?? '') }))
      .filter((p) => p.id > 0)
  } catch {
    professionOptions.value = []
  } finally {
    professionLoading.value = false
  }
}

const availableProfessions = computed(() =>
  professionOptions.value.filter(
    (p) => !relations.value.professions.some((r) => r.profession_id === p.id)
  )
)

const addProfession = () => {
  const id = Number(selectedProfessionId.value)
  if (!id) return
  const p = professionOptions.value.find((item) => item.id === id)
  if (!p) return
  if (relations.value.professions.some((r) => r.profession_id === id)) return
  relations.value.professions.push({
    profession_id: p.id,
    profession_name: p.name,
    scene_label: '',
    reason: '',
    sort_order: nextSortOrder(relations.value.professions),
  })
  selectedProfessionId.value = ''
}

// ---------------------------------------------------------------------------
// 文章
// ---------------------------------------------------------------------------
const articleKeyword = ref('')
const articleOptions = ref<ArticleOption[]>([])
const selectedArticleId = ref<number | ''>('')
const articleLoading = ref(false)
const confirmingArticleId = ref<number | null>(null)

const loadArticles = async () => {
  articleLoading.value = true
  try {
    const res: any = await adminApi.article.getPendingArticles({
      page: 1,
      pageSize: 100,
      search: articleKeyword.value.trim() || undefined,
    })
    const list: any[] = Array.isArray(res?.list) ? res.list : Array.isArray(res) ? res : []
    articleOptions.value = list
      .map((a) => ({ id: Number(a?.id), title: String(a?.title ?? '') }))
      .filter((a) => a.id > 0)
  } catch {
    articleOptions.value = []
  } finally {
    articleLoading.value = false
  }
}

const availableArticles = computed(() =>
  articleOptions.value.filter(
    (a) => !relations.value.articles.some((r) => r.article_id === a.id)
  )
)

const addArticle = () => {
  const id = Number(selectedArticleId.value)
  if (!id) return
  const a = articleOptions.value.find((item) => item.id === id)
  if (!a) return
  if (relations.value.articles.some((r) => r.article_id === id)) return
  relations.value.articles.push({
    article_id: a.id,
    title: a.title,
    source: 'manual',
    score: 1,
    created_at: '',
  })
  selectedArticleId.value = ''
}

const confirmArticleSource = async (row: ToolRelationArticle) => {
  if (row.source !== 'ai') return
  confirmingArticleId.value = row.article_id
  try {
    await adminApi.tool.confirmArticleRelation(props.toolId, row.article_id)
    toastSuccess('已确认，来源已改为 manual')
    await loadRelations()
  } catch (error: any) {
    if (error?.code === 404) toastError('关联不存在（relation not found）')
    else toastError(error?.message || '确认失败')
  } finally {
    confirmingArticleId.value = null
  }
}

// ---------------------------------------------------------------------------
// 路径 / 章节
// ---------------------------------------------------------------------------
const pathKeyword = ref('')
const pathOptions = ref<PathOption[]>([])
const selectedPathId = ref<number | ''>('')
const chapterOptions = ref<ChapterOption[]>([])
const selectedChapterId = ref<number>(0)
const chapterLoading = ref(false)

const loadPaths = async () => {
  try {
    const res: any = await adminApi.learningPath.getList({
      page: 1,
      pageSize: 100,
      search: pathKeyword.value.trim() || undefined,
    })
    const list: any[] = Array.isArray(res?.list) ? res.list : Array.isArray(res) ? res : []
    pathOptions.value = list
      .map((p) => ({ id: Number(p?.id), title: String(p?.title ?? '') }))
      .filter((p) => p.id > 0)
  } catch {
    pathOptions.value = []
  }
}

const loadChapters = async (pathId: number | '') => {
  chapterOptions.value = []
  selectedChapterId.value = 0
  if (!pathId) return
  chapterLoading.value = true
  try {
    const res: any = await adminApi.chapter.getListByPath(Number(pathId))
    const list: any[] = Array.isArray(res)
      ? res
      : Array.isArray(res?.list)
        ? res.list
        : Array.isArray(res?.chapters)
          ? res.chapters
          : []
    chapterOptions.value = list
      .map((c) => ({
        id: Number(c?.id),
        title: String(c?.title ?? ''),
        order_index: Number(c?.order_index) || 0,
      }))
      .filter((c) => c.id > 0)
      .sort((a, b) => a.order_index - b.order_index)
  } catch {
    chapterOptions.value = []
  } finally {
    chapterLoading.value = false
  }
}

watch(selectedPathId, (value) => {
  void loadChapters(value)
})

const addPathRelation = () => {
  const pathId = Number(selectedPathId.value)
  if (!pathId) return
  const path = pathOptions.value.find((p) => p.id === pathId)
  if (!path) return
  const chapterId = Number(selectedChapterId.value) || 0
  if (
    relations.value.paths.some(
      (r) => r.path_id === pathId && r.chapter_id === chapterId
    )
  ) {
    return
  }
  const chapter = chapterOptions.value.find((c) => c.id === chapterId)
  relations.value.paths.push({
    path_id: pathId,
    path_title: path.title,
    chapter_id: chapterId,
    chapter_title: chapterId === 0 ? '' : chapter?.title || '',
    note: '',
    sort_order: nextSortOrder(relations.value.paths),
  })
}

// ---------------------------------------------------------------------------
// 相关工具
// ---------------------------------------------------------------------------
const toolKeyword = ref('')
const relatedToolOptions = ref<ToolOption[]>([])
const selectedRelatedToolId = ref<number | ''>('')

const loadRelatedToolOptions = async () => {
  try {
    const res: any = await adminApi.tool.getList({
      search: toolKeyword.value.trim(),
      pageSize: 100,
    })
    const list: any[] = Array.isArray(res?.list)
      ? res.list
      : Array.isArray(res?.data?.list)
        ? res.data.list
        : Array.isArray(res)
          ? res
          : []
    relatedToolOptions.value = list
      .filter((t) => Number(t?.id) !== Number(props.toolId))
      .map((t) => ({
        id: Number(t?.id),
        name: String(t?.name ?? ''),
        slug: String(t?.slug ?? ''),
        icon: String(t?.icon ?? ''),
      }))
      .filter((t) => t.id > 0)
  } catch {
    relatedToolOptions.value = []
  }
}

const availableRelatedTools = computed(() =>
  relatedToolOptions.value.filter(
    (t) => !relations.value.related_tools.some((r) => r.related_tool_id === t.id)
  )
)

const addRelatedTool = () => {
  const id = Number(selectedRelatedToolId.value)
  if (!id) return
  const t = relatedToolOptions.value.find((item) => item.id === id)
  if (!t) return
  if (relations.value.related_tools.some((r) => r.related_tool_id === id)) return
  relations.value.related_tools.push({
    related_tool_id: t.id,
    name: t.name,
    slug: t.slug,
    icon: t.icon,
    relation_type: 'related',
    note: '',
    sort_order: nextSortOrder(relations.value.related_tools),
  })
  selectedRelatedToolId.value = ''
}

// ---------------------------------------------------------------------------
// 初始化 / 切换工具
// ---------------------------------------------------------------------------
const loadAll = () => {
  void loadRelations()
  void loadProfessions()
  void loadArticles()
  void loadPaths()
  void loadRelatedToolOptions()
}

onMounted(loadAll)

watch(
  () => props.toolId,
  () => {
    initialized = false
    relations.value = { professions: [], articles: [], paths: [], related_tools: [] }
    loadAll()
  }
)
</script>

<style scoped>
.relations-editor {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}
.rel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}
.rel-title {
  margin: 0 0 0.375rem;
  font-family: 'Noto Serif SC', serif;
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--ink);
  letter-spacing: 0.08em;
}
.rel-subtitle {
  margin: 0;
  font-size: 0.8125rem;
  color: var(--ink-mute);
  line-height: 1.6;
}
.rel-loading,
.rel-error {
  padding: 2rem;
  text-align: center;
  font-size: 0.875rem;
  color: var(--ink-mute);
  background: var(--paper-soft);
  border: 1px dashed var(--rule-soft);
  border-radius: 4px;
}
.rel-sections {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}
.rel-card {
  padding: 1.125rem 1.25rem;
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-top: 2px solid var(--ink);
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.rel-card-title {
  margin: 0;
  font-family: 'Noto Serif SC', serif;
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--ink);
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--rule-soft);
}
.rel-empty {
  padding: 0.75rem 0;
  font-size: 0.8125rem;
  color: var(--ink-faint);
}
.rel-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  background: var(--paper);
  border: 1px solid var(--rule-faint);
  border-radius: 3px;
}
.rel-row-main {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  flex: 1 1 240px;
  min-width: 0;
}
.rel-row-fields {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.5rem;
  flex: 2 1 420px;
}
.rel-row-actions {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}
.rel-name {
  font-family: 'Noto Serif SC', serif;
  font-weight: 600;
  font-size: 0.875rem;
  color: var(--ink);
}
.rel-id {
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 0.6875rem;
  color: var(--ink-faint);
}
.rel-meta {
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 0.6875rem;
  color: var(--ink-mute);
}
.rel-chapter {
  font-size: 0.8125rem;
  color: var(--ink-soft);
  padding: 0.125rem 0.5rem;
  border: 1px dashed var(--rule-soft);
  border-radius: 2px;
}
.rel-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border: 1px solid var(--ink);
  font-size: 1rem;
}
.rel-field {
  display: flex;
  flex-direction: column;
  gap: 0.1875rem;
  font-size: 0.6875rem;
  color: var(--ink-mute);
  flex: 1 1 140px;
  min-width: 0;
}
.rel-field--wide { flex: 2 1 200px; }
.rel-field--num { flex: 0 0 5rem; }
.rel-input {
  width: 100%;
  padding: 0.375rem 0.5rem;
  font: inherit;
  font-size: 0.8125rem;
  color: var(--ink);
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-radius: 2px;
  box-sizing: border-box;
  min-width: 0;
}
.rel-input:focus {
  outline: none;
  border-color: var(--ink);
  box-shadow: 0 0 0 2px var(--ink-faint);
}
.rel-add {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding-top: 0.75rem;
  border-top: 1px dashed var(--rule-faint);
}
.rel-add--stack {
  flex-direction: column;
  align-items: stretch;
}
.rel-add-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.rel-add .rel-input { flex: 1 1 180px; }

.source-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.125rem 0.5rem;
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  border: 1px solid currentColor;
  border-radius: 2px;
}
.source-badge--ai {
  color: var(--ochre);
  background: rgba(168, 115, 38, 0.08);
}
.source-badge--manual {
  color: var(--moss);
  background: rgba(63, 93, 58, 0.08);
}
.source-hint {
  font-size: 0.6875rem;
  color: var(--ink-mute);
}

.btn-save {
  padding: 0.5rem 1.125rem;
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--paper);
  background: var(--ink);
  border: 1px solid var(--ink);
  border-radius: 3px;
  cursor: pointer;
  transition: all 160ms ease;
}
.btn-save:hover:not(:disabled) {
  background: var(--vermillion);
  border-color: var(--vermillion);
}
.btn-save:disabled { opacity: 0.45; cursor: not-allowed; }

.btn-mini {
  padding: 0.375rem 0.75rem;
  font: inherit;
  font-size: 0.75rem;
  color: var(--ink-soft);
  background: var(--paper);
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
  cursor: pointer;
  white-space: nowrap;
  transition: all 160ms ease;
}
.btn-mini:hover:not(:disabled) { border-color: var(--ink); color: var(--ink); }
.btn-mini:disabled { opacity: 0.45; cursor: not-allowed; }
.btn-mini--add {
  color: var(--paper);
  background: var(--ink);
  border-color: var(--ink);
}
.btn-mini--add:hover:not(:disabled) { background: var(--vermillion); border-color: var(--vermillion); color: var(--paper); }
.btn-mini--danger { color: var(--vermillion); border-color: rgba(181, 32, 42, 0.35); }
.btn-mini--danger:hover:not(:disabled) { border-color: var(--vermillion); color: var(--vermillion); }
.btn-mini--confirm { color: var(--moss); border-color: var(--moss); font-weight: 600; }
.btn-mini--confirm:hover:not(:disabled) { background: var(--moss); color: var(--paper); border-color: var(--moss); }
</style>
