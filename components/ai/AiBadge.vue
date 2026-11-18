<template>
  <div
    v-if="visible"
    class="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] tracking-[0.14em] uppercase"
    :class="weak ? 'text-ink-mute' : 'text-ink'"
  >
    <span v-if="directnessLabel" class="inline-flex items-center gap-1.5">
      <span class="inline-block h-1.5 w-1.5 rounded-full" :class="dotClass" />
      {{ directnessLabel }}
    </span>
    <span v-if="showDepthSep" class="text-ink-mute">·</span>
    <span v-if="depthLabel">{{ depthLabel }}</span>
    <span v-if="showConfidenceSep" class="text-ink-mute">·</span>
    <span v-if="confidenceLabel" :class="weak ? '' : 'text-vermillion'">
      置信度 {{ confidenceLabel }}
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    directness?: string
    depthLevel?: string
    confidence?: number
  }>(),
  { directness: '', depthLevel: '', confidence: 0 }
)

const DIRECTNESS_LABELS: Record<string, string> = {
  direct: 'AI 直击',
  indirect: 'AI 相关',
  unrelated: 'AI 无关'
}

const DEPTH_LABELS: Record<string, string> = {
  surface: '表层快讯',
  technical: '技术解析',
  research: '研究级'
}

const directnessLabel = computed(
  () => DIRECTNESS_LABELS[props.directness] || ''
)
const depthLabel = computed(() => DEPTH_LABELS[props.depthLevel] || '')

// 置信度 < 0.6 时用弱化色 —— 提示这条判断把握不大
const weak = computed(() => props.confidence > 0 && props.confidence < 0.6)
const confidenceLabel = computed(() =>
  props.confidence > 0 ? `${Math.round(props.confidence * 100)}%` : ''
)

// 分隔点只插在两个「可见文案」之间 —— directness 缺失时不能出现「· 表层快讯」这种开头的顿号，
// 也不能出现「表层快讯置信度 95%」这种两段文案粘在一起的情况
const showDepthSep = computed(
  () => !!directnessLabel.value && !!depthLabel.value
)
const showConfidenceSep = computed(
  () =>
    !!confidenceLabel.value &&
    (!!depthLabel.value || !!directnessLabel.value)
)

// 三个字段全空就不渲染 —— 存量未补跑的文章不该出现空的徽章行
const visible = computed(
  () => !!(directnessLabel.value || depthLabel.value || confidenceLabel.value)
)

const dotClass = computed(() => {
  if (props.directness === 'unrelated' || props.directness === 'indirect') {
    return 'bg-ink-mute'
  }
  return 'bg-vermillion'
})
</script>
