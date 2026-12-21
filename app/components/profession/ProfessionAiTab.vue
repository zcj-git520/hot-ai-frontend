<template>
  <div class="pat">
    <!-- 加载：这是一次模型调用，可能要几秒 -->
    <div v-if="loading" class="pat__state">
      <span class="seal-square seal-square--tilt-l">析</span>
      <p class="mt-5 font-serif italic">正在生成 AI 解读…</p>
    </div>

    <div v-else-if="error" class="pat__state">
      <span class="seal-square seal-square--tilt-r">错</span>
      <p class="mt-4 font-serif italic text-ink-mute">{{ error }}</p>
      <button type="button" class="btn btn--ghost mt-6" @click="load">重 试</button>
    </div>

    <section v-else-if="data" class="pat__card">
      <div class="pat__cap">
        <span class="pat__tag">AI 解读</span>
        <span class="pat__sub">职业分析师 · 子代理</span>
      </div>

      <p class="pat__text">{{ data.analysis }}</p>

      <ul v-if="data.recommendations && data.recommendations.length" class="pat__recs">
        <li v-for="(r, i) in data.recommendations" :key="i">{{ r }}</li>
      </ul>

      <div class="pat__foot">
        以上为 AI 生成的风险解读，仅供参考 ·
        <button type="button" class="pat__again" @click="load">重新生成</button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { aiApi } from '~/app/lib/api'

const props = defineProps<{ profession: any }>()

const loading = ref(true)
const error = ref('')
const data = ref<any>(null)

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res: any = await aiApi.analysis(String(props.profession?.name || ''))
    data.value = res || null
    if (!data.value?.analysis) error.value = 'AI 解读为空，请重试'
  } catch (e: any) {
    error.value = e?.message || 'AI 解读失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.pat { padding: 8px 0 32px; }
.pat__state { padding: 48px 32px; text-align: center; }
.pat__card {
  border: 1px solid var(--rule-soft, #C9C0B0);
  background: var(--paper-soft, #F7F1E0);
  padding: 22px 24px;
}
.pat__cap { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
.pat__tag {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 10px;
  letter-spacing: 0.14em;
  color: var(--vermillion, #B5202A);
  border: 1px solid var(--vermillion, #B5202A);
  padding: 1px 6px;
}
.pat__sub { font-size: 12px; color: var(--ink-mute, #6B6155); }
.pat__text {
  font-family: 'Noto Serif SC', serif;
  font-size: 15px;
  line-height: 1.95;
  color: var(--ink, #1A1714);
  white-space: pre-wrap;
  margin: 8px 0 0;
}
.pat__recs { margin: 12px 0 0 1.1em; padding: 0; font-family: 'Noto Serif SC', serif; font-size: 14.5px; line-height: 1.9; }
.pat__foot {
  margin-top: 16px;
  padding-top: 10px;
  border-top: 1px dashed var(--rule-faint, #D9CDB0);
  font-size: 12px;
  color: var(--ink-faint, #9A8E7E);
}
.pat__again {
  border: 0;
  background: transparent;
  padding: 0;
  font-size: 12px;
  color: var(--vermillion, #B5202A);
  cursor: pointer;
  text-decoration: underline;
}
</style>
