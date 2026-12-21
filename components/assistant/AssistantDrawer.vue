<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-50 flex justify-end">
      <div class="absolute inset-0 bg-ink/45" @click="emit('close')" />

      <aside
        class="relative flex h-full w-full max-w-lg flex-col border-l-2 border-ink bg-paper shadow-[-10px_0_28px_rgba(26,23,20,0.14)]"
      >
        <!-- 刊头 -->
        <header class="shrink-0 border-b-2 border-ink px-5 pb-3 pt-4">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="font-mono text-[10px] uppercase tracking-[0.22em] text-ink-mute">
                Ask The Editor
              </div>
              <h2 class="mt-1 font-serif font-black text-[17px] tracking-[0.2em] text-ink">
                AI 助 手
              </h2>
            </div>

            <div class="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                class="border border-ink px-2 py-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-ink transition-colors hover:bg-ink hover:text-paper"
                @click="emit('new')"
              >
                新会话
              </button>
              <button
                type="button"
                class="border border-ink px-2 py-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-ink transition-colors hover:bg-vermillion hover:border-vermillion hover:text-paper-soft"
                @click="emit('clear')"
              >
                清空
              </button>
              <button
                type="button"
                class="ml-1 px-1.5 py-1 font-serif text-[15px] leading-none text-ink-mute transition-colors hover:text-vermillion"
                aria-label="关闭"
                @click="emit('close')"
              >
                ✕
              </button>
            </div>
          </div>
        </header>

        <!-- 历次会话：看得见，才能清得掉 -->
        <details
          v-if="conversations.length || visibleConversations.length"
          class="shrink-0 border-b border-rule-soft bg-paper-soft/40"
        >
          <summary
            class="cursor-pointer list-none px-5 py-2 font-mono text-[10px] uppercase tracking-[0.2em] text-ink-mute transition-colors hover:text-vermillion"
          >
            历次会话 · {{ visibleConversations.length }}
          </summary>
          <ul class="max-h-28 overflow-y-auto px-5 pb-2">
            <li
              v-for="c in visibleConversations"
              :key="c.id"
              class="flex items-center gap-2 border-b border-rule-soft/60 py-1 last:border-b-0"
              :class="c.id === conversationId ? 'text-vermillion' : 'text-ink-mute'"
            >
              <button
                type="button"
                class="flex-1 truncate text-left font-serif text-[12.5px]"
                @click="emit('open', c.id)"
              >
                {{ c.title || '未命名会话' }}
              </button>
              <button
                type="button"
                class="shrink-0 px-1 text-[12px] leading-none text-ink-mute transition-colors hover:text-vermillion"
                aria-label="删除该会话"
                @click="emit('remove', c.id)"
              >
                ✕
              </button>
            </li>
          </ul>
        </details>

        <MessageList
          :messages="messages"
          :streaming="streaming"
          :streaming-text="streamingText"
          :live-steps="liveSteps"
          :context="context"
          :degraded="degraded"
          :summary="summary"
          :summary-upto="summaryUpto"
          @send="onSend"
        />

        <Composer :streaming="streaming" :error="error" @send="onSend" />
      </aside>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import MessageList from './MessageList.vue'
import Composer from './Composer.vue'
import type {
  AssistantContext,
  AssistantConversation,
  AssistantMessage,
  AssistantStep
} from '~/composables/useAssistant'

defineProps<{
  open: boolean
  messages: AssistantMessage[]
  streaming: boolean
  streamingText: string
  liveSteps: AssistantStep[]
  error: string
  conversations: AssistantConversation[]
  visibleConversations: AssistantConversation[]
  conversationId: string
  context?: AssistantContext | null
  degraded?: boolean
  summary?: string
  summaryUpto?: number
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'send', text: string): void
  (e: 'new'): void
  (e: 'clear'): void
  (e: 'open', id: string): void
  (e: 'remove', id: string): void
}>()

function onSend(text: string) {
  emit('send', text)
}
</script>
