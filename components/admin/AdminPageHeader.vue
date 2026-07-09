<script setup lang="ts">
defineProps<{
  seal?: string       // 单字符印章: 「职」「课」「工」…
  kicker?: string     // 编辑台 · PROFESSIONS / COURSES / …
  title: string
  subtitle?: string
}>()
</script>

<template>
  <header class="page-header">
    <div class="kicker-row">
      <span v-if="seal" class="seal-square seal-square--tilt-l">{{ seal }}</span>
      <span v-if="kicker" class="kicker kicker--ink">{{ kicker }}</span>
    </div>
    <div class="title-row">
      <div class="title-block">
        <h1 class="headline headline--lg">{{ title }}</h1>
        <p v-if="subtitle" class="deck">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="actions-block">
        <slot name="actions" />
      </div>
    </div>
    <hr class="rule-cinnabar rule-cinnabar--mt" />
  </header>
</template>

<style scoped>
.page-header {
  margin-bottom: 2rem;
}
.kicker-row {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  margin-bottom: 0.75rem;
}
.title-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1.5rem;
  flex-wrap: wrap;
}
.title-block {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  max-width: 56rem;
}
.actions-block {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  flex-shrink: 0;
}
.rule-cinnabar--mt {
  margin-top: 1.25rem;
}
</style>