<script setup lang="ts">
import ArticlesContent from '~/app/components/admin/articles/ArticlesContent.vue'

definePageMeta({
  layout: 'admin',
  middleware: 'admin-auth',
})
</script>

<template>
  <ArticlesContent />
</template>
