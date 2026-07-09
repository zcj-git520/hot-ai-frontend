<template>
  <div class="course-import-page">
    <!-- Page Header -->
    <header class="page-header border-b-2 border-ink pb-7 mb-9">
      <div class="flex items-center gap-3 mb-3">
        <span class="seal-square seal-square--tilt-l">导 入</span>
        <span class="kicker kicker--ink">编 辑 台 · COURSE IMPORT</span>
      </div>
      <div class="header-main">
        <div class="header-left">
          <h1 class="headline headline--lg text-balance">课 程 导 入 同 步</h1>
          <p class="deck mt-4 max-w-[34rem] text-pretty">
            从外部源（GitHub）拉取并同步课程、章节内容。
          </p>
        </div>
        <button @click="loadAll" class="btn btn--ink" :disabled="loading">
          {{ loading ? '加 载 中 …' : '刷 新' }}
        </button>
      </div>
    </header>

    <!-- Source Cards Grid -->
    <section class="sources-section">
      <h2 class="kicker kicker--ochre mb-5">外 部 源</h2>

      <div v-if="loading" class="loading-grid">
        <div v-for="i in 4" :key="i" class="skeleton-card">
          <div class="skeleton-line long"></div>
          <div class="skeleton-line short"></div>
          <div class="skeleton-action"></div>
        </div>
      </div>

      <div v-else-if="sources.length === 0" class="empty-state">
        <p>暂 未 配 置 任 何 外 部 源</p>
      </div>

      <div v-else class="sources-grid">
        <article
          v-for="src in sources"
          :key="src.id"
          class="source-card"
          :class="{ disabled: !src.enabled }"
        >
          <div class="card-icon" :style="{ background: iconFor(src.id).bg }">
            {{ iconFor(src.id).glyph }}
          </div>
          <div class="card-badges">
            <span class="badge-type">{{ src.type || 'github' }}</span>
            <span class="badge-enabled" :class="src.enabled ? 'on' : 'off'">
              {{ src.enabled ? '启 用' : '禁 用' }}
            </span>
          </div>

          <h3 class="card-title">{{ src.name }}</h3>
          <p class="card-desc">{{ src.description || src.owner + '/' + src.repo }}</p>

          <div class="card-meta">
            <span class="meta-item">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 00-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0020 4.77 5.07 5.07 0 0019.91 1S18.73.65 16 2.48a13.38 13.38 0 00-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 005 4.77a5.44 5.44 0 00-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 009 18.13V22"/>
              </svg>
              {{ src.owner || '—' }}/{{ src.repo || '—' }}
            </span>
            <span class="meta-item">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M6 3v12m0 0a3 3 0 003 3h6a3 3 0 003-3V3m-9 0h6"/>
              </svg>
              {{ src.branch || 'main' }}
            </span>
          </div>

          <div class="card-footer">
            <div class="last-sync">
              <span class="last-sync-label">最 后 同 步</span>
              <span class="last-sync-time">{{ formatSync(src.last_synced_at) }}</span>
            </div>
            <button
              @click="handleSync(src)"
              class="btn-sync"
              :disabled="syncingId === src.id || !src.enabled"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                <path d="M12 8v4l3 2"/>
              </svg>
              {{ syncingId === src.id ? '同 步 中 …' : '立 即 同 步' }}
            </button>
          </div>
        </article>
      </div>
    </section>

    <!-- Logs Section -->
    <section class="logs-section">
      <header class="logs-header">
        <h2 class="kicker kicker--moss mb-5">最 近 同 步 日 志</h2>
        <button @click="loadLogs" class="btn btn--ghost btn--sm">刷 新</button>
      </header>

      <div v-if="logsLoading" class="logs-loading">
        <div class="spinner"></div>
        <span>加 载 中 …</span>
      </div>

      <div v-else-if="logs.length === 0" class="logs-empty">
        <p>暂 无 同 步 记 录</p>
      </div>

      <ol v-else class="logs-timeline">
        <li v-for="log in logs" :key="log.id" class="log-item" :class="`status-${log.status}`">
          <div class="log-marker"></div>
          <div class="log-body">
            <div class="log-row">
              <span class="log-source">{{ log.source_id }}</span>
              <span class="log-status" :class="`status-${log.status}`">{{ logStatusText(log.status) }}</span>
              <span class="log-time">{{ formatDate(log.started_at) }}</span>
            </div>
            <div class="log-meta">
              <span>{{ log.trigger_type }}</span>
              <span v-if="log.duration_ms">· {{ log.duration_ms }} ms</span>
              <span v-if="log.stats">· 创 建 {{ log.stats.created }} / 更 新 {{ log.stats.updated }} / 删 除 {{ log.stats.deleted }} / 失 败 {{ log.stats.failed }}</span>
              <span v-if="log.operator">· {{ log.operator }}</span>
            </div>
            <div v-if="log.error_message" class="log-error">{{ log.error_message }}</div>
          </div>
        </li>
      </ol>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import apiClient from '~/app/lib/api'

definePageMeta({
  layout: 'admin',
  middleware: 'admin-auth',
})

