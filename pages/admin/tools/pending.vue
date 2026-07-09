<script setup lang="ts">
// /admin/tools/pending → /admin/tools?review_status=pending
await navigateTo('/admin/tools?review_status=pending', { replace: true })
</script>