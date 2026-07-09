<script setup lang="ts">
// /admin 老入口：兼容 ?tab=foo 跳转，否则默认 /admin/dashboard
definePageMeta({
  middleware: 'admin-auth',
})

const route = useRoute()
if (route.query.tab) {
  await navigateTo('/admin/' + route.query.tab, { replace: true })
} else {
  await navigateTo('/admin/dashboard', { replace: true })
}
</script>

<template>
  <div />
</template>
