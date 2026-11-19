<template>
  <!--
    右侧竖排签条 —— 从页面右缘探出的朱红印泥条。
    之前那个右下角圆标在宣纸底色上几乎隐形，而且怎么看都像浮窗插件；
    竖排签条贴边凸出 46px，是版面的一部分，一眼就能看见。
  -->
  <button
    v-if="!open"
    type="button"
    class="group fixed right-0 top-1/2 z-40 flex h-[152px] w-[46px] -translate-y-1/2 items-center justify-center bg-vermillion text-paper-soft shadow-[3px_0_12px_rgba(26,23,20,0.14)] transition-all duration-200 ease-out hover:bg-vermillion-deep hover:shadow-[5px_0_18px_rgba(26,23,20,0.22)] focus:outline-none focus-visible:ring-2 focus-visible:ring-vermillion focus-visible:ring-offset-2"
    aria-label="打开 AI 助手"
    @click="emit('toggle')"
  >
    <span
      class="font-serif text-[15px] font-bold leading-none tracking-[0.36em] [writing-mode:vertical-rl] [text-orientation:upright]"
    >
      AI 顾问
    </span>
  </button>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ open?: boolean }>(), { open: false })
const emit = defineEmits<{ (e: 'toggle'): void }>()
</script>
