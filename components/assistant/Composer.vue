<template>
  <form class="shrink-0 border-t border-rule-soft px-5 pb-4 pt-3" @submit.prevent="submit">
    <label class="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-mute" for="assistant-input">
      你的问题
    </label>
    <textarea
      id="assistant-input"
      v-model="text"
      rows="2"
      placeholder="问点什么…"
      class="mt-1.5 w-full resize-none border-b-2 border-ink bg-transparent pb-2 pt-1 font-serif text-[15px] leading-[1.7] text-ink placeholder:text-ink-mute/70 focus:outline-none"
      @keydown.enter.exact.prevent="submit"
    />

    <div class="mt-2.5 flex items-center justify-between gap-3">
      <span v-if="error" class="font-mono text-[10.5px] text-vermillion">{{ error }}</span>
      <span v-else class="font-mono text-[10.5px] tracking-[0.1em] text-ink-mute">
        Enter 发送 · Shift+Enter 换行
      </span>
      <button
        type="submit"
        class="shrink-0 border-2 border-ink bg-ink px-4 py-1.5 font-serif text-[12.5px] tracking-[0.16em] text-paper transition-colors hover:bg-vermillion hover:border-vermillion disabled:opacity-40 disabled:hover:bg-ink disabled:hover:border-ink"
        :disabled="streaming || !text.trim()"
      >
        {{ streaming ? '回答中…' : '发 送' }}
      </button>
    </div>
  </form>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{ streaming: boolean; error: string }>()
const emit = defineEmits<{ (e: 'send', text: string): void }>()

const text = ref('')

function submit() {
  const t = text.value.trim()
  if (!t || props.streaming) return
  text.value = ''
  emit('send', t)
}
</script>
