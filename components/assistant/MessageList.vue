<template>
  <div ref="scroller" class="flex-1 overflow-y-auto px-5 py-4 space-y-4">
    <div v-if="!messages.length && !streaming" class="py-10 text-center">
      <p class="font-serif text-[15px] text-ink">问问顾问</p>
      <p class="mt-2 font-serif text-[13px] text-ink-mute">
        可以问：这个岗位危险吗 / 这条资讯和我的工作有关吗 / 有什么工具能用
      </p>
    </div>

    <div
      v-for="(m, i) in messages"
      :key="i"
      class="font-serif text-[14px] leading-[1.8]"
      :class="m.role === 'user' ? 'text-ink font-bold' : 'text-ink'"
    >
      <span
        v-if="m.role === 'user'"
        class="mr-2 font-mono text-[11px] uppercase tracking-[0.14em] text-vermillion"
      >问</span>
      <span
        v-else
        class="mr-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-mute"
      >答</span>
      <span class="whitespace-pre-wrap">{{ m.content }}</span>
    </div>

    <div v-if="streaming" class="font-serif text-[14px] leading-[1.8]">
      <span class="mr-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-mute">答</span>
      <span class="whitespace-pre-wrap">{{ streamingText }}</span>
      <span class="inline-block w-2 h-4 bg-ink-mute align-middle animate-pulse" />
    </div>

    <p v-if="activeTool" class="font-mono text-[11px] text-ink-mute">
      正在查询 {{ activeTool }} …
    </p>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick } from 'vue'
import type { AssistantMessage } from '~/composables/useAssistant'

const props = defineProps<{
  messages: AssistantMessage[]
  streaming: boolean
  streamingText: string
  activeTool: string
}>()

// 滚到底 —— 流式输出时答案在长，不滚就看不到正在写什么
const scroller = ref<HTMLElement | null>(null)

async function scrollToBottom() {
  await nextTick()
  const el = scroller.value
  if (el) el.scrollTop = el.scrollHeight
}

watch(
  () => [props.messages.length, props.streamingText],
  () => scrollToBottom(),
)
</script>
