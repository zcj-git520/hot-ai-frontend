<template>
  <article
    ref="rootEl"
    :class="['article-reader', `theme-${theme}`, `size-${fontSize}`, `width-${maxWidth}`]"
  >
    <header class="reader-header">
      <div class="meta-row ignore">
        <span v-if="article.category_name" class="seal-square seal-square--tilt-l category-seal">{{ article.category_name }}</span>
        <span v-if="article.published_at" class="date">{{ formatDate(article.published_at) }}</span>
        <span v-if="article.source_name" class="source">来 源 · {{ article.source_name }}</span>
        <span v-if="readingTime > 0" class="reading-time">约 {{ readingTime }} 分钟</span>
      </div>
      <h1 class="title">{{ article.title }}</h1>
      <p v-if="article.summary" class="summary">{{ article.summary }}</p>
      <AiBadge
        v-if="!article.is_locked"
        class="mt-3"
        :directness="article.ai_directness"
        :depth-level="article.depth_level"
        :confidence="article.ai_confidence"
      />
      <p
        v-if="!article.is_locked && article.translation_status === 'partial'"
        class="mt-3 font-serif text-[13px] text-ink-mute"
      >
        ※ 正文部分未能自动译出，以下保留原文。
      </p>
      <p
        v-if="!article.is_locked && article.translation_status === 'blocked'"
        class="mt-3 font-serif text-[13px] text-ink-mute"
      >
        ※ 本文因内容安全策略无法自动译出，以下为英文原文。
      </p>
    </header>

    <hr class="rule-cinnabar" />

    <ReadingProgress v-if="showProgress" target=".article-reader" />

    <div v-if="hasStats" class="stats-row ignore">
      <span v-if="article.view_count" class="stat-item">阅 · {{ formatNumber(article.view_count) }}</span>
      <span v-if="article.like_count" class="stat-item">赞 · {{ formatNumber(article.like_count) }}</span>
      <span v-if="article.comment_count" class="stat-item">评 · {{ formatNumber(article.comment_count) }}</span>
    </div>

    <div v-if="article.tags?.length" class="tags-row ignore">
      <span v-for="tag in article.tags" :key="tag" class="tag"># {{ tag }}</span>
    </div>

    <div v-if="article.content" ref="bodyEl" class="reader-body" v-html="html" />

    <LockNotice
      v-if="article.is_locked"
      :required-level="article.required_level || 2"
      :title="article.locked?.title"
      :message="article.locked?.message"
    />

    <div v-else-if="!article.content" class="empty-body">
      <p class="empty-text">暂无正文内容</p>
      <a v-if="article.original_url && !article.is_locked" :href="article.original_url" target="_blank" rel="noopener noreferrer" class="empty-link">
        查看原文 →
      </a>
    </div>

    <AiCommentary
      v-if="!article.is_locked"
      :points="article.key_points"
    />

    <RelevanceBar
      v-if="!article.is_locked"
      :impacts="article.profession_impacts"
      :primary-profession="primaryProfession"
    />

    <!-- 相关工具（来自 article_tool_relation，≤3 张迷你卡）—— 位于 RelevanceBar 之后、footer 之前 -->
    <section
      v-if="!article.is_locked && relatedTools.length"
      class="related-tools ignore"
      data-testid="article-related-tools"
    >
      <h3 class="related-tools__title">相关工具</h3>
      <div class="related-tools__list">
        <NuxtLink
          v-for="tool in relatedTools"
          :key="tool.id"
          :to="`/tools/${tool.slug}`"
          class="related-tool no-underline-on-hover"
        >
          <span class="related-tool__icon" aria-hidden="true">{{ toolIcon(tool) }}</span>
          <span class="related-tool__body">
            <span class="related-tool__name">{{ tool.name }}</span>
            <span v-if="tool.description" class="related-tool__desc">{{ tool.description }}</span>
          </span>
          <span class="related-tool__arrow" aria-hidden="true">→</span>
        </NuxtLink>
      </div>
    </section>

    <footer class="reader-footer ignore">
      <NuxtLink :to="backTo" class="back-link">← 返 回 资 讯 列 表</NuxtLink>
      <a v-if="article.original_url && !article.is_locked" :href="article.original_url" target="_blank" rel="noopener noreferrer" class="original-link">
        查 看 原 文 →
      </a>
    </footer>
  </article>

  <ReaderToolbar
    v-if="showToolbar"
    :font-size="fontSize"
    :theme="theme"
    :translatable="canShowTranslate"
    :translating="translating"
    :translated="translated"
    :target-label="sourceLang === 'zh' ? '英文' : '中文'"
    :restore-label="sourceLang === 'zh' ? '中文' : '英文'"
    @update:font-size="fontSize = $event"
    @update:theme="theme = $event"
    @toggle-translate="onTranslateClick"
  />
