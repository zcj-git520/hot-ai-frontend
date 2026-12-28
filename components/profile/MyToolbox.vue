<template>
  <section id="toolbox" class="border-t-2 border-ink pt-6" data-testid="my-toolbox">
    <div class="flex items-center gap-3 mb-3">
      <span class="font-serif font-black text-seal text-[1.4rem] leading-none tracking-[0.04em]">叁</span>
      <h3 class="font-serif font-bold text-[18px] tracking-[0.06em]">我的工具箱</h3>
    </div>

    <p class="-mt-1 mb-5 font-serif text-[14px] text-ink-mute">
      你在工具库里收藏的工具（仅 type=tool）；点开可查看用法与详情。
    </p>

    <div v-if="loading" class="toolbox-state" aria-busy="true">正在整理工具箱…</div>

    <div v-else-if="!items.length" class="toolbox-state">
      还没有收藏工具 —— 去
      <NuxtLink to="/tools" class="underline-draw text-ink">工具库</NuxtLink>
      逛逛，点「☆ 收藏」就会出现在这里。
    </div>

    <div v-else class="toolbox-grid">
      <div
        v-for="item in items"
        :key="item.toolId"
        class="toolbox-card"
        :data-tool-id="item.toolId"
      >
        <NuxtLink
          v-if="item.linked"
          :to="`/tools/${item.slug}`"
          class="toolbox-card__main no-underline-on-hover"
        >
          <span class="toolbox-card__icon" aria-hidden="true">{{ item.icon }}</span>
          <span class="toolbox-card__body">
            <span class="toolbox-card__top">
              <span class="toolbox-card__name">{{ item.name }}</span>
              <span v-if="pricingLabel(item.pricingModel)" class="toolbox-card__price">
                {{ pricingLabel(item.pricingModel) }}
              </span>
            </span>
            <span class="toolbox-card__rating">暂无评测</span>
          </span>
          <span class="toolbox-card__arrow" aria-hidden="true">→</span>
        </NuxtLink>

        <div v-else class="toolbox-card__main toolbox-card__main--plain">
          <span class="toolbox-card__icon" aria-hidden="true">{{ item.icon }}</span>
          <span class="toolbox-card__body">
            <span class="toolbox-card__top">
              <span class="toolbox-card__name">{{ item.name }}</span>
              <span v-if="pricingLabel(item.pricingModel)" class="toolbox-card__price">
                {{ pricingLabel(item.pricingModel) }}
              </span>
            </span>
            <span class="toolbox-card__rating">暂无评测</span>
          </span>
        </div>

        <button
          v-if="item.favoriteId"
          type="button"
          class="toolbox-card__remove"
          :disabled="removingId === item.favoriteId"
          @click="onRemove(item)"
        >
          取消收藏
        </button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { PRICING_LABEL } from '~/app/lib/toolListState'
import type { ToolboxItem } from '~/app/lib/toolFavoritesView'

withDefaults(
  defineProps<{
    items: ToolboxItem[]
    loading?: boolean
    removingId?: string | null
  }>(),
  { loading: false, removingId: null }
)

const emit = defineEmits<{
  (e: 'remove', item: ToolboxItem): void
}>()

function pricingLabel(model?: string): string {
  if (!model) return ''
  return (PRICING_LABEL as Record<string, string>)[model] || model
}

function onRemove(item: ToolboxItem) {
  emit('remove', item)
}
</script>

<style scoped>
.toolbox-state {
  padding: 1.5rem 1rem;
  border: 1px dashed var(--rule-soft);
  border-radius: 3px;
  font-family: 'Noto Serif SC', serif;
  font-size: 13.5px;
  color: var(--ink-mute);
  text-align: center;
}
.toolbox-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 0.75rem;
}
.toolbox-card {
  display: flex;
  align-items: stretch;
  gap: 0.5rem;
  border: 1px solid var(--rule-soft);
  border-top: 2px solid var(--ink);
  border-radius: 3px;
  background: var(--paper-soft);
  padding: 0.65rem 0.75rem;
  transition: border-color 160ms ease;
}
.toolbox-card:hover { border-color: var(--ink); }
.toolbox-card__main {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex: 1;
  min-width: 0;
  color: var(--ink);
  text-decoration: none;
}
.toolbox-card__main--plain { cursor: default; opacity: 0.8; }
.toolbox-card__icon {
  flex-shrink: 0;
  width: 2.1rem;
  height: 2.1rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--ink);
  font-size: 1.05rem;
  line-height: 1;
}
.toolbox-card__body {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  min-width: 0;
  flex: 1;
}
.toolbox-card__top {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  min-width: 0;
}
.toolbox-card__name {
  font-family: 'Noto Serif SC', serif;
  font-weight: 700;
  font-size: 14px;
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.toolbox-card__price {
  flex-shrink: 0;
  padding: 0.05rem 0.35rem;
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 10px;
  letter-spacing: 0.04em;
  color: var(--ink-mute);
  border: 1px solid var(--rule-soft);
  border-radius: 2px;
  white-space: nowrap;
}
.toolbox-card__rating {
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 10.5px;
  letter-spacing: 0.04em;
  color: var(--ink-mute);
}
.toolbox-card__arrow { flex-shrink: 0; color: var(--vermillion); font-size: 13px; }
.toolbox-card__remove {
  flex-shrink: 0;
  align-self: center;
  padding: 0.3rem 0.55rem;
  font: inherit;
  font-family: 'Noto Serif SC', serif;
  font-size: 11.5px;
  color: var(--ink-mute);
  background: transparent;
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
  cursor: pointer;
  white-space: nowrap;
  transition: all 160ms ease;
}
.toolbox-card__remove:hover:not(:disabled) {
  color: var(--vermillion);
  border-color: var(--vermillion);
}
.toolbox-card__remove:disabled { opacity: 0.45; cursor: not-allowed; }
</style>
