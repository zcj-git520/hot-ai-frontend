<template>
  <div class="flex-1 overflow-y-auto px-5 py-5">
    <!-- 空态 -->
    <div v-if="!messages.length && !streaming" class="py-12 text-center">
      <div class="mx-auto mb-5 w-9 h-9 flex items-center justify-center border-2 border-vermillion text-vermillion font-serif text-[15px] leading-none">
        问
      </div>
      <p class="font-serif font-bold text-[15px] tracking-[0.08em] text-ink">问问顾问</p>
      <p class="mt-3 font-serif text-[13px] leading-[1.9] text-ink-mute">
        它查的是站内数据 —— 职业风险指数、资讯、工具库
      </p>
      <ul class="mt-5 space-y-1.5 text-left max-w-[16rem] mx-auto">
        <li v-for="q in SUGGESTIONS" :key="q" class="font-serif text-[13px] text-ink-mute">
          <span class="mr-1.5 font-mono text-[11px] text-vermillion">·</span>{{ q }}
        </li>
      </ul>
    </div>

    <!-- 消息 -->
    <div v-for="(m, i) in messages" :key="i" class="mb-6 last:mb-0">
      <!-- 问 -->
      <div v-if="m.role === 'user'" class="flex gap-2.5">
        <span class="shrink-0 mt-[3px] font-mono text-[10px] uppercase tracking-[0.2em] text-vermillion">问</span>
        <p class="font-serif text-[14.5px] leading-[1.85] font-bold text-ink">{{ m.content }}</p>
      </div>

      <!-- 答 -->
      <template v-else>
        <hr class="rule-soft my-4" />
        <div class="flex gap-2.5">
          <span class="shrink-0 mt-[3px] font-mono text-[10px] uppercase tracking-[0.2em] text-ink-mute">答</span>
          <div class="min-w-0 flex-1">
            <p class="font-serif text-[14.5px] leading-[1.95] text-ink whitespace-pre-wrap">{{ m.content }}</p>

            <!-- 思考链路：这一轮查了什么 -->
            <div
              v-if="m.steps && m.steps.length"
              class="mt-4 border-l-2 border-vermillion/40 pl-3"
            >
              <div class="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-mute">
                查阅记录
              </div>
              <ol class="mt-1.5 space-y-1">
                <li
                  v-for="(s, si) in m.steps"
                  :key="si"
                  class="font-serif text-[12.5px] leading-[1.7] text-ink-mute"
                >
                  <span class="mr-1.5 font-mono text-[11px] text-vermillion">·</span>{{ toolLabel(s) }}
                </li>
              </ol>
            </div>
          </div>
        </div>
      </template>
    </div>

    <!-- 正在生成 -->
    <div v-if="streaming" class="mb-6">
      <hr class="rule-soft my-4" />
      <div class="flex gap-2.5">
        <span class="shrink-0 mt-[3px] font-mono text-[10px] uppercase tracking-[0.2em] text-ink-mute">答</span>
        <div class="min-w-0 flex-1">
          <p class="font-serif text-[14.5px] leading-[1.95] text-ink whitespace-pre-wrap">{{ streamingText }}</p>
          <span v-if="!streamingText" class="inline-block w-2 h-4 bg-vermillion/60 align-middle animate-pulse" />
        </div>
      </div>

      <!-- 实时思考链路 -->
      <div v-if="liveSteps.length" class="mt-4 ml-[38px] border-l-2 border-vermillion/40 pl-3">
        <div class="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-mute">查阅记录</div>
        <ol class="mt-1.5 space-y-1">
          <li
            v-for="(s, si) in liveSteps"
            :key="si"
            class="font-serif text-[12.5px] leading-[1.7] text-ink-mute"
          >
            <span class="mr-1.5 font-mono text-[11px] text-vermillion">·</span>{{ toolLabel(s) }}
          </li>
        </ol>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { toolLabel, type AssistantMessage } from '~/composables/useAssistant'

const SUGGESTIONS = [
  '客服这个岗位危险吗？',
  '设计师的风险指数是多少？',
  '这条资讯和我的工作有关吗？',
  '有什么 AI 工具能用？'
]

defineProps<{
  messages: AssistantMessage[]
  streaming: boolean
  streamingText: string
  liveSteps: string[]
}>()
</script>