</template>

<script setup lang="ts">
import { computed, onMounted, ref, nextTick, watch } from 'vue'
import type { Article } from '~/types/article'
import { useArticleRender } from '~/app/composables/useArticleRender'
import { useReaderPrefs } from '~/app/composables/useReaderPrefs'
import { useTranslator } from '~/app/composables/useTranslator'
import ReadingProgress from './ReadingProgress.vue'
import ReaderToolbar from './ReaderToolbar.vue'
import LockNotice from './LockNotice.vue'
import AiBadge from '~/components/ai/AiBadge.vue'
import AiCommentary from '~/components/ai/AiCommentary.vue'
import RelevanceBar from '~/components/ai/RelevanceBar.vue'
import { userApi } from '~/app/lib/api'
import { enhanceCodeBlocks } from './CodeBlockEnhancer.client'
import { enhanceImages } from './enhanceImages.client'

const props = withDefaults(
  defineProps<{
    article: Article
    showProgress?: boolean
    showToolbar?: boolean
    maxWidth?: 'sm' | 'md' | 'lg' | 'xl'
    /** 「返回资讯列表」的目标地址 —— 带列表状态，页码不丢 */
    backTo?: string
  }>(),
  { showProgress: true, showToolbar: true, maxWidth: 'md', backTo: '/articles' }
)

const { fontSize, theme } = useReaderPrefs()
const { translating, configure, translateTo, reset: resetTranslation } = useTranslator()

const translated = ref(false)

const { html } = useArticleRender(() => props.article.content)

const bodyEl = ref<HTMLElement>()
const rootEl = ref<HTMLElement>()

// 未登录就是空字符串 —— RelevanceBar 会因此不高亮任何一行
const primaryProfession = ref('')

const canShowTranslate = computed(() => Boolean(props.article.content) && !props.article.is_locked)

// 嗅探文章主语言：CJK 字符比例 > 30% 视为中文，否则视为英文
const sourceLang = computed<'zh' | 'en'>(() => {
  const raw = props.article.content || ''
  if (!raw) return 'zh'
  const sample = raw.replace(/<[^>]+>/g, '').slice(0, 2000)
  if (!sample) return 'zh'
  const cjk = (sample.match(/[一-鿿]/g) || []).length
  return cjk / sample.length > 0.3 ? 'zh' : 'en'
})

const translateTargetLang = computed(() => sourceLang.value === 'zh' ? 'english' : 'chinese_simplified')

const hasStats = computed(() =>
  Boolean(props.article.view_count || props.article.like_count || props.article.comment_count)
)

// 相关工具（详情接口已返回，≤3 张迷你卡；空数组/缺省 → 不渲染区块）
const relatedTools = computed(() => {
  const list = props.article.related_tools
  if (!Array.isArray(list)) return []
  return list
    .filter((t) => !!t && typeof t === 'object' && !!t.slug && !!t.name)
    .slice(0, 3)
})

function toolIcon(tool: { name?: string; icon?: string }): string {
  const icon = (tool.icon || '').trim()
  if (icon) return icon
  return (tool.name || '').charAt(0) || '·'
}

