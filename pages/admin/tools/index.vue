<script setup lang="ts">
import ToolsContent from '~/app/components/admin/tools/ToolsContent.vue'

definePageMeta({
  layout: 'admin',
  middleware: 'admin-auth',
})
</script>

<template>
  <ToolsContent />
</template>