const { toastSuccess, toastError } = useToast()

interface SourceItem {
  id: string
  name: string
  type: string
  enabled: boolean
  owner?: string
  repo?: string
  branch?: string
  schedule?: string
  last_synced_at?: string | null
  description?: string
}

interface LogItem {
  id: number
  source_id: string
  trigger_type: string
  status: 'running' | 'success' | 'failed' | 'partial'
  started_at: string
  finished_at?: string | null
  duration_ms?: number | null
  stats?: { created: number; updated: number; deleted: number; preserved?: number; failed: number }
  error_message?: string
  operator?: string
}

const sources = ref<SourceItem[]>([])
const logs = ref<LogItem[]>([])
const loading = ref(false)
const logsLoading = ref(false)
const syncingId = ref<string | null>(null)

const formatSync = (s?: string | null) => s ? new Date(s).toLocaleString('zh-CN') : '从 未 同 步'
const formatDate = (s: string) => new Date(s).toLocaleString('zh-CN')

const logStatusText = (status: string) => ({
  success: '成 功',
  failed: '失 败',
  running: '运 行 中',
  partial: '部 分 成 功'
}[status] || status)

const iconFor = (id: string) => {
  const map: Record<string, { glyph: string; bg: string }> = {
    'datawhale-llm-cookbook': { glyph: '🦄', bg: 'linear-gradient(135deg, #667eea, #764ba2)' },
    'datawhale-llm-universe': { glyph: '🌌', bg: 'linear-gradient(135deg, #4facfe, #00f2fe)' },
    'd2l-pytorch': { glyph: '🔥', bg: 'linear-gradient(135deg, #f093fb, #f5576c)' },
    'microsoft-ml-for-beginners': { glyph: '🎓', bg: 'linear-gradient(135deg, #43e97b, #38f9d7)' }
  }
  return map[id] || { glyph: '📘', bg: 'linear-gradient(135deg, #c0c0c0, #808080)' }
}

const loadAll = async () => {
  await Promise.all([loadSources(), loadLogs()])
}

const loadSources = async () => {
  loading.value = true
  try {
    // apiClient 已在 app/lib/api.ts 配好 baseURL（绝对 URL → nginx :80）
    const res: any = await apiClient.get('/api/course-import/sources')
    sources.value = (res && res.data) ? res.data : (res || [])
  } catch (e: any) {
    toastError('加 载 源 列 表 失 败 : ' + (e.message || 'unknown'))
  } finally {
    loading.value = false
  }
}

const loadLogs = async () => {
  logsLoading.value = true
  try {
    const res: any = await apiClient.get('/api/course-import/logs', {
      params: { page: 1, page_size: 10 }
    })
    logs.value = res?.list || []
  } catch (e: any) {
    toastError('加 载 日 志 失 败 : ' + (e.message || 'unknown'))
  } finally {
    logsLoading.value = false
  }
}

const handleSync = async (src: SourceItem) => {
  syncingId.value = src.id
  try {
    const res: any = await apiClient.post('/api/course-import/sync', {
      source_id: src.id,
      trigger: 'manual',
    })
    if (res?.code === 200 || res?.stats) {
      const s = res.stats
      toastSuccess(`同 步 完 成 ：创 建 ${s.created} / 更 新 ${s.updated} / 失 败 ${s.failed}`)
      await loadAll()
    } else {
      toastError('同 步 失 败 : ' + (res?.message || 'unknown'))
    }
  } catch (e: any) {
    toastError('请 求 失 败 : ' + (e.message || 'unknown'))
  } finally {
    syncingId.value = null
  }
}

onMounted(loadAll)
</script>

<style scoped>
.course-import-page {
  color: var(--ink);
  font-family: 'Noto Serif SC', 'Noto Sans SC', serif;
}

.page-header {
  display: flex;
  flex-direction: column;
}
.header-main {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
  margin-top: 1.25rem;
}
.header-left { flex: 1; }
.headline--lg { font-size: clamp(2rem, 3.5vw, 3rem); }

.btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.6rem 1.2rem;
  border: 1px solid var(--ink);
  background: var(--paper);
  color: var(--ink);
  font-family: 'Noto Serif SC', serif;
  font-size: 13px;
  letter-spacing: 0.08em;
  cursor: pointer;
  transition: background-color 180ms ease, color 180ms ease;
}
.btn:hover { background: var(--ink); color: var(--paper-soft); }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn--ink { background: var(--ink); color: var(--paper-soft); }
.btn--ink:hover { background: var(--vermillion); border-color: var(--vermillion); }
.btn--ghost { background: transparent; }
.btn--sm { padding: 0.4rem 0.9rem; font-size: 12px; }

.sources-section { margin-bottom: 3rem; }
.sources-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 1.25rem;
  border-top: 2px solid var(--ink);
  padding-top: 1.5rem;
}
.source-card {
  position: relative;
  padding: 1.5rem 1.4rem 1.2rem;
  background: var(--paper-soft);
  border: 1px solid var(--ink);
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  transition: transform 200ms ease, box-shadow 200ms ease;
}
.source-card:hover { transform: translateY(-2px); box-shadow: 4px 4px 0 var(--ink); }
.source-card.disabled { opacity: 0.6; }

