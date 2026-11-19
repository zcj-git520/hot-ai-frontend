<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-50 flex justify-end">
      <div class="absolute inset-0 bg-ink/30" @click="emit('close')" />
      <aside class="relative flex h-full w-full max-w-md flex-col border-l-2 border-ink bg-paper">
        <header class="flex items-center justify-between border-b-2 border-ink px-5 py-4">
          <h2 class="font-serif font-black tracking-[0.2em] text-[15px]">AI 助 手</h2>
          <button type="button" class="text-ink-mute hover:text-vermillion" @click="emit('close')">
            ✕
          </button>
        </header>

        <MessageList
          :messages="messages"
          :streaming="streaming"
          :streaming-text="streamingText"
          :active-tool="activeTool"
        />

        <Composer :streaming="streaming" :error="error" @send="onSend" />
      </aside>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import MessageList from './MessageList.vue'
import Composer from './Composer.vue'
import type { AssistantMessage } from '~/composables/useAssistant'

defineProps<{
  open: boolean
  messages: AssistantMessage[]
  streaming: boolean
  streamingText: string
  activeTool: string
  error: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'send', text: string): void
}>()

function onSend(text: string) {
  emit('send', text)
}
</script>