const readingTime = computed(() =>
  Math.max(0, Math.round((props.article.content?.length || 0) / 400))
)

function formatDate(s: string) {
  if (!s) return ''
  const d = new Date(s)
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
}
function formatNumber(n: number) {
  if (n >= 10000) return (n / 10000).toFixed(1) + ' 万'
  if (n >= 1000) return (n / 1000).toFixed(1) + ' 千'
  return String(n)
}

onMounted(async () => {
  await nextTick()
  if (!bodyEl.value) return
  enhanceCodeBlocks(bodyEl.value)
  enhanceImages(bodyEl.value)
  if (canShowTranslate.value) {
    await configure(rootEl.value ?? bodyEl.value)
  }
})

onMounted(async () => {
  // 未登录直接跳过 —— 文章是公开内容，不能因为「查个个性化」触发 401 而跳登录页
  if (typeof window === 'undefined' || !localStorage.getItem('token')) return
  try {
    const profile: any = await userApi.getProfile({ skipAuthRedirect: true })
    // 拦截器已经把 {code,message,data} 解成了 data 本身，顶层就是对象；
    // 但历史调用点有的仍带 data 层，所以双路径兜底
    const prefs = profile?.data?.preferences || profile?.preferences || {}
    primaryProfession.value = prefs.primary_profession || ''
  } catch (e) {
    // 未登录或拉取失败 —— 不显示「与你相关」即可，不报错
  }
})

watch(() => props.article.id, () => {
  resetTranslation()
  translated.value = false
})

function onTranslateClick() {
  if (translating.value) return
  if (translated.value) {
    resetTranslation()
    translated.value = false
  } else {
    translateTo(translateTargetLang.value)
    translated.value = true
  }
}
</script>

<style scoped>
.article-reader {
  margin: 0 auto;
  padding: 32px 24px 64px;
  --reader-fg: #1A1714;
  --reader-bg: transparent;
  --reader-muted: #6B6155;
  --reader-soft: #2E2823;
  --reader-border: #C8BBA0;
  --reader-faint: #D9CDB0;
  --reader-accent: #B5202A;
  --reader-accent-deep: #8B141C;
  --reader-font-size: 17px;
  --reader-line-height: 1.95;
  font-family: 'Noto Serif SC', 'Source Serif 4', STSong, SimSun, serif;
  background: var(--reader-bg);
  color: var(--reader-fg);
  font-size: var(--reader-font-size);
  line-height: var(--reader-line-height);
  transition: background 200ms, color 200ms, box-shadow 200ms;
  letter-spacing: 0.04em;
  position: relative;
  box-shadow: 0 0 0 1px var(--reader-border), 0 20px 40px -20px rgba(26, 23, 20, 0.18);
  background-image:
    linear-gradient(180deg, rgba(255, 255, 255, 0.04) 0%, rgba(0, 0, 0, 0.03) 100%),
    radial-gradient(ellipse at top left, rgba(0, 0, 0, 0.04), transparent 60%);
}
.width-sm { max-width: 768px; }
.width-md { max-width: 896px; }
.width-lg { max-width: 1024px; }
.width-xl { max-width: 1152px; }

.size-sm { --reader-font-size: 15px; }
.size-md { --reader-font-size: 17px; }
.size-lg { --reader-font-size: 19px; }