.card-icon {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: #fff;
  flex-shrink: 0;
}
.card-badges { display: flex; gap: 0.4rem; flex-wrap: wrap; }
.badge-type,
.badge-enabled {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 10.5px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  padding: 0.15rem 0.5rem;
  border: 1px solid var(--ink);
}
.badge-type { background: var(--paper); color: var(--ink-soft); }
.badge-enabled.on { background: var(--moss); color: var(--paper-soft); border-color: var(--moss); }
.badge-enabled.off { background: var(--paper); color: var(--ink-mute); }

.card-title {
  font-size: 17px;
  font-weight: 700;
  margin: 0;
  letter-spacing: 0.04em;
  color: var(--ink);
}
.card-desc {
  font-size: 12.5px;
  color: var(--ink-soft);
  margin: 0;
  line-height: 1.5;
}
.card-meta {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  font-family: 'IBM Plex Mono', monospace;
  font-size: 11px;
  color: var(--ink-mute);
}
.meta-item { display: flex; align-items: center; gap: 0.4rem; }
.meta-item svg { width: 14px; height: 14px; }

.card-footer {
  margin-top: auto;
  padding-top: 0.75rem;
  border-top: 1px solid var(--rule-soft);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
.last-sync { display: flex; flex-direction: column; gap: 0.1rem; }
.last-sync-label {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 10px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ink-mute);
}
.last-sync-time { font-size: 12px; color: var(--ink); }
.btn-sync {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.45rem 0.9rem;
  background: var(--ink);
  color: var(--paper-soft);
  border: 1px solid var(--ink);
  font-family: 'Noto Serif SC', serif;
  font-size: 12.5px;
  letter-spacing: 0.06em;
  cursor: pointer;
  transition: background-color 180ms ease;
}
.btn-sync:hover:not(:disabled) { background: var(--vermillion); border-color: var(--vermillion); }
.btn-sync:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-sync svg { width: 14px; height: 14px; }

.skeleton-card {
  padding: 1.5rem 1.4rem;
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  min-height: 220px;
}
.skeleton-line {
  height: 12px;
  background: linear-gradient(90deg, var(--paper) 0%, var(--paper-deep) 50%, var(--paper) 100%);
  background-size: 200% 100%;
  animation: shimmer 1.4s infinite;
}
.skeleton-line.long { width: 80%; }
.skeleton-line.short { width: 50%; }
.skeleton-action { height: 32px; background: var(--paper-deep); margin-top: auto; }
@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

.empty-state {
  padding: 3rem;
  text-align: center;
  color: var(--ink-mute);
  font-style: italic;
  border-top: 2px solid var(--ink);
}

.logs-section { padding-bottom: 3rem; }
.logs-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-top: 2px solid var(--ink);
  padding-top: 1.5rem;
}
.logs-timeline {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid var(--ink);
}
.log-item {
  position: relative;
  display: flex;
  gap: 1rem;
  padding: 1.1rem 0.5rem;
  border-bottom: 1px solid var(--rule-soft);
}
.log-marker {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--ink-mute);
  margin-top: 0.5rem;
  flex-shrink: 0;
}
.log-item.status-success .log-marker { background: var(--moss); }
.log-item.status-failed  .log-marker { background: var(--vermillion); }
.log-item.status-running .log-marker { background: var(--ochre); animation: pulse 1.2s infinite; }
.log-item.status-partial .log-marker { background: var(--ochre); }
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}
.log-body { flex: 1; }
.log-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}
.log-source {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
}
.log-status {
  font-family: 'Noto Serif SC', serif;
  font-size: 11px;
  padding: 0.1rem 0.5rem;
  border: 1px solid var(--ink);
  letter-spacing: 0.1em;
}
.log-status.status-success { background: var(--moss); color: var(--paper-soft); border-color: var(--moss); }
.log-status.status-failed  { background: var(--vermillion); color: var(--paper-soft); border-color: var(--vermillion); }
.log-status.status-running { background: var(--ochre); color: var(--paper-soft); border-color: var(--ochre); }
.log-status.status-partial { background: var(--ochre); color: var(--paper-soft); border-color: var(--ochre); }
.log-time {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 11.5px;
  color: var(--ink-mute);
  margin-left: auto;
}
.log-meta {
  margin-top: 0.4rem;
  font-size: 12px;
  color: var(--ink-soft);
  letter-spacing: 0.02em;
}
.log-error {
  margin-top: 0.5rem;
  padding: 0.5rem 0.75rem;
  background: rgba(239, 68, 68, 0.08);
  border-left: 2px solid var(--vermillion);
  font-size: 12px;
  color: var(--vermillion);
  font-family: 'IBM Plex Mono', monospace;
}
.logs-loading,
.logs-empty {
  padding: 2.5rem;
  text-align: center;
  color: var(--ink-mute);
}
.logs-loading { display: flex; align-items: center; justify-content: center; gap: 0.5rem; }
.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid var(--rule-soft);
  border-top-color: var(--ink);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
