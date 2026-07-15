<template>
  <div class="plt">
    <div v-if="loading" class="plt__loading">
      <div v-for="i in 3" :key="i" class="plt__skeleton" />
    </div>
    <div v-else-if="error" class="plt__error">
      <p class="font-serif italic">加载失败：{{ error }}</p>
      <button class="btn btn--ghost mt-4" @click="retry">重 试</button>
    </div>
    <RecommendedPathsBrief
      v-else
      :paths="paths"
      kicker="推 荐 路 径 TOP 3"
      :all-href="allHref"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onActivated, onMounted } from 'vue'
import RecommendedPathsBrief from './RecommendedPathsBrief.vue'
import { learningPathApi } from '~/lib/api'
import type { LearningPathBriefItem } from '~/app/types/learning-path'

const props = defineProps<{ professionId: number | string; allHref: string }>()

const paths = ref<LearningPathBriefItem[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
let loaded = false

async function load() {
  loading.value = true
  error.value = null
  try {
    // pageSize=100 chosen to fit current corpus (~12-30 paths total);
    // revisit if the path library grows past this.
    const res: any = await learningPathApi.getList({ page: 1, pageSize: 100 })
    const list: any[] = res?.paths || res?.list || res?.data?.list || res?.data?.paths || []
    // 客户端过滤：包含 profession_id 标记的优先，否则显示最近 N 条
    const filtered = Array.isArray(list) ? list.filter((p: any) => {
      if (Array.isArray(p.profession_ids)) return p.profession_ids.includes(Number(props.professionId))
      if (p.profession_id) return p.profession_id === Number(props.professionId)
      return false
    }) : []
    paths.value = (filtered.length ? filtered.slice(0, 6) : (Array.isArray(list) ? list.slice(0, 6) : [])) as LearningPathBriefItem[]
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : '加载失败'
  } finally {
    loading.value = false
    loaded = true
  }
}

function retry() { loaded = false; load() }

// 若 ProfessionTabs 用了 <KeepAlive>，onActivated 在切回时触；如果没用，onMounted 触发即可
onMounted(() => { if (!loaded) load() })
onActivated(() => { /* 切回时使用缓存，不重拉 */ })

defineExpose({ reload: load })
</script>

<style scoped>
.plt { padding: 32px; }
.plt__loading { display: grid; gap: 12px; }
.plt__skeleton {
  height: 64px;
  background: var(--paper-deep, #F0E9DA);
  border: 1px solid var(--rule-soft, #C9C0B0);
}
.plt__error { text-align: center; padding: 32px; color: var(--ink-mute, #7A6B5A); }
</style>