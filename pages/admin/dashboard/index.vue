<script setup lang="ts">
import { onMounted } from 'vue'
import { useAdminStats } from '~/app/composables/useAdminStats'
import DashboardContent from '~/app/components/admin/dashboard/DashboardContent.vue'

definePageMeta({
  layout: 'admin',
  middleware: 'admin-auth',
})

const { stats, pending, refresh } = useAdminStats()

onMounted(refresh)
</script>

<template>
  <DashboardContent :stats="stats" :pending="pending" />
</template>
