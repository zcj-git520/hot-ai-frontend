<script setup lang="ts">
definePageMeta({
  layout: false,
  middleware: defineNuxtRouteMiddleware(() =>
    navigateTo('/admin/courses', { replace: true })
  ),
})
</script>

<template>
  <div />
</template>
