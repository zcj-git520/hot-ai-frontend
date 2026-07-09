<script setup lang="ts">
import ProfessionsContent from '~/app/components/admin/professions/ProfessionsContent.vue'

definePageMeta({
  layout: 'admin',
  middleware: 'admin-auth',
})
</script>

<template>
  <ProfessionsContent />
</template>
