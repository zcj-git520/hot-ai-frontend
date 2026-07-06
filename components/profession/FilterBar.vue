<template>
  <div class="fb">
    <!-- 检索 -->
    <div class="fb__search">
      <label class="label">检 索 · Search</label>
      <div class="fb__search-row">
        <input
          v-model="keywordModel"
          type="text"
          class="field"
          placeholder="如：客服 / 设计师 / 文案"
          @keyup.enter="$emit('search')"
        />
        <button
          v-if="keyword"
          type="button"
          class="btn btn--ghost btn--sm"
          @click="keywordModel = ''"
        >
          清 空
        </button>
      </div>
    </div>

    <!-- 风险等级 -->
    <div class="fb__group">
      <span class="label">风险 · Risk</span>
      <div class="fb__btns">
        <button
          v-for="rl in riskOptions"
          :key="rl.value"
          type="button"
          :class="['fb__btn', riskModel === rl.value && 'is-active']"
          @click="riskModel = rl.value"
        >
          {{ rl.label }}
        </button>
      </div>
    </div>

    <!-- 时间窗口 -->
    <div class="fb__group">
      <span class="label">时间窗口 · Timeline</span>
      <div class="fb__btns">
        <button
          v-for="w in windowOptions"
          :key="w.value"
          type="button"
          :class="['fb__btn', windowModel === w.value && 'is-active']"
          @click="windowModel = w.value"
        >
          {{ w.label }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  keyword: string
  riskLevel: string
  timelineWindow: string
}>()
const emit = defineEmits<{
  (e: 'update:keyword', v: string): void
  (e: 'update:riskLevel', v: string): void
  (e: 'update:timelineWindow', v: string): void
  (e: 'search'): void
}>()

const keywordModel = computed({
  get: () => props.keyword,
  set: (v) => emit('update:keyword', v),
})
const riskModel = computed({
  get: () => props.riskLevel,
  set: (v) => emit('update:riskLevel', v),
})
const windowModel = computed({
  get: () => props.timelineWindow,
  set: (v) => emit('update:timelineWindow', v),
})

const riskOptions = [
  { value: 'all',     label: '全 部' },
  { value: 'extreme', label: '极 高' },
  { value: 'high',    label: '高'   },
  { value: 'medium',  label: '中'   },
  { value: 'low',     label: '低'   },
]
const windowOptions = [
  { value: 'all',       label: '全 部' },
  { value: 'short_term', label: '3 年内' },
  { value: 'mid_term',   label: '5 年内' },
  { value: 'long_term',  label: '10 年内' },
]
</script>

<style scoped>
.fb {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1.75rem 2.5rem;
  font-family: 'Noto Serif SC', 'Source Serif 4', STSong, SimSun, serif;
}
@media (min-width: 900px) {
  .fb {
    grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr) minmax(0, 1fr);
    align-items: end;
  }
}
.fb__search-row {
  display: flex;
  align-items: end;
  gap: 0.75rem;
}
.fb__search-row .field { flex: 1; }
.fb__group { min-width: 0; }
.fb__btns {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
.fb__btn {
  font-family: 'Noto Serif SC', serif;
  font-weight: 600;
  font-size: 12.5px;
  letter-spacing: 0.08em;
  padding: 0.5rem 0.85rem;
  border: 1px solid var(--rule-soft);
  background: transparent;
  color: var(--ink);
  cursor: pointer;
  transition:
    background-color var(--t-fast) var(--ease),
    color var(--t-fast) var(--ease),
    border-color var(--t-fast) var(--ease);
  line-height: 1;
}
.fb__btn:hover {
  border-color: var(--ink);
}
.fb__btn.is-active {
  background: var(--ink);
  color: var(--paper-soft);
  border-color: var(--ink);
}
</style>