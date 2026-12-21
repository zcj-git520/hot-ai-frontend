<template>
  <aside class="rc">
    <div class="rc__cap">
      <span class="rc__tag">为你推荐</span>
      <span v-if="profession" class="rc__sub">基于你的职业「{{ profession }}」</span>
    </div>

    <!-- 有职业 → 调 /api/ai/recommend（学习规划师子代理） -->
    <template v-if="profession">
      <div v-if="loading" class="rc__state">正在生成推荐…</div>
      <div v-else-if="error" class="rc__state">
        <p>{{ error }}</p>
        <button type="button" class="rc__btn" @click="load">重 试</button>
      </div>
      <template v-else-if="text">
        <p class="rc__text">{{ text }}</p>
        <div class="rc__foot">由 学习规划师 · 子代理 生成</div>
      </template>
    </template>

    <!-- 没填职业 → 引导去个人中心填 -->
    <p v-else class="rc__hint">
      在<NuxtLink to="/profile" class="rc__link">个人中心</NuxtLink>填上你的职业，这里就会按你的情况推荐学习路径。
    </p>
  </aside>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { aiApi } from '~/app/lib/api'

const props = defineProps<{ profession?: string }>()

const loading = ref(false)
const error = ref('')
const text = ref('')

async function load() {
  if (!props.profession) return
  loading.value = true
  error.value = ''
  text.value = ''
  try {
    const res: any = await aiApi.recommend({ user_profession: props.profession })
    const paths = Array.isArray(res?.learning_paths) ? res.learning_paths : []
    text.value = String(paths[0]?.summary || '').trim()
    if (!text.value) error.value = '推荐内容为空，请重试'
  } catch (e: any) {
    error.value = e?.message || '生成推荐失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

onMounted(load)
watch(() => props.profession, (p) => { if (p) load() })
</script>

<style scoped>
.rc {
  border: 1px solid var(--rule-soft, #C9C0B0);
  border-left: 4px solid var(--vermillion, #B5202A);
  background: var(--paper-soft, #F7F1E0);
  padding: 16px 18px;
}
.rc__cap { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; }
.rc__tag {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 10px;
  letter-spacing: 0.14em;
  color: var(--vermillion, #B5202A);
  border: 1px solid var(--vermillion, #B5202A);
  padding: 1px 6px;
}
.rc__sub { font-size: 12px; color: var(--ink-mute, #6B6155); }
.rc__state { font-size: 13px; color: var(--ink-mute, #6B6155); }
.rc__text {
  font-family: 'Noto Serif SC', serif;
  font-size: 13.5px;
  line-height: 1.9;
  color: var(--ink-soft, #2E2823);
  white-space: pre-wrap;
  margin: 0;
}
.rc__foot {
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px dashed var(--rule-faint, #D9CDB0);
  font-size: 11px;
  color: var(--ink-faint, #9A8E7E);
}
.rc__hint { font-size: 13px; color: var(--ink-mute, #6B6155); line-height: 1.8; margin: 0; }
.rc__link { color: var(--vermillion, #B5202A); text-decoration: underline; }
.rc__btn {
  margin-top: 6px;
  border: 1px solid var(--ink, #1A1714);
  background: transparent;
  padding: 3px 12px;
  font-size: 12px;
  cursor: pointer;
}
</style>