.theme-paper  { --reader-bg: #F2EBD9; --reader-fg: #1A1714; --reader-muted: #6B6155; --reader-soft: #2E2823; --reader-border: #C8BBA0; --reader-faint: #D9CDB0; --reader-accent: #B5202A; }
.theme-indigo { --reader-bg: #E8EEF5; --reader-fg: #1F3147; --reader-muted: #4A5D7A; --reader-soft: #2E4565; --reader-border: #B5C2D2; --reader-faint: #D2DCE6; --reader-accent: #1F3147; }
.theme-ochre  { --reader-bg: #F4E8D0; --reader-fg: #4A3819; --reader-muted: #8A6B40; --reader-soft: #5C4626; --reader-border: #D9C29A; --reader-faint: #E5D4B5; --reader-accent: #A87326; }

.reader-header { margin-bottom: 28px; }
.meta-row { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; font-size: 12px; color: var(--reader-muted); margin-bottom: 20px; font-family: 'IBM Plex Mono', monospace; letter-spacing: 0.16em; text-transform: uppercase; }
.category-seal { font-size: 11px; }
.title { font-size: clamp(1.8rem, 3vw, 2.6rem); line-height: 1.3; font-weight: 900; margin: 0 0 16px; color: var(--reader-fg); font-family: 'Noto Serif SC', serif; letter-spacing: 0.04em; }
.summary { font-size: 1.05rem; color: var(--reader-muted); margin: 0; font-style: italic; line-height: 1.85; }

.stats-row { display: flex; flex-wrap: wrap; gap: 18px; padding: 14px 0; border-top: 1px solid var(--reader-border); border-bottom: 1px solid var(--reader-border); font-size: 12px; color: var(--reader-muted); margin: 20px 0; font-family: 'IBM Plex Mono', monospace; letter-spacing: 0.16em; text-transform: uppercase; }
.stat-item::before { content: '§ '; color: var(--reader-accent); }
.tags-row { display: flex; flex-wrap: wrap; gap: 8px; padding: 10px 0; font-size: 13px; color: var(--reader-muted); margin: 0 0 24px; font-family: 'Noto Serif SC', serif; }
.tag { padding: 2px 10px; color: var(--reader-soft); }

.reader-body { word-wrap: break-word; }
.reader-body :deep(p) { margin: 0 0 1.2em; text-indent: 2em; line-height: 1.95; }
.reader-body :deep(h1),
.reader-body :deep(h2),
.reader-body :deep(h3) { color: var(--reader-fg); margin: 1.8em 0 0.7em; line-height: 1.3; font-family: 'Noto Serif SC', serif; font-weight: 900; letter-spacing: 0.04em; }
.reader-body :deep(h1) { font-size: 1.7em; }
.reader-body :deep(h2) { font-size: 1.4em; border-left: 3px solid var(--reader-accent); padding-left: 14px; }
.reader-body :deep(h3) { font-size: 1.18em; color: var(--reader-soft); }
.reader-body :deep(ul),
.reader-body :deep(ol) { padding-left: 1.8em; margin: 0 0 1.2em; }
.reader-body :deep(li) { margin-bottom: 0.4em; }
.reader-body :deep(li::marker) { color: var(--reader-accent); }
.reader-body :deep(a) { color: var(--reader-accent); text-decoration: none; border-bottom: 1px solid rgba(181, 32, 42, 0.4); transition: border-color 200ms; }
.reader-body :deep(a:hover) { border-bottom-color: var(--reader-accent); }
.reader-body :deep(strong) { color: var(--reader-fg); font-weight: 700; }
.reader-body :deep(em) { color: var(--reader-soft); font-style: italic; }

.reader-body :deep(code) {
  background: rgba(181, 32, 42, 0.06);
  color: var(--reader-accent-deep);
  padding: 2px 8px;
  font-size: 0.88em;
  font-family: 'IBM Plex Mono', 'SF Mono', Consolas, monospace;
  letter-spacing: 0;
}
.reader-body :deep(pre) {
  position: relative;
  background: #1A1714;
  color: #F2EBD9;
  border-left: 3px solid var(--reader-accent);
  padding: 18px 22px;
  overflow-x: auto;
  font-size: 0.85em;
  line-height: 1.75;
  font-family: 'IBM Plex Mono', 'SF Mono', Consolas, monospace;
  margin: 1.4em 0;
  letter-spacing: 0;
}
.reader-body :deep(pre code) { background: none; padding: 0; color: inherit; }

.reader-body :deep(blockquote) {
  border-left: 3px solid var(--reader-accent);
  padding: 14px 22px;
  margin: 1.4em 0;
  background: rgba(181, 32, 42, 0.04);
  color: var(--reader-soft);
  font-style: italic;
  font-size: 1.05em;
}

.reader-body :deep(img) {
  max-width: 100%;
  height: auto;
  margin: 1.5em 0;
  loading: lazy;
  background: rgba(26, 23, 20, 0.05);
  min-height: 60px;
  display: block;
  border: 1px solid var(--reader-border);
}
.reader-body :deep(img.img-failed) {
  background:
    repeating-linear-gradient(
      45deg,
      rgba(181, 32, 42, 0.06),
      rgba(181, 32, 42, 0.06) 8px,
      rgba(26, 23, 20, 0.06) 8px,
      rgba(26, 23, 20, 0.06) 16px
    );
  border: 1px dashed var(--reader-border);
  min-height: 180px;
  position: relative;
}
.reader-body :deep(video) { max-width: 100%; margin: 1.5em 0; }
.reader-body :deep(hr) { border: 0; border-top: 1px solid var(--reader-border); margin: 2.5em 0; }

.reader-body :deep(table) { width: 100%; border-collapse: collapse; margin: 1.4em 0; font-size: 0.95em; }
.reader-body :deep(th) { background: rgba(26, 23, 20, 0.05); color: var(--reader-fg); padding: 10px 14px; border: 1px solid var(--reader-border); text-align: left; font-weight: 700; }
.reader-body :deep(td) { padding: 10px 14px; border: 1px solid var(--reader-border); }

.reader-body :deep(.code-copy-btn) {
  position: absolute;
  top: 8px;
  right: 8px;
  background: rgba(242, 235, 217, 0.1);
  border: 1px solid rgba(242, 235, 217, 0.2);
  color: #F2EBD9;
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0;
  transition: opacity 150ms;
  font-family: 'IBM Plex Mono', monospace;
}
.reader-body :deep(.code-copy-btn.copied) { color: #B5202A; opacity: 1; }

.empty-body { text-align: center; padding: 60px 0; color: var(--reader-muted); }
.empty-text { font-size: 18px; margin: 0 0 12px; font-style: italic; }
.empty-link { color: var(--reader-accent); text-decoration: none; border-bottom: 1px solid var(--reader-accent); }
/* 相关工具迷你卡 */
.related-tools { margin-top: 32px; padding-top: 18px; border-top: 1px solid var(--reader-border); }
.related-tools__title {
  margin: 0 0 12px;
  font-family: 'Noto Serif SC', serif;
  font-weight: 700;
  font-size: 13px;
  letter-spacing: 0.16em;
  color: var(--reader-fg);
}
.related-tools__list { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; }
.related-tool {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid var(--reader-border);
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.18);
  color: var(--reader-fg);
  text-decoration: none;
  transition: border-color 160ms ease, background 160ms ease;
}
.related-tool:hover { border-color: var(--reader-fg); background: rgba(255, 255, 255, 0.34); }
.related-tool__icon {
  flex-shrink: 0;
  width: 30px;
  height: 30px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--reader-fg);
  font-size: 15px;
  line-height: 1;
}
.related-tool__body { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
.related-tool__name {
  font-family: 'Noto Serif SC', serif;
  font-weight: 700;
  font-size: 13.5px;
  color: var(--reader-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.related-tool__desc {
  font-size: 11.5px;
  line-height: 1.55;
  color: var(--reader-muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.related-tool__arrow { flex-shrink: 0; color: var(--reader-accent); font-size: 13px; }

.reader-footer { display: flex; justify-content: space-between; padding-top: 24px; margin-top: 40px; border-top: 2px solid var(--reader-fg); font-size: 13px; font-family: 'Noto Serif SC', serif; letter-spacing: 0.08em; }
.back-link, .original-link { color: var(--reader-fg); text-decoration: none; }
.back-link:hover, .original-link:hover { color: var(--reader-accent); }

@media (max-width: 768px) {
  .article-reader { padding: 20px 16px 48px; }
  .title { font-size: 1.6rem; }
}
</style>
