<template>
  <section class="rpb">
    <div v-if="kicker" class="kicker kicker--indigo">{{ kicker }}</div>
    <div v-if="!paths.length" class="rpb__empty">
      <p class="font-serif italic">暂无推荐路径</p>
    </div>
    <ul v-else class="rpb__list">
      <li v-for="(p, i) in paths.slice(0, 3)" :key="p.id ?? i" class="rpb__item">
        <span class="rpb__num">{{ ['壹','贰','叁'][i] || (i + 1) }}</span>
        <div>
          <div class="rpb__title">{{ p.title }}</div>
          <div class="rpb__meta">
            {{ p.difficulty_label || '入门' }} · {{ p.chapter_count || 0 }} 章
            <span v-if="p.estimated_days"> · 约 {{ p.estimated_days }} 天</span>
          </div>
        </div>
      </li>
    </ul>
    <div v-if="paths.length && allHref" class="rpb__more">
      <NuxtLink :to="allHref" class="underline-draw">查看全部 →</NuxtLink>
    </div>
  </section>
</template>

<script setup lang="ts">
defineProps<{
  paths: Array<{
    id?: number | string
    title: string
    difficulty_label?: string
    chapter_count?: number
    estimated_days?: number
  }>
  kicker?: string
  allHref?: string
}>()
</script>

<style scoped>
.rpb__list { list-style: none; margin: 0; padding: 0; }
.rpb__item {
  display: flex; gap: 12px; align-items: flex-start;
  border: 1px solid var(--rule-soft, #C9C0B0);
  padding: 12px; margin-bottom: 8px;
}
.rpb__num {
  font-family: 'Noto Serif SC', serif;
  font-weight: 900;
  color: var(--vermillion, #B5202A);
  font-size: 1.6rem;
  line-height: 1;
  width: 28px;
}
.rpb__title { font-weight: 600; }
.rpb__meta { font-size: 12px; color: var(--ink-mute, #7A6B5A); margin-top: 4px; }
.rpb__more { text-align: right; padding-top: 8px; border-top: 1px dashed var(--rule-soft, #C9C0B0); }
.rpb__empty { font-size: 14px; color: var(--ink-mute, #7A6B5A); }
</style>
