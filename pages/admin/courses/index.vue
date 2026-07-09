<script setup lang="ts">
import CoursesContent from '~/app/components/admin/courses/CoursesContent.vue'

definePageMeta({
  layout: 'admin',
  middleware: 'admin-auth',
})
</script>

<template>
  <CoursesContent />
</template>
