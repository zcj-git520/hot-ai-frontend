<template>
  <div class="broadsheet">

    <!-- 面包屑 -->
    <nav class="pt-8 pb-3 text-[11px] font-mono tracking-[0.18em] uppercase text-ink-mute flex items-center gap-2 flex-wrap">
      <NuxtLink to="/" class="underline-draw">头版</NuxtLink>
      <span class="text-vermillion">·</span>
      <NuxtLink :to="backTo" class="underline-draw">卷一 · 资讯</NuxtLink>
      <span class="text-vermillion">·</span>
      <span class="text-ink truncate max-w-[28rem]">{{ article?.title || '文章详情' }}</span>
    </nav>

    <hr class="rule-soft" />

    <!-- 加载状态 -->
    <div v-if="loading" class="py-24 text-center">
      <span class="seal-square seal-square--tilt-l">载</span>
      <p class="mt-5 font-serif italic text-ink-mute">正在加载正文…</p>
    </div>

    <!-- 详情主体 - 委托给 ArticleReader -->
    <ArticleReader v-else-if="article" :article="article" :back-to="backTo" />

    <!-- 就这条问：带着这篇文章打开助手 -->
    <div v-if="article" class="mt-8 flex items-center gap-3 flex-wrap">
      <button
        type="button"
        class="border-2 border-vermillion px-4 py-2 font-serif text-[13px] tracking-[0.16em] text-vermillion transition-colors hover:bg-vermillion hover:text-paper-soft"
        @click="askAboutThis"
      >
        问 这 一 条
      </button>
      <span class="font-serif text-[13px] text-ink-mute">
        问问它：这条和我的岗位有关吗？
      </span>
    </div>

    <!-- 错误状态 -->
    <div v-else class="py-24 text-center">
      <span class="seal-square seal-square--tilt-r">无</span>
      <h2 class="font-serif font-black text-[clamp(1.6rem,2.2vw,2.2rem)] leading-[1.25] mt-7 tracking-[0.06em] text-balance">
        该文已不在卷中
      </h2>
      <p class="font-serif text-[15px] text-ink-mute mt-4 max-w-[28rem] mx-auto text-pretty">
        这篇文章可能已被删除，或链接已失效。请返回资讯列表继续翻阅。
      </p>
      <div class="mt-9">
        <NuxtLink :to="backTo" class="btn btn--ink">
          返 回 资 讯 列 表
          <span class="arrow">→</span>
        </NuxtLink>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { articleApi } from '~/app/lib/api'
import ArticleReader from '~/app/components/article/ArticleReader.vue'
import { useAssistant } from '~/composables/useAssistant'
import { buildListLink, parseListState } from '~/app/lib/articleListState'
import type { Article } from '~/types/article'

definePageMeta({ layout: 'default' })

const route = useRoute()

const article = ref<Article | null>(null)
const loading = ref(true)

/**
 * 「返回资讯列表」的目标地址。
 * 列表页把页码 / 分类 / 搜索词写进了 URL（?page=3&category=ai），
 * 这里原样带回列表页 —— 否则返回永远落在第 1 页。
 */
const backTo = computed(() => buildListLink(parseListState(route.query as Record<string, any>)))

// 助手跟文章打通：把这篇塞进上下文，用户问「这条」时助手知道是哪条
const { setContext, toggle, open: assistantOpen } = useAssistant()

/** 把当前文章转成助手的上下文。 */
function toContext(a: Article) {
  return {
    type: 'article',
    id: a.id,
    title: a.title,
    summary: a.summary,
    depth_level: a.depth_level,
    ai_directness: a.ai_directness,
    confidence: a.ai_confidence,
    key_points: a.key_points,
    profession_impacts: a.profession_impacts
  }
}

/** 「问这一条」：带着这篇文章打开助手 */
function askAboutThis() {
  if (article.value) {
    setContext(toContext(article.value))
  }
  assistantOpen.value = true
}

onMounted(async () => {
  const id = route.params.id as string
  if (!id) { loading.value = false; return }
  try {
    const data: any = await articleApi.getById(id)
    if (data && (data as Article).id) {
      article.value = data as Article
      setContext(toContext(article.value))
    }
  } catch (err) {
    console.error('Failed to fetch article:', err)
  } finally {
    loading.value = false
  }
})

// 离开文章页时清掉上下文 —— 别让下一篇文章继承上一篇
onBeforeUnmount(() => {
  setContext(null)
})
</script>
