<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAdminStats } from '~/app/composables/useAdminStats'

// 路由 → 侧栏 key 的映射
// /admin/tools/123 与 /admin/tools 都映射到 'tools'；course-import 是独立 key
const routeToKey: Array<{ prefix: string; key: string }> = [
  { prefix: '/admin/dashboard',     key: 'dashboard' },
  { prefix: '/admin/courses',       key: 'courses' },
  { prefix: '/admin/tools',         key: 'tools' },
  { prefix: '/admin/articles',      key: 'articles' },
  { prefix: '/admin/professions',   key: 'professions' },
  { prefix: '/admin/users',         key: 'users' },
  { prefix: '/admin/learning-paths', key: 'courses' }, // 高级课程管理归在「课 程」下
  { prefix: '/admin/course-import', key: 'course-import' },
  { prefix: '/admin/ai-costs',      key: 'ai-costs' },
]

const route = useRoute()
const { pending, refresh } = useAdminStats()

const activeKey = computed(() => {
  for (const m of routeToKey) {
    if (route.path === m.prefix || route.path.startsWith(m.prefix + '/')) {
      return m.key
    }
  }
  return 'dashboard'
})

onMounted(refresh)
</script>

<template>
  <div class="admin-shell">
    <LayoutAdminSidebar
      :active-key="activeKey"
      :pending-tools="pending.tools"
      :pending-articles="pending.articles"
    />
    <main class="admin-main">
      <div class="broadsheet">
        <slot />
      </div>
    </main>
  </div>
</template>

<style scoped>
.admin-shell {
  min-height: 100vh;
  background: var(--paper);
  font-family: 'Noto Serif SC', 'Noto Sans SC', serif;
}
.admin-main {
  margin-left: 280px;
  flex: 1;
  min-height: 100vh;
  padding-block: clamp(2rem, 4vw, 4rem);
  position: relative;
  z-index: 1;
}
@media (max-width: 1024px) {
  .admin-main { margin-left: 240px; }
}
</style>
