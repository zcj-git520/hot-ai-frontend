<script setup lang="ts">
import UsersContent from '~/app/components/admin/users/UsersContent.vue'

definePageMeta({
  layout: 'admin',
  middleware: 'admin-auth',
})
</script>

<template>
  <UsersContent />
</template>
