<template>
  <form class="border-t border-rule-soft px-5 py-4" @submit.prevent="submit">
    <textarea
      v-model="text"
      rows="2"
      placeholder="问点什么…"
      class="w-full resize-none border-b border-rule-soft bg-transparent py-2 font-serif text-[15px] focus:border-ink focus:outline-none"
      @keydown.enter.exact.prevent="submit"
    />
    <div class="mt-2 flex items-center justify-between">
      <span v-if="error" class="font-mono text-[11px] text-vermillion">{{ error }}</span>
      <span v-else class="font-mono text-[11px] text-ink-mute">Enter 发送</span>
      <button type="submit" class="btn btn--ink btn--sm" :disabled="streaming || !text.trim()">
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
