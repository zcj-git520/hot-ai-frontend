<template>
  <div class="tool-edit-page">
    <nav class="crumb">
      <NuxtLink to="/admin/tools" class="back-link">← 返回工具列表</NuxtLink>
    </nav>

    <div v-if="loading" class="state-box">加载中…</div>

    <div v-else-if="loadError" class="state-box state-box--error">
      <p class="state-msg">{{ loadError }}</p>
      <div class="state-actions">
        <button type="button" class="btn-ink" @click="loadDetail()">重试</button>
        <NuxtLink to="/admin/tools" class="btn-ghost">返回列表</NuxtLink>
      </div>
    </div>

    <template v-else-if="tool">
      <AdminPageHeader
        seal="具"
        kicker="编 辑 台 · TOOL DOSSIER"
        :title="tool.name || `工具 #${tool.id}`"
        :subtitle="`${tool.slug} · ${tool.category_name || '未分类'} · ${reviewStatusLabel(tool.review_status)}`"
      >
        <template #actions>
          <button type="button" class="btn-ghost" @click="handleToggleOnline">
            {{ tool.is_online === false ? '上线' : '下线' }}
          </button>
          <button type="button" class="btn-ghost" @click="openRejectModal">拒绝</button>
          <button type="button" class="btn-ghost" @click="openRevisionModal">退回修改</button>
          <button type="button" class="btn-approve" @click="handleApprove">通过</button>
          <button type="button" class="btn-danger" @click="showDeleteConfirm = true">删除工具</button>
        </template>
      </AdminPageHeader>

      <!-- ==================== 工具详情 ==================== -->
      <section class="panel">
        <h2 class="panel-title">工具详情</h2>

        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">工具名称 name</span>
            <span class="detail-value">{{ tool.name || '—' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Slug</span>
            <span class="detail-value mono">{{ tool.slug || '—' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">图标 icon</span>
            <span class="detail-value">{{ tool.icon || '—' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">分类 category_name</span>
            <span class="detail-value">{{ tool.category_name || '未分类' }}（category_id: {{ tool.category_id }}）</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">价格模式 pricing_model</span>
            <span class="detail-value">{{ pricingLabel(tool.pricing_model) }}（{{ tool.pricing_model || '—' }}）</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">难度 difficulty</span>
            <span class="detail-value">{{ difficultyLabel(tool.difficulty) }}（{{ tool.difficulty || '—' }}）</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">热门序位 hot_rank</span>
            <span class="detail-value">{{ tool.hot_rank ?? 0 }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">状态 status</span>
            <span class="detail-value">{{ tool.status }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">上线状态 is_online</span>
            <span class="detail-value">{{ tool.is_online === false ? '已下线' : '已上线' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">提交者 submitted_by</span>
            <span class="detail-value">{{ tool.submitted_by || '未知' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">审核状态 review_status</span>
            <span class="detail-value badge-inline" :class="reviewStatusTone(tool.review_status)">
              {{ reviewStatusLabel(tool.review_status) }}
            </span>
          </div>
          <div class="detail-item">
            <span class="detail-label">提交时间 submitted_at</span>
            <span class="detail-value">{{ formatAdminDateTime(tool.submitted_at) }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">创建时间 created_at</span>
            <span class="detail-value">{{ formatAdminDateTime(tool.created_at) }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">更新时间 updated_at</span>
            <span class="detail-value">{{ formatAdminDateTime(tool.updated_at) }}</span>
          </div>
        </div>

        <!-- 评分区：P0 固定「暂无评测」（A2-07），不展示 rating / review_count 假数 -->
        <div class="detail-block">
          <span class="detail-label">评分</span>
          <div class="rating-box">暂无评测</div>
        </div>

        <div class="detail-block">
          <span class="detail-label">工具描述 description</span>
          <p class="detail-text">{{ tool.description || '—' }}</p>
        </div>

        <div class="detail-block">
          <span class="detail-label">链接</span>
          <p class="detail-text">
            <template v-if="tool.official_url">
              官网 official_url：
              <a :href="tool.official_url" target="_blank" rel="noopener noreferrer" class="detail-link">{{ tool.official_url }}</a>
            </template>
            <span v-else>官网 official_url：—</span>
          </p>
          <p class="detail-text">
            <template v-if="tool.documentation_url">
              文档 documentation_url：
              <a :href="tool.documentation_url" target="_blank" rel="noopener noreferrer" class="detail-link">{{ tool.documentation_url }}</a>
            </template>
            <span v-else>文档 documentation_url：—</span>
          </p>
        </div>

        <div class="detail-block">
          <span class="detail-label">价格 pricing / pricing_description</span>
          <p class="detail-text mono">{{ tool.pricing || '—' }}</p>
          <p class="detail-text">{{ tool.pricing_description || '—' }}</p>
        </div>

        <div class="detail-block">
          <span class="detail-label">使用场景 use_cases</span>
          <p class="detail-text">{{ (tool.use_cases || []).join(' / ') || '—' }}</p>
        </div>

        <div class="detail-block">
          <span class="detail-label">标签 tags（名称） / tag_slugs（slug）</span>
          <p class="detail-text">{{ (tool.tags || []).join(' / ') || '—' }}</p>
          <p class="detail-text mono">{{ (tool.tag_slugs || []).join(' / ') || '—' }}</p>
        </div>

        <div class="detail-block">
          <span class="detail-label">别名 aliases</span>
          <p class="detail-text">{{ (tool.aliases || []).join(' / ') || '—' }}</p>
        </div>

        <div class="detail-block">
          <span class="detail-label">拒绝原因 / 退回原因 revision_reason</span>
          <p class="detail-text" :class="{ 'detail-text--warn': !!tool.revision_reason }">
            {{ tool.revision_reason || '—' }}
          </p>
        </div>
      </section>

      <!-- ==================== 审核历史 ==================== -->
      <section class="panel">
        <h2 class="panel-title">审核历史 reviews</h2>
        <div v-if="reviews.length > 0" class="review-history">
          <div v-for="record in reviews" :key="record.id" class="review-item">
            <span class="review-action">{{ reviewActionLabel(record.action) }}</span>
            <span class="review-time">{{ formatAdminDateTime(record.created_at) }}</span>
            <span class="review-admin">管理员：{{ record.admin_id || '—' }}</span>
            <span v-if="record.reason" class="review-reason">原因：{{ record.reason }}</span>
          </div>
        </div>
        <p v-else class="detail-text">暂无审核记录</p>
      </section>

      <!-- ==================== 编辑表单 ==================== -->
      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title panel-title--flush">编辑工具</h2>
          <div class="panel-actions">
            <button type="button" class="btn-ghost" :disabled="saving" @click="resetForm">重置</button>
            <button type="button" class="btn-ink" :disabled="saving" @click="handleSave">
              {{ saving ? '保存中…' : '保存' }}
            </button>
          </div>
        </div>
        <ToolForm :form="form" :categories="categories" :tag-options="tagOptions" />
      </section>

      <!-- ==================== 关联编辑 ==================== -->
      <ToolRelationsEditor :tool-id="tool.id" />
    </template>

    <!-- 拒绝弹窗 -->
    <UiAdminModal v-model="showRejectModal" title="拒绝工具" size="md" theme="paper">
      <div class="reason-form">
        <p class="reason-desc">请输入拒绝原因，以便提交者了解需要修改的内容：</p>
        <textarea v-model="rejectReason" class="form-textarea" placeholder="请输入拒绝原因…" rows="4" />
      </div>
      <template #footer>
        <button class="btn-ghost" @click="showRejectModal = false; rejectReason = ''">取消</button>
        <button class="btn-reject" :disabled="!rejectReason.trim()" @click="handleReject">确认拒绝</button>
      </template>
    </UiAdminModal>

    <!-- 退回修改弹窗 -->
    <UiAdminModal v-model="showRevisionModal" title="退回修改" size="md" theme="paper">
      <div class="reason-form">
        <p class="reason-desc">请输入需要修改的内容：</p>
        <textarea v-model="revisionReason" class="form-textarea" placeholder="请输入修改要求…" rows="4" />
      </div>
      <template #footer>
        <button class="btn-ghost" @click="showRevisionModal = false; revisionReason = ''">取消</button>
        <button class="btn-revision" :disabled="!revisionReason.trim()" @click="handleRequestRevision">发送修改要求</button>
      </template>
    </UiAdminModal>

    <UiAdminConfirmDialog
      v-model="showDeleteConfirm"
      title="删除工具"
      :message="`确定要删除工具「${tool?.name || ''}」吗？删除后前台不再展示。`"
      confirm-text="删除"
      theme="paper"
      @confirm="handleDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { adminApi, toolApi } from '~/app/lib/api'
import { useToast } from '~/composables/useToast'
import ToolForm from '~/app/components/admin/tools/ToolForm.vue'
import ToolRelationsEditor from '~/app/components/admin/tools/ToolRelationsEditor.vue'
import { DIFFICULTY_LABEL, PRICING_LABEL, deriveTagOptions, type TagOption } from '~/app/lib/toolListState'
import {
  describeToolSaveError,
  emptyToolFormState,
  formatAdminDateTime,
  formStateToPayload,
  isValidPricingJson,
  reviewActionLabel,
  reviewStatusLabel,
  reviewStatusTone,
  toolToFormState,
  type ToolFormState,
} from '~/app/lib/toolAdminState'
import type { AdminTool, ToolCategory, ToolReviewRecord } from '~/types/tool'

definePageMeta({
  layout: 'admin',
  middleware: 'admin-auth',
})

const route = useRoute()
const { toastSuccess, toastError } = useToast()

const toolId = computed(() => String(route.params.id ?? ''))

const loading = ref(true)
const loadError = ref('')
const tool = ref<AdminTool | null>(null)
const reviews = ref<ToolReviewRecord[]>([])
const form = ref<ToolFormState>(emptyToolFormState())
const categories = ref<ToolCategory[]>([])
const tagOptions = ref<TagOption[]>([])

const saving = ref(false)
const showRejectModal = ref(false)
const rejectReason = ref('')
const showRevisionModal = ref(false)
const revisionReason = ref('')
const showDeleteConfirm = ref(false)

const pricingLabel = (model?: string) =>
  (model && (PRICING_LABEL as Record<string, string>)[model]) || model || '—'
const difficultyLabel = (diff?: string) =>
  (diff && (DIFFICULTY_LABEL as Record<string, string>)[diff]) || diff || '—'

const loadDetail = async (silent = false) => {
  if (!silent) loading.value = true
  loadError.value = ''
  try {
    const res: any = await adminApi.tool.getToolDetail(toolId.value)
    const detail = res?.tool ?? (res && typeof res === 'object' && 'id' in res ? res : null)
    if (!detail) {
      tool.value = null
      reviews.value = []
      loadError.value = '工具不存在或已删除'
      return
    }
    tool.value = detail as AdminTool
    reviews.value = Array.isArray(res?.reviews) ? res.reviews : []
    form.value = toolToFormState(tool.value)
  } catch (error: any) {
    if (!silent) tool.value = null
    loadError.value =
      error?.code === 404
        ? '工具不存在或已删除（404）'
        : error?.message || '加载工具详情失败'
  } finally {
    if (!silent) loading.value = false
  }
}

const loadFormOptions = async () => {
  try {
    const res: any = await toolApi.getCategories()
    const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : []
    categories.value = list
  } catch {
    categories.value = []
  }
  try {
    const res: any = await toolApi.getList({ page: 1, pageSize: 50 })
    const payload =
      res && typeof res === 'object' && !Array.isArray(res) && 'list' in res ? res : res?.data
    const list = Array.isArray(payload?.list) ? payload.list : []
    tagOptions.value = deriveTagOptions(list)
  } catch {
    tagOptions.value = []
  }
}

const resetForm = () => {
  form.value = toolToFormState(tool.value)
}

const handleSave = async () => {
  if (!tool.value) return
  if (!form.value.name.trim() || !form.value.slug.trim()) {
    toastError('工具名称和 slug 不能为空')
    return
  }
  if (!isValidPricingJson(form.value.pricing)) {
    toastError('价格明细 pricing 不是合法 JSON')
    return
  }
  saving.value = true
  try {
    const payload = formStateToPayload(form.value)
    await adminApi.tool.updateTool(tool.value.id, payload)
    toastSuccess('已保存')
    await loadDetail(true)
  } catch (error: any) {
    toastError(describeToolSaveError(error))
  } finally {
    saving.value = false
  }
}

const handleApprove = async () => {
  if (!tool.value) return
  try {
    await adminApi.tool.approveTool(tool.value.id)
    toastSuccess('审核通过')
    await loadDetail(true)
  } catch (error: any) {
    toastError(error?.message || '操作失败')
  }
}

const openRejectModal = () => {
  rejectReason.value = ''
  showRejectModal.value = true
}
const handleReject = async () => {
  if (!tool.value || !rejectReason.value.trim()) return
  try {
    await adminApi.tool.rejectTool(tool.value.id, rejectReason.value.trim())
    toastSuccess('已拒绝')
    showRejectModal.value = false
    rejectReason.value = ''
    await loadDetail(true)
  } catch (error: any) {
    toastError(error?.message || '操作失败')
  }
}

const openRevisionModal = () => {
  revisionReason.value = ''
  showRevisionModal.value = true
}
const handleRequestRevision = async () => {
  if (!tool.value || !revisionReason.value.trim()) return
  try {
    await adminApi.tool.requestRevision(tool.value.id, revisionReason.value.trim())
    toastSuccess('已退回修改')
    showRevisionModal.value = false
    revisionReason.value = ''
    await loadDetail(true)
  } catch (error: any) {
    toastError(error?.message || '操作失败')
  }
}

const handleToggleOnline = async () => {
  if (!tool.value) return
  try {
    if (tool.value.is_online === false) {
      await adminApi.tool.setOnline(tool.value.id)
      toastSuccess('工具已上线')
    } else {
      await adminApi.tool.setOffline(tool.value.id)
      toastSuccess('工具已下线')
    }
    await loadDetail(true)
  } catch (error: any) {
    toastError(error?.message || '操作失败')
  }
}

const handleDelete = async () => {
  if (!tool.value) return
  try {
    await adminApi.tool.deleteTool(tool.value.id)
    toastSuccess('工具已删除')
    showDeleteConfirm.value = false
    await navigateTo('/admin/tools')
  } catch (error: any) {
    toastError(error?.message || '删除失败')
  }
}

watch(toolId, (next, prev) => {
  if (next && next !== prev) {
    void loadDetail()
  }
})

onMounted(() => {
  void loadDetail()
  void loadFormOptions()
})
</script>

<style scoped>
.tool-edit-page {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  padding-bottom: 3rem;
}
.crumb { font-size: 0.8125rem; }
.back-link { color: var(--ink-mute); text-decoration: none; }
.back-link:hover { color: var(--vermillion); }
.state-box {
  padding: 3rem 1.5rem;
  text-align: center;
  font-size: 0.875rem;
  color: var(--ink-mute);
  background: var(--paper-soft);
  border: 1px dashed var(--rule-soft);
  border-radius: 4px;
}
.state-box--error { color: var(--vermillion); }
.state-msg { margin: 0 0 1rem; }
.state-actions { display: flex; justify-content: center; gap: 0.75rem; }

.panel {
  padding: 1.25rem;
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-top: 2px solid var(--ink);
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}
.panel-actions { display: flex; align-items: center; gap: 0.5rem; }
.panel-title {
  margin: 0;
  font-family: 'Noto Serif SC', serif;
  font-size: 1rem;
  font-weight: 700;
  color: var(--ink);
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--rule-soft);
}
.panel-title--flush { border-bottom: 0; padding-bottom: 0; }

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem 1.25rem;
}
@media (max-width: 720px) {
  .detail-grid { grid-template-columns: 1fr; }
}
.detail-item { display: flex; flex-direction: column; gap: 0.25rem; min-width: 0; }
.detail-block { display: flex; flex-direction: column; gap: 0.375rem; }
.detail-label {
  font-size: 0.6875rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--ink-faint);
}
.detail-value { font-size: 0.875rem; color: var(--ink); word-break: break-word; }
.detail-value.mono,
.detail-text.mono {
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 0.8125rem;
}
.detail-text { margin: 0; font-size: 0.875rem; line-height: 1.6; color: var(--ink-soft); word-break: break-word; }
.detail-text--warn { color: var(--vermillion); }
.detail-link { color: var(--indigo); text-decoration: underline; word-break: break-all; }
.rating-box {
  display: inline-flex;
  align-self: flex-start;
  padding: 0.375rem 0.75rem;
  font-family: 'Noto Serif SC', serif;
  font-size: 1.0625rem;
  font-weight: 700;
  color: var(--ink-mute);
  border: 1px dashed var(--rule-soft);
  border-radius: 3px;
}
.badge-inline {
  display: inline-block;
  padding: 0.125rem 0.5rem;
  font-size: 0.75rem;
  font-weight: 600;
  border: 1px solid currentColor;
  border-radius: 2px;
}
.badge-inline.moss { color: var(--moss); }
.badge-inline.ochre { color: var(--ochre); }
.badge-inline.vermillion { color: var(--vermillion); }
.badge-inline.indigo { color: var(--indigo); }
.badge-inline.ink { color: var(--ink); }
.badge-inline.mute { color: var(--ink-mute); }

.review-history { display: flex; flex-direction: column; gap: 0.5rem; }
.review-item {
  display: flex;
  flex-wrap: wrap;
  gap: 0.625rem;
  padding: 0.625rem 0.75rem;
  background: var(--paper);
  border: 1px solid var(--rule-faint);
  border-radius: 3px;
  font-size: 0.8125rem;
}
.review-action { font-weight: 600; color: var(--ink); }
.review-time { color: var(--ink-faint); }
.review-admin { color: var(--ink-mute); }
.review-reason { color: var(--ink-mute); flex: 1 1 100%; }

.btn-ink,
.btn-ghost,
.btn-approve,
.btn-danger,
.btn-reject,
.btn-revision {
  padding: 0.5rem 1rem;
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 600;
  border-radius: 3px;
  cursor: pointer;
  border: 1px solid var(--ink);
  transition: all 160ms ease;
  white-space: nowrap;
}
.btn-ink { color: var(--paper); background: var(--ink); }
.btn-ink:hover:not(:disabled) { background: var(--vermillion); border-color: var(--vermillion); }
.btn-ghost { color: var(--ink-soft); background: transparent; border-color: var(--rule-soft); text-decoration: none; display: inline-flex; align-items: center; }
.btn-ghost:hover:not(:disabled) { border-color: var(--ink); color: var(--ink); }
.btn-approve { color: var(--paper); background: var(--moss); border-color: var(--moss); }
.btn-approve:hover:not(:disabled) { filter: brightness(0.92); }
.btn-danger { color: var(--paper); background: var(--vermillion); border-color: var(--vermillion); }
.btn-danger:hover:not(:disabled) { background: var(--vermillion-deep); border-color: var(--vermillion-deep); }
.btn-reject { color: var(--paper); background: var(--vermillion); border-color: var(--vermillion); }
.btn-reject:hover:not(:disabled) { background: var(--vermillion-deep); }
.btn-revision { color: var(--paper); background: var(--ochre); border-color: var(--ochre); }
.btn-revision:hover:not(:disabled) { filter: brightness(0.92); }
.btn-ink:disabled,
.btn-ghost:disabled,
.btn-approve:disabled,
.btn-danger:disabled,
.btn-reject:disabled,
.btn-revision:disabled { opacity: 0.45; cursor: not-allowed; }

.reason-form { display: flex; flex-direction: column; gap: 0.75rem; }
.reason-desc { margin: 0; font-size: 0.8125rem; color: var(--ink-mute); }
.form-textarea {
  width: 100%;
  padding: 0.625rem 0.75rem;
  font: inherit;
  font-size: 0.875rem;
  color: var(--ink);
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
  resize: vertical;
  min-height: 5rem;
  line-height: 1.5;
  box-sizing: border-box;
}
.form-textarea:focus { outline: none; border-color: var(--ink); box-shadow: 0 0 0 2px var(--ink-faint); }
</style>
